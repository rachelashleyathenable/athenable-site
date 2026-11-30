import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { CLIENT_COOKIE, verifySessionToken } from "@/lib/clients";
import { readVeille } from "@/lib/veille/run";
import { listActeurs, getOrBuildFiche, ActeurIntrouvable } from "@/lib/veille/acteurs";
import { getVeilleProfile } from "@/lib/veille/profiles";
import { runGmailTool } from "@/lib/gmail-tools";

// Équivalent de window.claude.use("mcp").callTool(server, tool, input) pour
// les artéfacts réhébergés. "Athenable" appelle directement notre propre
// veille (même code que /api/mcp/[token], sans repasser par le protocole MCP
// ni un jeton séparé : le client est déjà authentifié par son cookie de
// session). "HubSpot" utilise un jeton "Private App" HubSpot. "Gmail" utilise
// l'OAuth Google partagé avec Drive (lecture seule, voir
// src/lib/gmail-tools.ts) — mêmes outils que ceux donnés à l'assistant IA
// dans /api/client/sample. Microsoft 365 renvoie encore `server_not_connected`
// (phase suivante) — les artéfacts gèrent déjà ce code d'erreur.

type McpBody = { server?: string; tool?: string; input?: Record<string, unknown> };

function err(code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status: 200 });
}

async function callAthenable(slug: string, tool: string, input: Record<string, unknown>) {
  if (tool === "veille_financement") {
    const data = await readVeille(slug);
    return NextResponse.json({ payload: data });
  }
  if (tool === "veille_concurrentielle") {
    const data = await listActeurs(slug, {
      type: input.type as string | undefined,
      limite: input.limite as number | undefined,
    });
    return NextResponse.json({ payload: data });
  }
  if (tool === "fiche_acteur") {
    const nom = typeof input.nom === "string" ? input.nom.trim() : "";
    if (!nom) return err("tool_error", "Le paramètre « nom » est requis.");
    const url = typeof input.url === "string" && input.url.trim() ? input.url.trim() : undefined;
    try {
      const context = getVeilleProfile(slug)?.description ?? "";
      const data = await getOrBuildFiche(slug, context, nom, url);
      return NextResponse.json({ payload: data });
    } catch (e) {
      if (e instanceof ActeurIntrouvable) return err("tool_error", "Acteur introuvable.");
      throw e;
    }
  }
  return err("unknown_tool", `Outil Athenable inconnu : ${tool}`);
}

async function callHubSpot(tool: string, input: Record<string, unknown>) {
  const token = process.env.HUBSPOT_TOKEN_MINOVA?.trim();
  if (!token) return err("server_not_connected", "HubSpot n'est pas encore connecté pour ce client.");

  if (tool === "search_crm_objects") {
    const upstream = await fetch("https://api.hubapi.com/crm/v3/objects/contacts/search", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({
        properties: input.properties ?? ["email", "firstname", "lastname", "createdate", "hs_email_optout"],
        limit: input.limit ?? 200,
        sorts: input.sorts ?? [{ propertyName: "createdate", direction: "DESCENDING" }],
      }),
    });
    if (!upstream.ok) return err("tool_error", `HubSpot a répondu ${upstream.status}.`);
    const data = (await upstream.json()) as { results?: unknown[]; total?: number };
    return NextResponse.json({
      payload: {
        results: (data.results ?? []).map((r) => {
          const c = r as { id: string; properties: Record<string, string | null> };
          return { id: c.id, ...c.properties };
        }),
        total: data.total ?? 0,
      },
    });
  }
  return err("unknown_tool", `Outil HubSpot inconnu : ${tool}`);
}

async function callGmail(slug: string, tool: string, input: Record<string, unknown>) {
  const result = await runGmailTool(slug, tool, input);
  if ("error" in result) return err("unknown_tool", `Outil Gmail inconnu : ${tool}`);
  if (!result.connected) return err("server_not_connected", "Gmail n'est pas encore connecté pour ce client.");
  return NextResponse.json({ payload: result });
}

export async function POST(request: Request) {
  const store = await cookies();
  const slug = await verifySessionToken(store.get(CLIENT_COOKIE)?.value);
  if (!slug) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as McpBody;
  const server = body.server ?? "";
  const tool = body.tool ?? "";
  const input = body.input ?? {};

  try {
    if (server === "Athenable") return await callAthenable(slug, tool, input);
    if (server === "HubSpot") return await callHubSpot(tool, input);
    if (server === "Gmail") return await callGmail(slug, tool, input);
    if (server === "Microsoft 365") {
      return err("server_not_connected", `${server} n'est pas encore connecté pour ce client.`);
    }
    return err("server_not_found", `Connecteur inconnu : ${server}`);
  } catch (e) {
    return err("tool_error", e instanceof Error ? e.message : String(e));
  }
}
