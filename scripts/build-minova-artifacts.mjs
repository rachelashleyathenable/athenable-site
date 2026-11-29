#!/usr/bin/env node
// Régénère les 3 fichiers src/components/artifacts/static/minova-*-html.ts à
// partir des exports HTML bruts fournis par l'utilisatrice (dans Downloads),
// en y injectant le polyfill window.claude (src/lib/claude-shim.ts) avant le
// premier <script> de l'artéfact. À relancer à chaque nouvelle version d'un
// outil Minova — ne touche jamais au HTML/CSS/JS d'origine, seulement à
// l'ajout de ce patch.
//
// Usage : node scripts/build-minova-artifacts.mjs

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const SOURCES = [
  {
    app: "minova-business-plan",
    source: join(process.env.USERPROFILE ?? process.env.HOME ?? "", "Downloads", "minova_business_plan.html"),
    out: join(root, "src/components/artifacts/static/minova-business-plan-html.ts"),
    varName: "MINOVA_BUSINESS_PLAN_HTML_B64",
  },
  {
    app: "minova-design",
    source: join(process.env.USERPROFILE ?? process.env.HOME ?? "", "Downloads", "minova_design.html"),
    out: join(root, "src/components/artifacts/static/minova-design-html.ts"),
    varName: "DESIGN_HTML_B64",
  },
  {
    app: "minova-communication",
    source: join(process.env.USERPROFILE ?? process.env.HOME ?? "", "Downloads", "minova_communication.html"),
    out: join(root, "src/components/artifacts/static/minova-communication-html.ts"),
    varName: "COMMUNICATION_HTML_B64",
  },
];

// Lit CLAUDE_SHIM_SCRIPT depuis src/lib/claude-shim.ts sans passer par un
// bundler TS (ce script tourne en Node brut) : extrait le contenu du
// template-literal exporté.
function readShimScript() {
  const src = readFileSync(join(root, "src/lib/claude-shim.ts"), "utf8");
  const m = src.match(/CLAUDE_SHIM_SCRIPT = `([\s\S]*)`;\s*$/);
  if (!m) throw new Error("Impossible d'extraire CLAUDE_SHIM_SCRIPT depuis claude-shim.ts");
  return m[1];
}

function injectShim(html, app, shimScript) {
  const tag = `<script>window.__CLAUDE_SHIM_APP__=${JSON.stringify(app)};</script>\n<script>${shimScript}</script>\n`;
  const headOpenIdx = html.indexOf("<head>");
  if (headOpenIdx === -1) throw new Error("Pas de <head> trouvé dans le fichier source.");
  const insertAt = headOpenIdx + "<head>".length;
  return html.slice(0, insertAt) + "\n" + tag + html.slice(insertAt);
}

const shimScript = readShimScript();

for (const { app, source, out, varName } of SOURCES) {
  let html;
  try {
    html = readFileSync(source, "utf8");
  } catch {
    console.error(`[skip] ${app} : fichier source introuvable (${source})`);
    continue;
  }
  const patched = injectShim(html, app, shimScript);
  const b64 = Buffer.from(patched, "utf8").toString("base64");
  const content =
    `// Généré par scripts/build-minova-artifacts.mjs depuis ${source}\n` +
    `// Ne pas éditer à la main : relancer le script après une nouvelle export.\n` +
    `// Polyfill window.claude injecté dans le <head> (src/lib/claude-shim.ts) ;\n` +
    `// le reste du HTML/CSS/JS de l'artéfact n'est pas modifié.\n\n` +
    `export const ${varName} = ${JSON.stringify(b64)};\n`;
  writeFileSync(out, content, "utf8");
  console.log(`[ok] ${app} -> ${out} (${(patched.length / 1024).toFixed(0)} Ko source, patché)`);
}
