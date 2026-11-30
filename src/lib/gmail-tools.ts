import { getGmailClientForSlug } from "@/lib/google-oauth";

// Outils Gmail exposés à l'assistant IA des outils Minova (voir
// src/app/api/client/sample/route.ts, qui donne ces outils à Claude dès que
// isGmailConnected(slug) est vrai) et au connecteur MCP "Gmail" (voir
// src/app/api/client/mcp/route.ts, pour un usage direct par un artéfact).
// Lecture seule (scope gmail.readonly) : jamais d'envoi, de suppression ni de
// modification d'email.

export const GMAIL_TOOLS = [
  {
    name: "search_gmail",
    description:
      "Recherche des emails dans la boîte Gmail connectée. `query` utilise la syntaxe de recherche Gmail " +
      "(ex: \"from:fournisseur@exemple.com\", \"subject:facture after:2026/11/01\", \"is:unread\"). " +
      "Renvoie un aperçu (expéditeur, sujet, date, extrait) pour chaque email trouvé, pas le contenu complet " +
      "— utilise read_gmail_message avec l'id pour lire un email en entier.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Requête de recherche Gmail." },
        maxResults: { type: "integer", description: "Nombre maximum de résultats (défaut 10, max 25)." },
      },
      required: ["query"],
    },
  },
  {
    name: "read_gmail_message",
    description: "Lit le contenu complet (expéditeur, sujet, date, corps du texte) d'un email Gmail à partir de son id.",
    input_schema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Identifiant du message, obtenu via search_gmail." },
      },
      required: ["id"],
    },
  },
] as const;

type GmailHeader = { name?: string | null; value?: string | null };
type GmailMessagePart = {
  mimeType?: string | null;
  body?: { data?: string | null } | null;
  parts?: GmailMessagePart[] | null;
};

function headerValue(headers: GmailHeader[] | undefined, name: string): string {
  const h = headers?.find((h) => h.name?.toLowerCase() === name.toLowerCase());
  return h?.value ?? "";
}

function decodeBase64Url(data: string): string {
  return Buffer.from(data, "base64url").toString("utf8");
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Les emails sont souvent multipart (text/plain + text/html, pièces jointes…) :
// on cherche d'abord une partie text/plain, sinon on bascule sur text/html
// nettoyé des balises, en profondeur (multipart/alternative imbriqué dans
// multipart/mixed, etc.).
function extractBody(payload: GmailMessagePart | undefined): string {
  if (!payload) return "";

  function walk(part: GmailMessagePart, wantType: string): string | null {
    if (part.mimeType === wantType && part.body?.data) {
      return decodeBase64Url(part.body.data);
    }
    for (const child of part.parts ?? []) {
      const found = walk(child, wantType);
      if (found) return found;
    }
    return null;
  }

  const plain = walk(payload, "text/plain");
  if (plain) return plain;

  const html = walk(payload, "text/html");
  if (html) return stripHtml(html);

  if (payload.body?.data) return decodeBase64Url(payload.body.data);
  return "";
}

const MAX_BODY_CHARS = 6000;

export async function searchGmail(slug: string, query: string, maxResults?: number) {
  const gmail = await getGmailClientForSlug(slug);
  if (!gmail) return { connected: false as const };

  const limit = Math.min(Math.max(maxResults ?? 10, 1), 25);
  const list = await gmail.users.messages.list({ userId: "me", q: query, maxResults: limit });
  const ids = list.data.messages ?? [];

  const messages = await Promise.all(
    ids.map(async (m) => {
      if (!m.id) return null;
      const msg = await gmail.users.messages.get({
        userId: "me",
        id: m.id,
        format: "metadata",
        metadataHeaders: ["Subject", "From", "Date"],
      });
      const headers = msg.data.payload?.headers as GmailHeader[] | undefined;
      return {
        id: m.id,
        from: headerValue(headers, "From"),
        subject: headerValue(headers, "Subject"),
        date: headerValue(headers, "Date"),
        snippet: msg.data.snippet ?? "",
      };
    }),
  );

  return { connected: true as const, messages: messages.filter((m): m is NonNullable<typeof m> => m !== null) };
}

export async function readGmailMessage(slug: string, id: string) {
  const gmail = await getGmailClientForSlug(slug);
  if (!gmail) return { connected: false as const };

  const msg = await gmail.users.messages.get({ userId: "me", id, format: "full" });
  const headers = msg.data.payload?.headers as GmailHeader[] | undefined;
  const body = extractBody(msg.data.payload as GmailMessagePart | undefined);

  return {
    connected: true as const,
    message: {
      id,
      from: headerValue(headers, "From"),
      to: headerValue(headers, "To"),
      subject: headerValue(headers, "Subject"),
      date: headerValue(headers, "Date"),
      body: body.length > MAX_BODY_CHARS ? body.slice(0, MAX_BODY_CHARS) + "\n\n[…tronqué]" : body,
    },
  };
}

export async function runGmailTool(slug: string, tool: string, input: Record<string, unknown>) {
  if (tool === "search_gmail") {
    const query = typeof input.query === "string" ? input.query : "";
    const maxResults = typeof input.maxResults === "number" ? input.maxResults : undefined;
    return searchGmail(slug, query, maxResults);
  }
  if (tool === "read_gmail_message") {
    const id = typeof input.id === "string" ? input.id : "";
    return readGmailMessage(slug, id);
  }
  return { error: "unknown_tool" as const };
}
