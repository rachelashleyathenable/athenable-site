import { sql } from "@/lib/db";
import { getAnthropicApiKey } from "./anthropic-key";

// Veille concurrentielle : contrairement à veille_financement (recherche web
// automatique hebdomadaire), la liste des acteurs (concurrents, partenaires,
// clients potentiels) est alimentée manuellement (voir scripts/seed-acteurs.mjs)
// ou complétée à la demande via fiche_acteur quand une url est fournie. Le
// connecteur MCP (/api/mcp/<token>) lit et complète cette table.

export type ActeurType = "concurrent" | "partenaire" | "client";
const TYPES: ActeurType[] = ["concurrent", "partenaire", "client"];

export type Nouveaute = { date: string; titre: string; url: string };

export type Acteur = {
  id: string;
  nom: string;
  type: ActeurType;
  site: string;
  description: string;
  prix: string;
  cible: string;
  pays: string;
  nouveautes: Nouveaute[];
  source: string;
  maj: string; // AAAA-MM-JJ
};

export type FicheActeur = {
  nom: string;
  type: string;
  site: string;
  resume: string;
  offre: string;
  prix: string;
  cible: string;
  forces: string[];
  faiblesses: string[];
  chevauchement: string;
  sources: string[];
  maj: string;
};

const MODEL = process.env.VEILLE_MODEL?.trim() || "claude-sonnet-5-5";
const MAX_LIMITE = 50;
const DEFAULT_LIMITE = 20;
const MAX_FETCH_BYTES = 400_000;

let tablesReady = false;
async function ensureTables() {
  if (tablesReady) return;
  await sql`
    create table if not exists veille_acteurs (
      client_slug text not null,
      id text not null,
      type text not null,
      data jsonb not null,
      first_seen timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      primary key (client_slug, id)
    )
  `;
  tablesReady = true;
}

function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

function normKey(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

export function isActeurType(v: unknown): v is ActeurType {
  return typeof v === "string" && (TYPES as string[]).includes(v);
}

// Limite la valeur d'entrée "limite" (1-50, défaut 20) sans faire planter
// l'appel sur une valeur absente, non numérique ou hors bornes.
export function clampLimite(v: unknown): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return DEFAULT_LIMITE;
  return Math.max(1, Math.min(MAX_LIMITE, Math.round(n)));
}

export async function listActeurs(
  slug: string,
  opts: { type?: unknown; limite?: unknown } = {},
): Promise<{ maj: string; acteurs: Acteur[] }> {
  await ensureTables();
  const limite = clampLimite(opts.limite);
  const type = isActeurType(opts.type) ? opts.type : null;
  const rows = type
    ? ((await sql`
        select data, updated_at from veille_acteurs
        where client_slug = ${slug} and type = ${type}
        order by updated_at desc
        limit ${limite}
      `) as { data: Acteur; updated_at: string }[])
    : ((await sql`
        select data, updated_at from veille_acteurs
        where client_slug = ${slug}
        order by updated_at desc
        limit ${limite}
      `) as { data: Acteur; updated_at: string }[]);
  const maj = rows.reduce((max, r) => (r.updated_at > max ? r.updated_at : max), "");
  return { maj: maj || new Date().toISOString(), acteurs: rows.map((r) => r.data) };
}

export async function getActeurByNom(slug: string, nom: string): Promise<Acteur | null> {
  await ensureTables();
  const key = normKey(nom);
  const rows = (await sql`
    select data from veille_acteurs
    where client_slug = ${slug} and lower(data->>'nom') = ${key}
    limit 1
  `) as { data: Acteur }[];
  return rows[0]?.data ?? null;
}

export async function upsertActeur(slug: string, acteur: Acteur): Promise<void> {
  await ensureTables();
  await sql`
    insert into veille_acteurs (client_slug, id, type, data)
    values (${slug}, ${acteur.id}, ${acteur.type}, ${JSON.stringify(acteur)})
    on conflict (client_slug, id) do update set
      type = excluded.type,
      data = excluded.data,
      updated_at = now()
  `;
}

class ActeurIntrouvable extends Error {}

// Récupère une page web côté serveur (taille et temps bornés) puis en extrait
// le texte brut, pour alimenter le résumé IA. Pas de parsing HTML avancé :
// un nettoyage simple suffit pour un résumé.
async function fetchPageText(url: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "user-agent": "Mozilla/5.0 (compatible; AthenableVeille/1.0)" },
    });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    const buf = await res.arrayBuffer();
    const bytes = buf.byteLength > MAX_FETCH_BYTES ? buf.slice(0, MAX_FETCH_BYTES) : buf;
    const html = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 20_000);
  } finally {
    clearTimeout(timeout);
  }
}

type Block = { type: string; text?: string; id?: string; name?: string; input?: unknown };

const FICHE_TOOL = {
  name: "submit_fiche",
  description: "Soumets la fiche résumée de l'acteur, une seule fois.",
  input_schema: {
    type: "object",
    properties: {
      type: { type: "string", enum: TYPES, description: "concurrent, partenaire ou client potentiel" },
      resume: { type: "string", description: "2-3 phrases : qui est cet acteur et ce qu'il propose" },
      offre: { type: "string", description: "Description du produit/service" },
      prix: { type: "string", description: "Prix ou modèle tarifaire, chaîne vide si inconnu" },
      cible: { type: "string", description: "Public cible" },
      forces: { type: "array", items: { type: "string" }, description: "2-4 points forts" },
      faiblesses: { type: "array", items: { type: "string" }, description: "2-4 points faibles ou limites" },
      chevauchement: { type: "string", description: "En quoi cet acteur touche au même marché que le client Athenable" },
    },
    required: ["type", "resume", "offre", "prix", "cible", "forces", "faiblesses", "chevauchement"],
  },
};

async function summarizeActeur(slug: string, nom: string, url: string, pageText: string, clientContext: string) {
  const apiKey = getAnthropicApiKey(slug);
  const prompt = `Tu analyses un acteur (concurrent, partenaire ou client potentiel) pour ce projet :
${clientContext}

ACTEUR À ANALYSER : ${nom}
URL : ${url}

CONTENU DE LA PAGE (extrait brut, peut contenir du bruit de navigation) :
"""
${pageText || "(page vide ou illisible)"}
"""

Résume cet acteur à partir du contenu ci-dessus. N'invente rien : si une information n'est pas présente, écris "à vérifier" ou laisse vide. Appelle submit_fiche une seule fois avec le résultat.`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 2000,
      tools: [FICHE_TOOL],
      tool_choice: { type: "tool", name: "submit_fiche" },
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic ${res.status} : ${(await res.text()).slice(0, 300)}`);
  const data = (await res.json()) as { content: Block[] };
  const submit = data.content.find((b) => b.type === "tool_use" && b.name === "submit_fiche");
  if (!submit) throw new Error("Le modèle n'a pas appelé submit_fiche");
  return submit.input as Record<string, unknown>;
}

// Trouve la fiche d'un acteur par nom. Si absente et qu'une url est fournie,
// récupère la page, la résume via l'API Anthropic, enregistre la fiche pour
// ce client (table veille_acteurs) puis la renvoie. Sinon lève ActeurIntrouvable.
export async function getOrBuildFiche(
  slug: string,
  clientContext: string,
  nom: string,
  url?: string,
): Promise<FicheActeur> {
  const existing = await getActeurByNom(slug, nom);
  if (existing) {
    return {
      nom: existing.nom,
      type: existing.type,
      site: existing.site,
      resume: existing.description,
      offre: existing.description,
      prix: existing.prix,
      cible: existing.cible,
      forces: [],
      faiblesses: [],
      chevauchement: "",
      sources: [existing.source || existing.site].filter(Boolean),
      maj: existing.maj,
    };
  }
  if (!url) throw new ActeurIntrouvable(`Acteur introuvable : « ${nom} »`);

  const pageText = await fetchPageText(url).catch((err) => {
    throw new Error(`Impossible de lire ${url} : ${err instanceof Error ? err.message : String(err)}`);
  });
  const raw = await summarizeActeur(slug, nom, url, pageText, clientContext);
  const today = new Date().toISOString().slice(0, 10);
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const arr = (v: unknown) => (Array.isArray(v) ? v.map(str).filter(Boolean).slice(0, 6) : []);
  const type = isActeurType(raw.type) ? raw.type : "concurrent";

  const fiche: FicheActeur = {
    nom,
    type,
    site: url,
    resume: str(raw.resume),
    offre: str(raw.offre),
    prix: str(raw.prix),
    cible: str(raw.cible),
    forces: arr(raw.forces),
    faiblesses: arr(raw.faiblesses),
    chevauchement: str(raw.chevauchement),
    sources: [url],
    maj: today,
  };

  await upsertActeur(slug, {
    id: slugify(nom) || `acteur-${Date.now()}`,
    nom,
    type,
    site: url,
    description: fiche.resume,
    prix: fiche.prix,
    cible: fiche.cible,
    pays: "",
    nouveautes: [],
    source: url,
    maj: today,
  });

  return fiche;
}

export { ActeurIntrouvable };
