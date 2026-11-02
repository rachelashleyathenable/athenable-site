// Remplit/complète la veille concurrentielle d'un client (table veille_acteurs).
// Usage :  node scripts/seed-acteurs.mjs [client_slug]   (défaut : minova)
// Lit DATABASE_URL dans .env.local (jamais affiché, jamais commité).
// Pour ajouter d'autres acteurs : éditer la liste ACTEURS ci-dessous et relancer
// (upsert : relancer est sans risque, ça met juste à jour les fiches existantes).

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

function loadEnvLocal() {
  const file = path.join(root, ".env.local");
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    return;
  }
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^"(.*)"$/, "$1");
  }
}
loadEnvLocal();

const slug = process.argv[2] || "minova";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL manquante (vérifie .env.local).");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);

function slugify(s) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

// Fiches de départ pour Minova : champs factuels laissés "à vérifier" quand
// non confirmés, plutôt que d'inventer. Complète-les ici, ou utilise l'outil
// MCP fiche_acteur avec une url pour que Claude les résume automatiquement.
const ACTEURS = {
  minova: [
    {
      nom: "Sparadrap",
      type: "partenaire",
      site: "https://www.sparadrap.org",
      description: "Association française spécialisée dans l'information et l'accompagnement des enfants, parents et soignants autour de la maladie, du soin et de l'hôpital.",
      prix: "à vérifier",
      cible: "Enfants hospitalisés, parents, équipes soignantes",
      pays: "France",
    },
    {
      nom: "Lexi-Lens",
      type: "concurrent",
      site: "",
      description: "à vérifier",
      prix: "à vérifier",
      cible: "à vérifier",
      pays: "à vérifier",
    },
    {
      nom: "Adventure Whale",
      type: "concurrent",
      site: "",
      description: "à vérifier",
      prix: "à vérifier",
      cible: "à vérifier",
      pays: "à vérifier",
    },
    {
      nom: "Oncomfort",
      type: "concurrent",
      site: "https://www.oncomfort.com",
      description: "Solution de réalité virtuelle thérapeutique (hypnose digitale) utilisée en milieu hospitalier pour accompagner les patients pendant des soins ou interventions.",
      prix: "à vérifier",
      cible: "Patients en milieu hospitalier, établissements de santé",
      pays: "Belgique",
    },
  ],
};

async function main() {
  const list = ACTEURS[slug];
  if (!list) {
    console.error(`Pas de liste de départ pour « ${slug} ». Ajoute-la dans ACTEURS (scripts/seed-acteurs.mjs).`);
    process.exit(1);
  }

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

  const today = new Date().toISOString().slice(0, 10);
  for (const a of list) {
    const data = {
      id: slugify(a.nom),
      nom: a.nom,
      type: a.type,
      site: a.site,
      description: a.description,
      prix: a.prix,
      cible: a.cible,
      pays: a.pays,
      nouveautes: [],
      source: a.site,
      maj: today,
    };
    await sql`
      insert into veille_acteurs (client_slug, id, type, data)
      values (${slug}, ${data.id}, ${data.type}, ${JSON.stringify(data)})
      on conflict (client_slug, id) do update set
        type = excluded.type,
        data = excluded.data,
        updated_at = now()
    `;
    console.log(`  ${a.nom} (${a.type}) ok`);
  }
  console.log(`\n${list.length} acteur(s) enregistré(s) pour « ${slug} ».`);
}

main().catch((err) => {
  console.error("Échec du seed :", err instanceof Error ? err.message : err);
  process.exit(1);
});
