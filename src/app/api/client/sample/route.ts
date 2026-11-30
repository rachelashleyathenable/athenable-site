import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { CLIENT_COOKIE, verifySessionToken } from "@/lib/clients";
import { getAnthropicApiKey } from "@/lib/veille/anthropic-key";
import { isGmailConnected } from "@/lib/google-oauth";
import { GMAIL_TOOLS, runGmailTool } from "@/lib/gmail-tools";

// Équivalent de window.claude.use("sample") : un seul endpoint pour les deux
// usages des artéfacts réhébergés (Minova) : texte libre (avec streaming, pour
// `onText`) et résultat structuré forcé en JSON (`sample.json`). Vision
// (images en entrée) supportée pour l'outil "vision board" de Design.
//
// En mode texte, si la cliente a connecté Gmail (lecture seule), l'assistant
// reçoit les outils Gmail (voir src/lib/gmail-tools.ts) et peut consulter ses
// emails pour répondre — boucle d'appels d'outils côté serveur, transparente
// pour l'artéfact (qui continue d'utiliser `sample`/`onText` sans rien savoir
// des outils). Sans Gmail connecté, comportement strictement inchangé.

const MODELS: Record<string, string> = {
  quick: process.env.CLIENT_SAMPLE_QUICK_MODEL?.trim() || "claude-haiku-4-5-20251001",
  default: process.env.VEILLE_MODEL?.trim() || "claude-sonnet-5",
  complex: process.env.CLIENT_SAMPLE_COMPLEX_MODEL?.trim() || "claude-opus-4-8",
};

const SUBMIT_TOOL = {
  name: "submit_result",
  description: "Soumets le résultat demandé, une seule fois, avec la forme exacte décrite dans la demande.",
  input_schema: { type: "object" },
};

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const MAX_TOOL_ITERATIONS = 4;

type ImageInput = { data: string; mimeType: string };
type ChatMessage = { role: "user" | "assistant"; content: string };
type AnthropicContentBlock = {
  type: string;
  id?: string;
  name?: string;
  input?: unknown;
  text?: string;
};

type SampleBody = {
  mode?: "text" | "json";
  prompt?: string;
  messages?: ChatMessage[];
  modelTier?: string;
  stream?: boolean;
  images?: ImageInput[];
};

class UpstreamError extends Error {}

function buildContent(text: string, images?: ImageInput[]) {
  if (!images?.length) return text;
  return [
    ...images.map((img) => ({
      type: "image",
      source: { type: "base64", media_type: img.mimeType, data: img.data },
    })),
    { type: "text", text },
  ];
}

async function callAnthropic(apiKey: string, payload: Record<string, unknown>): Promise<Response> {
  const upstream = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify(payload),
  });
  if (!upstream.ok) {
    const detail = await upstream.text().catch(() => "");
    throw new UpstreamError(detail);
  }
  return upstream;
}

async function runToolUseBlocks(slug: string, blocks: AnthropicContentBlock[]) {
  return Promise.all(
    blocks.map(async (b) => ({
      type: "tool_result",
      tool_use_id: b.id,
      content: JSON.stringify(await runGmailTool(slug, b.name ?? "", (b.input as Record<string, unknown>) ?? {})),
    })),
  );
}

// mode="text", pas de streaming : boucle d'appels d'outils bornée, renvoie le
// texte final une fois qu'il n'y a plus de tool_use (ou à la limite d'itérations).
async function runTextNonStream(
  apiKey: string,
  basePayload: Record<string, unknown>,
  messages: { role: "user" | "assistant"; content: unknown }[],
  slug: string,
): Promise<string> {
  let msgs = messages;
  for (let i = 0; i <= MAX_TOOL_ITERATIONS; i++) {
    const upstream = await callAnthropic(apiKey, { ...basePayload, messages: msgs });
    const data = (await upstream.json()) as { content: AnthropicContentBlock[] };
    const toolUses = data.content.filter((b) => b.type === "tool_use");
    if (!toolUses.length || i === MAX_TOOL_ITERATIONS) {
      return data.content
        .filter((b) => b.type === "text")
        .map((b) => b.text ?? "")
        .join("");
    }
    const toolResults = await runToolUseBlocks(slug, toolUses);
    msgs = [...msgs, { role: "assistant", content: data.content }, { role: "user", content: toolResults }];
  }
  return "";
}

// Parse les évènements SSE d'une réponse Anthropic en streaming. Émet le texte
// au fil de l'eau via onText (vrai streaming tant qu'aucun outil n'est
// appelé) et résout avec { stopReason, content } une fois le tour terminé.
async function consumeAnthropicStream(
  upstream: Response,
  onText: (delta: string) => void,
): Promise<{ stopReason: string | null; content: AnthropicContentBlock[] }> {
  const reader = upstream.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const blocks: { type: string; id?: string; name?: string; text: string; json: string }[] = [];
  let stopReason: string | null = null;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      let evt: Record<string, unknown>;
      try {
        evt = JSON.parse(line.slice(6));
      } catch {
        continue;
      }
      const type = evt.type as string;
      if (type === "content_block_start") {
        const index = evt.index as number;
        const block = evt.content_block as { type: string; id?: string; name?: string };
        blocks[index] = { type: block.type, id: block.id, name: block.name, text: "", json: "" };
      } else if (type === "content_block_delta") {
        const index = evt.index as number;
        const delta = evt.delta as { type: string; text?: string; partial_json?: string };
        const block = blocks[index];
        if (!block) continue;
        if (delta.type === "text_delta" && delta.text) {
          block.text += delta.text;
          onText(delta.text);
        } else if (delta.type === "input_json_delta" && delta.partial_json) {
          block.json += delta.partial_json;
        }
      } else if (type === "message_delta") {
        const delta = evt.delta as { stop_reason?: string };
        if (delta.stop_reason) stopReason = delta.stop_reason;
      }
    }
  }

  const content: AnthropicContentBlock[] = blocks.filter(Boolean).map((b) => {
    if (b.type === "tool_use") {
      let input: unknown = {};
      try {
        input = b.json ? JSON.parse(b.json) : {};
      } catch {
        input = {};
      }
      return { type: "tool_use", id: b.id, name: b.name, input };
    }
    return { type: "text", text: b.text };
  });

  return { stopReason, content };
}

// mode="text", streaming : relaie le texte en direct tant qu'aucun outil n'est
// appelé (comportement identique à avant). Si l'assistant appelle un outil,
// on l'exécute puis on relance un nouvel appel streaming à la suite, dans le
// même flux — la cliente voit une pause brève (le temps d'interroger Gmail)
// puis la réponse continuer, sans rien savoir des outils.
// `firstUpstream` est déjà résolu (et son statut déjà vérifié) avant l'appel :
// une éventuelle erreur sur ce tout premier appel doit remonter en 502 propre
// (gérée par l'appelant), pas disparaître dans un flux vide silencieux. Les
// appels suivants (boucle d'outils) se font en revanche à l'intérieur du
// flux : une erreur à ce stade ne peut qu'arrêter proprement ce qui a déjà
// été envoyé, le code HTTP étant déjà parti.
function runTextStream(
  apiKey: string,
  basePayload: Record<string, unknown>,
  messages: { role: "user" | "assistant"; content: unknown }[],
  slug: string,
  firstUpstream: Response,
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let msgs = messages;
      let upstream: Response | null = firstUpstream;
      try {
        for (let i = 0; i <= MAX_TOOL_ITERATIONS; i++) {
          if (!upstream) upstream = await callAnthropic(apiKey, { ...basePayload, messages: msgs, stream: true });
          const { stopReason, content } = await consumeAnthropicStream(upstream, (delta) => {
            controller.enqueue(encoder.encode(delta));
          });
          upstream = null;
          const toolUses = content.filter((b) => b.type === "tool_use");
          if (stopReason !== "tool_use" || !toolUses.length || i === MAX_TOOL_ITERATIONS) break;
          const toolResults = await runToolUseBlocks(slug, toolUses);
          msgs = [...msgs, { role: "assistant", content }, { role: "user", content: toolResults }];
        }
      } catch {
        // Erreur en cours de flux (upstream, outil) : on arrête proprement ce
        // qui a déjà été envoyé plutôt que de casser la réponse en cours.
      }
      controller.close();
    },
  });
}

export async function POST(request: Request) {
  const store = await cookies();
  const slug = await verifySessionToken(store.get(CLIENT_COOKIE)?.value);
  if (!slug) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as SampleBody;
  const mode = body.mode === "json" ? "json" : "text";
  const model = MODELS[body.modelTier ?? "default"] ?? MODELS.default;

  let messages: { role: "user" | "assistant"; content: unknown }[];
  if (Array.isArray(body.messages) && body.messages.length) {
    messages = body.messages.map((m, i) => ({
      role: m.role,
      content: i === body.messages!.length - 1 ? buildContent(m.content, body.images) : m.content,
    }));
  } else if (typeof body.prompt === "string" && body.prompt.trim()) {
    messages = [{ role: "user", content: buildContent(body.prompt, body.images) }];
  } else {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  let apiKey: string;
  try {
    apiKey = getAnthropicApiKey(slug);
  } catch {
    return NextResponse.json({ error: "server_misconfigured" }, { status: 500 });
  }

  const payload: Record<string, unknown> = {
    model,
    max_tokens: mode === "json" ? 8000 : 4000,
    messages,
  };
  if (mode === "json") {
    payload.tools = [SUBMIT_TOOL];
    payload.tool_choice = { type: "tool", name: "submit_result" };
  } else if (await isGmailConnected(slug)) {
    payload.tools = GMAIL_TOOLS;
  }

  try {
    if (body.stream && mode === "text") {
      const firstUpstream = await callAnthropic(apiKey, { ...payload, stream: true });
      const stream = runTextStream(apiKey, payload, messages, slug, firstUpstream);
      return new NextResponse(stream, { headers: { "content-type": "text/plain; charset=utf-8" } });
    }

    if (mode === "text") {
      const text = await runTextNonStream(apiKey, payload, messages, slug);
      return NextResponse.json({ text });
    }

    const upstream = await callAnthropic(apiKey, payload);
    const data = (await upstream.json()) as { content: AnthropicContentBlock[] };
    const submit = data.content.find((b) => b.type === "tool_use" && b.name === "submit_result");
    if (!submit) return NextResponse.json({ error: "no_result" }, { status: 502 });
    return NextResponse.json(submit.input);
  } catch (e) {
    if (e instanceof UpstreamError) {
      return NextResponse.json({ error: "upstream_error", detail: e.message.slice(0, 500) }, { status: 502 });
    }
    throw e;
  }
}
