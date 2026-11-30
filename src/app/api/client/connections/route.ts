import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { CLIENT_COOKIE, verifySessionToken } from "@/lib/clients";
import { isGmailConnected } from "@/lib/google-oauth";

// Statut des connecteurs externes pour le client courant, pour le panneau
// "Mes connexions" des artéfacts réhébergés (remplace
// window.claude.use("mcp").listTools / use("permissions").state).
// "granted" = utilisable tout de suite (jeton/clé déjà en place côté serveur,
// rien à faire pour l'utilisatrice) ; "server_not_connected" = pas encore prêt.

export async function GET() {
  const store = await cookies();
  const slug = await verifySessionToken(store.get(CLIENT_COOKIE)?.value);
  if (!slug) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const hubspotReady = Boolean(process.env.HUBSPOT_TOKEN_MINOVA?.trim());
  const gmailReady = await isGmailConnected(slug);

  return NextResponse.json({
    connections: {
      sample: "granted",
      db: "granted",
      assets: "granted",
      downloads: "granted",
      Athenable: "granted",
      HubSpot: hubspotReady ? "granted" : "server_not_connected",
      Gmail: gmailReady ? "granted" : "server_not_connected",
      "Microsoft 365": "server_not_connected",
    },
  });
}
