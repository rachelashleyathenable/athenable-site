import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import { CLIENT_COOKIE, verifySessionToken } from "@/lib/clients";

// Base de données générique façon Firestore (collections/documents), pour les
// artéfacts réhébergés dont le runtime Claude original dépend de
// window.claude.use("db") : collections triables/limitables avec abonnement
// ("onSnapshot"), documents get/set/update/delete, ajout avec id auto.
// "app" namespace par outil (ex: "minova-business-plan") pour isoler les
// collections de plusieurs outils d'un même client.

type DbBody = {
  op?: "collectionGet" | "docGet" | "docSet" | "docUpdate" | "docDelete" | "collectionAdd";
  app?: string;
  collection?: string;
  docId?: string;
  data?: Record<string, unknown>;
  orderBy?: [string, "asc" | "desc"];
  limit?: number;
};

let tableReady = false;
async function ensureTable() {
  if (tableReady) return;
  await sql`
    create table if not exists client_docs (
      client_slug text not null,
      app text not null,
      collection text not null,
      doc_id text not null,
      data jsonb not null default '{}'::jsonb,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      primary key (client_slug, app, collection, doc_id)
    )
  `;
  tableReady = true;
}

async function currentSlug(): Promise<string | null> {
  const store = await cookies();
  return verifySessionToken(store.get(CLIENT_COOKIE)?.value);
}

function cmp(a: unknown, b: unknown): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  const sa = String(a ?? "");
  const sb = String(b ?? "");
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

export async function POST(request: Request) {
  const slug = await currentSlug();
  if (!slug) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as DbBody;
  const app = typeof body.app === "string" && body.app ? body.app : "default";
  await ensureTable();

  switch (body.op) {
    case "collectionGet": {
      if (!body.collection) return NextResponse.json({ error: "bad_request" }, { status: 400 });
      const rows = (await sql`
        select doc_id, data from client_docs
        where client_slug = ${slug} and app = ${app} and collection = ${body.collection}
      `) as { doc_id: string; data: Record<string, unknown> }[];
      let docs = rows.map((r) => ({ id: r.doc_id, data: r.data }));
      if (body.orderBy) {
        const [field, dir] = body.orderBy;
        docs.sort((a, b) => (dir === "desc" ? -1 : 1) * cmp(a.data[field], b.data[field]));
      }
      if (typeof body.limit === "number" && body.limit > 0) {
        docs = docs.slice(0, body.limit);
      }
      return NextResponse.json({ docs });
    }
    case "docGet": {
      if (!body.collection || !body.docId) return NextResponse.json({ error: "bad_request" }, { status: 400 });
      const rows = (await sql`
        select data from client_docs
        where client_slug = ${slug} and app = ${app} and collection = ${body.collection} and doc_id = ${body.docId}
      `) as { data: Record<string, unknown> }[];
      return NextResponse.json({ exists: rows.length > 0, data: rows[0]?.data ?? null });
    }
    case "docSet": {
      if (!body.collection || !body.docId || !body.data) {
        return NextResponse.json({ error: "bad_request" }, { status: 400 });
      }
      await sql`
        insert into client_docs (client_slug, app, collection, doc_id, data)
        values (${slug}, ${app}, ${body.collection}, ${body.docId}, ${JSON.stringify(body.data)})
        on conflict (client_slug, app, collection, doc_id)
        do update set data = excluded.data, updated_at = now()
      `;
      return NextResponse.json({ ok: true });
    }
    case "docUpdate": {
      if (!body.collection || !body.docId || !body.data) {
        return NextResponse.json({ error: "bad_request" }, { status: 400 });
      }
      // Fusion superficielle (équivalent DocumentReference.update() sans chemins à points).
      await sql`
        insert into client_docs (client_slug, app, collection, doc_id, data)
        values (${slug}, ${app}, ${body.collection}, ${body.docId}, ${JSON.stringify(body.data)})
        on conflict (client_slug, app, collection, doc_id)
        do update set data = client_docs.data || excluded.data, updated_at = now()
      `;
      return NextResponse.json({ ok: true });
    }
    case "docDelete": {
      if (!body.collection || !body.docId) return NextResponse.json({ error: "bad_request" }, { status: 400 });
      await sql`
        delete from client_docs
        where client_slug = ${slug} and app = ${app} and collection = ${body.collection} and doc_id = ${body.docId}
      `;
      return NextResponse.json({ ok: true });
    }
    case "collectionAdd": {
      if (!body.collection || !body.data) return NextResponse.json({ error: "bad_request" }, { status: 400 });
      const docId = crypto.randomUUID();
      await sql`
        insert into client_docs (client_slug, app, collection, doc_id, data)
        values (${slug}, ${app}, ${body.collection}, ${docId}, ${JSON.stringify(body.data)})
      `;
      return NextResponse.json({ id: docId });
    }
    default:
      return NextResponse.json({ error: "bad_op" }, { status: 400 });
  }
}
