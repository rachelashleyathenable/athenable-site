import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { CLIENT_COOKIE, verifySessionToken } from "@/lib/clients";
import { getAnthropicApiKey } from "@/lib/veille/anthropic-key";

// Équivalent de window.claude.use("sample") : un seul endpoint pour les deux
// usages des artéfacts réhébergés (Minova) : texte libre (avec streaming, pour
// `onText`) et résultat structuré forcé en JSON (`sample.json`). Vision
// (images en entrée) supportée pour l'outil "vision board" de Design.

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

type ImageInput = { data: string; mimeType: string };
type ChatMessage = { role: "user" | "assistant"; content: string };

type SampleBody = {
  mode?: "text" | "json";
  prompt?: string;
  messages?: ChatMessage[];
  modelTier?: string;
  stream?: boolean;
  images?: ImageInput[];
};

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
  }
  if (body.stream && mode === "text") {
    payload.stream = true;
  }

  const upstream = await fetch("https://api.anthropic.com/v1/messages", {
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
    return NextResponse.json({ error: "upstream_error", detail: detail.slice(0, 500) }, { status: 502 });
  }

  if (body.stream && mode === "text" && upstream.body) {
    // Ré-émet un flux de texte brut (juste les deltas de texte) à partir du SSE
    // d'Anthropic : plus simple à consommer côté polyfill (pas de parsing SSE
    // dans le navigateur, juste `for await` sur le corps de la réponse).
    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    let buffer = "";

    const stream = new ReadableStream<Uint8Array>({
      async pull(controller) {
        const { done, value } = await reader.read();
        if (done) {
          controller.close();
          return;
        }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const evt = JSON.parse(line.slice(6));
            if (evt.type === "content_block_delta" && evt.delta?.type === "text_delta") {
              controller.enqueue(encoder.encode(evt.delta.text));
            }
          } catch {
            // ignore malformed/keepalive lines
          }
        }
      },
    });
    return new NextResponse(stream, { headers: { "content-type": "text/plain; charset=utf-8" } });
  }

  const data = (await upstream.json()) as {
    content: { type: string; name?: string; input?: unknown; text?: string }[];
  };

  if (mode === "json") {
    const submit = data.content.find((b) => b.type === "tool_use" && b.name === "submit_result");
    if (!submit) return NextResponse.json({ error: "no_result" }, { status: 502 });
    return NextResponse.json(submit.input);
  }

  const text = data.content
    .filter((b) => b.type === "text")
    .map((b) => b.text ?? "")
    .join("");
  return NextResponse.json({ text });
}
