// Teste le connecteur MCP en local : tools/list, puis veille_concurrentielle
// et fiche_acteur. Nécessite le serveur lancé en local (npm run build && npm start,
// next dev plante parfois sous Windows) et les acteurs déjà seedés pour le client.
// Usage :  node scripts/test-mcp-acteurs.mjs [base_url] [client_slug]
//   défaut : base_url=http://localhost:3000, client_slug=minova
// Le token n'est jamais affiché (lu dans .env.local, utilisé uniquement dans l'URL
// de la requête HTTP locale).

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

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

const baseUrl = process.argv[2] || "http://localhost:3000";
const slug = process.argv[3] || "minova";
const tokenVar = `VEILLE_MCP_TOKEN_${slug.toUpperCase().replace(/-/g, "_")}`;
const token = process.env[tokenVar];
if (!token) {
  console.error(`${tokenVar} manquante (vérifie .env.local).`);
  process.exit(1);
}

let nextId = 1;
async function call(method, params) {
  const id = nextId++;
  const res = await fetch(`${baseUrl}/api/mcp/${token}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  });
  const body = await res.json();
  if (body.error) throw new Error(`${method} : ${body.error.message}`);
  return body.result;
}

function printToolResult(label, result) {
  console.log(`\n--- ${label} ---`);
  if (result.isError) {
    console.log("isError: true");
  }
  const text = result.content?.[0]?.text ?? "";
  try {
    console.log(JSON.stringify(JSON.parse(text), null, 2));
  } catch {
    console.log(text);
  }
}

async function main() {
  console.log(`Appel de ${baseUrl}/api/mcp/<token> pour le client « ${slug} »...`);

  const list = await call("tools/list", {});
  console.log("\n--- tools/list ---");
  console.log(list.tools.map((t) => t.name).join(", "));

  const acteurs = await call("tools/call", { name: "veille_concurrentielle", arguments: {} });
  printToolResult("veille_concurrentielle (tous types)", acteurs);

  const concurrents = await call("tools/call", {
    name: "veille_concurrentielle",
    arguments: { type: "concurrent", limite: 5 },
  });
  printToolResult("veille_concurrentielle (type=concurrent, limite=5)", concurrents);

  let premierNom;
  try {
    const parsed = JSON.parse(acteurs.content[0].text);
    premierNom = parsed.acteurs?.[0]?.nom;
  } catch {
    // ignore
  }

  if (premierNom) {
    const fiche = await call("tools/call", { name: "fiche_acteur", arguments: { nom: premierNom } });
    printToolResult(`fiche_acteur (nom="${premierNom}")`, fiche);
  } else {
    console.log("\n(pas d'acteur en base pour tester fiche_acteur — lance d'abord scripts/seed-acteurs.mjs)");
  }

  const inconnu = await call("tools/call", { name: "fiche_acteur", arguments: { nom: "Acteur Qui N'Existe Pas Zzz" } });
  printToolResult("fiche_acteur (acteur inconnu, sans url)", inconnu);

  console.log("\nOK.");
}

main().catch((err) => {
  console.error("\nÉchec :", err instanceof Error ? err.message : err);
  process.exit(1);
});
