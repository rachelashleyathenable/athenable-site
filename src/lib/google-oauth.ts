import { google } from "googleapis";
import { sql } from "@/lib/db";
import { encryptSecret, decryptSecret } from "@/lib/oauth-crypto";

// OAuth Google par client (un compte Google par client, utilisé pour la
// synchronisation Google Drive des 3 outils Minova — voir src/lib/drive-sync.ts
// — et pour la lecture Gmail de l'assistant IA — voir src/lib/gmail-tools.ts).
// Scope Drive volontairement restreint à drive.file : l'appli ne voit que les
// fichiers qu'elle a elle-même créés, pas tout le Drive de la cliente. Le scope
// Gmail est en lecture seule (gmail.readonly) : l'assistant peut consulter les
// emails mais jamais en envoyer, supprimer ou modifier au nom de la cliente.
// gmail.readonly est un scope "restreint" côté Google : tant que l'app Google
// Cloud reste en mode Test (clientes ajoutées comme testeuses), ça fonctionne
// mais affiche un écran "app non validée" à la première connexion — passer en
// Production nécessiterait la validation Google (CASA).

export const GOOGLE_DRIVE_SCOPES = ["https://www.googleapis.com/auth/drive.file"];
export const GOOGLE_GMAIL_READONLY_SCOPE = "https://www.googleapis.com/auth/gmail.readonly";
export const GOOGLE_OAUTH_SCOPES = [...GOOGLE_DRIVE_SCOPES, GOOGLE_GMAIL_READONLY_SCOPE];

let tableReady = false;
async function ensureTable() {
  if (tableReady) return;
  await sql`
    create table if not exists client_oauth_tokens (
      client_slug text not null,
      provider text not null,
      access_token text not null,
      refresh_token text not null,
      expires_at timestamptz not null,
      scope text not null,
      connected_email text,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      primary key (client_slug, provider)
    )
  `;
  tableReady = true;
}

function buildOAuthClient() {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error("Missing Google OAuth environment variables");
  }
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export function buildGoogleAuthUrl(state: string): string {
  const client = buildOAuthClient();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: GOOGLE_OAUTH_SCOPES,
    state,
  });
}

export async function saveTokensFromCode(slug: string, code: string): Promise<void> {
  const client = buildOAuthClient();
  const { tokens } = await client.getToken(code);
  if (!tokens.access_token || !tokens.refresh_token || !tokens.expiry_date) {
    throw new Error("incomplete_token_response");
  }
  await ensureTable();
  await sql`
    insert into client_oauth_tokens (client_slug, provider, access_token, refresh_token, expires_at, scope)
    values (
      ${slug},
      'google',
      ${await encryptSecret(tokens.access_token)},
      ${await encryptSecret(tokens.refresh_token)},
      ${new Date(tokens.expiry_date).toISOString()},
      ${tokens.scope ?? GOOGLE_OAUTH_SCOPES.join(" ")}
    )
    on conflict (client_slug, provider) do update set
      access_token = excluded.access_token,
      refresh_token = excluded.refresh_token,
      expires_at = excluded.expires_at,
      scope = excluded.scope,
      updated_at = now()
  `;
}

export async function isGoogleConnected(slug: string): Promise<boolean> {
  await ensureTable();
  const rows = (await sql`
    select 1 from client_oauth_tokens where client_slug = ${slug} and provider = 'google'
  `) as unknown[];
  return rows.length > 0;
}

// Le scope Gmail a été ajouté après coup : une cliente connectée avant ce
// changement n'a que le scope Drive stocké en base tant qu'elle ne s'est pas
// reconnectée (le bouton redemande "consent" à chaque connexion, donc une
// reconnexion suffit à obtenir le nouveau scope).
export async function isGmailConnected(slug: string): Promise<boolean> {
  await ensureTable();
  const rows = (await sql`
    select scope from client_oauth_tokens where client_slug = ${slug} and provider = 'google'
  `) as { scope: string }[];
  const scope = rows[0]?.scope ?? "";
  return scope.split(/\s+/).includes(GOOGLE_GMAIL_READONLY_SCOPE);
}

async function saveRefreshedAccessToken(slug: string, accessToken: string, expiryDate: number): Promise<void> {
  await sql`
    update client_oauth_tokens
    set access_token = ${await encryptSecret(accessToken)}, expires_at = ${new Date(expiryDate).toISOString()}, updated_at = now()
    where client_slug = ${slug} and provider = 'google'
  `;
}

// OAuth2Client authentifié pour un client donné (partagé Drive/Gmail, même
// jeton Google). googleapis rafraîchit automatiquement l'access_token expiré
// via le refresh_token ; on persiste le nouveau jeton via l'écouteur "tokens"
// dès qu'un rafraîchissement a lieu.
async function getAuthorizedOAuthClient(slug: string) {
  await ensureTable();
  const rows = (await sql`
    select access_token, refresh_token, expires_at from client_oauth_tokens
    where client_slug = ${slug} and provider = 'google'
  `) as { access_token: string; refresh_token: string; expires_at: string }[];
  const row = rows[0];
  if (!row) return null;

  const oauth2Client = buildOAuthClient();
  oauth2Client.setCredentials({
    access_token: await decryptSecret(row.access_token),
    refresh_token: await decryptSecret(row.refresh_token),
    expiry_date: new Date(row.expires_at).getTime(),
  });
  oauth2Client.on("tokens", (tokens) => {
    if (tokens.access_token && tokens.expiry_date) {
      saveRefreshedAccessToken(slug, tokens.access_token, tokens.expiry_date).catch(() => {});
    }
  });

  return oauth2Client;
}

export async function getDriveClientForSlug(slug: string) {
  const auth = await getAuthorizedOAuthClient(slug);
  if (!auth) return null;
  return google.drive({ version: "v3", auth });
}

// null si jamais connectée OU connectée avant l'ajout du scope Gmail (auquel
// cas il faut se reconnecter via /api/client/oauth/google/start pour l'obtenir).
export async function getGmailClientForSlug(slug: string) {
  if (!(await isGmailConnected(slug))) return null;
  const auth = await getAuthorizedOAuthClient(slug);
  if (!auth) return null;
  return google.gmail({ version: "v1", auth });
}
