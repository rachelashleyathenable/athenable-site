import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { CLIENT_COOKIE, verifySessionToken } from "@/lib/clients";
import { MINOVA_BUSINESS_PLAN_HTML_B64 } from "@/components/artifacts/static/minova-business-plan-html";
import { COMMUNICATION_HTML_B64 } from "@/components/artifacts/static/minova-communication-html";
import { DESIGN_HTML_B64 } from "@/components/artifacts/static/minova-design-html";

// Sert tel quel le HTML d'un artéfact réhébergé (avec son polyfill window.claude
// déjà intégré), dans une iframe same-origin pour que ses appels fetch relatifs
// (/api/client/db, /api/client/sample, /api/client/assets, /_blob/<id>) portent
// le cookie de session du client. Protégé par le même cookie que /client/<slug>
// (vérifié ici en plus du proxy edge, en défense en profondeur).

const FILES: Record<string, string> = {
  "minova-business-plan": MINOVA_BUSINESS_PLAN_HTML_B64,
  "minova-communication": COMMUNICATION_HTML_B64,
  "minova-design": DESIGN_HTML_B64,
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string; artifact: string }> },
) {
  const { slug, artifact } = await params;

  const store = await cookies();
  const authedSlug = await verifySessionToken(store.get(CLIENT_COOKIE)?.value);
  if (!authedSlug || authedSlug !== slug) {
    return new NextResponse("unauthorized", { status: 401 });
  }

  const b64 = FILES[artifact];
  if (!b64) return new NextResponse("not found", { status: 404 });

  const html = Buffer.from(b64, "base64").toString("utf8");
  return new NextResponse(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
