import { NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/clients";
import { saveTokensFromCode } from "@/lib/google-oauth";

// Callback OAuth Google. "state" porte le jeton de session signé envoyé par
// /start : il identifie le client sans dépendre du cookie (toujours présent en
// pratique sur une redirection top-level, mais plus robuste ainsi).
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const slug = await verifySessionToken(state);

  if (!slug) {
    return NextResponse.redirect(new URL(`/client-access`, url).toString());
  }
  if (!code) {
    return NextResponse.redirect(new URL(`/client/${slug}?drive=error`, url).toString());
  }

  try {
    await saveTokensFromCode(slug, code);
  } catch {
    return NextResponse.redirect(new URL(`/client/${slug}?drive=error`, url).toString());
  }

  return NextResponse.redirect(new URL(`/client/${slug}?drive=connected`, url).toString());
}
