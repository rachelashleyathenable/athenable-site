import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { CLIENT_COOKIE, verifySessionToken } from "@/lib/clients";
import { getAnthropicApiKey } from "@/lib/veille/anthropic-key";

// Équivalent de window.claude.use("sample") (méthode .json) : demande à Claude
// un résultat structuré pour un prompt libre. On force la réponse via un outil
// (même technique que src/lib/veille/run.ts) plutôt que de parser du texte
// libre, pour éviter les réponses JSON mal formées.

const DEFAULT_MODEL = process.env.VEILLE_MODEL?.trim() || "claude-sonnet-5";
const COMPLEX_MODEL = process.env.CLIENT_SAMPLE_COMPLEX_MODEL?.trim() || "claude-opus-4-8";

const SUBMIT_TOOL = {
  name: "submit_result",
  description: "Soumets le résultat demandé, une seule fois, avec la forme exacte décrite dans la demande.",
  input_schema: { type: "object" },
};

type SampleBody = { prompt?: string; modelTier?: string };

export async function POST(request: Request) {
  const store = await cookies();
  const slug = await verifySessionToken(store.get(CLIENT_COOKIE)?.value);
  if (!slug) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as SampleBody;
  const prompt = typeof body.prompt === "string" ? body.prompt : "";
  if (!prompt.trim()) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  let apiKey: string;
  try {
    apiKey = getAnthropicApiKey(slug);
  } catch {
    return NextResponse.json({ error: "server_misconfigured" }, { status: 500 });
  }

  const model = body.modelTier === "complex" ? COMPLEX_MODEL : DEFAULT_MODEL;

  const upstream = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 8000,
      tools: [SUBMIT_TOOL],
      tool_choice: { type: "tool", name: "submit_result" },
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!upstream.ok) {
    const detail = await upstream.text().catch(() => "");
    return NextResponse.json({ error: "upstream_error", detail: detail.slice(0, 500) }, { status: 502 });
  }

  const data = (await upstream.json()) as { content: { type: string; name?: string; input?: unknown }[] };
  const submit = data.content.find((b) => b.type === "tool_use" && b.name === "submit_result");
  if (!submit) return NextResponse.json({ error: "no_result" }, { status: 502 });

  return NextResponse.json(submit.input);
}
