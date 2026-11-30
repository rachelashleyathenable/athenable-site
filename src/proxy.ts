import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { CLIENT_COOKIE, verifySessionToken } from "./lib/clients";

const intlMiddleware = createIntlMiddleware(routing);

// Maquette servie telle quelle (public/site/*, copiée depuis athenable-site-maquette,
// voir public/site/assets/routes.js) : adresse publique -> fichier maquette. Tenu
// synchronisé avec la table MAP de public/site/assets/routes.js.
const SITE_FILE_MAP: Record<string, string> = {
  "/": "/site/index.html",
  "/en": "/site/index.html",
  "/fr": "/site/index.html",
  "/nl": "/site/index.html",
  "/blog": "/site/blog/index.html",
  "/en/blog": "/site/blog/index.html",
  "/fr/blog": "/site/blog/index.html",
  "/nl/blog": "/site/blog/index.html",
  "/blog/article": "/site/blog/article.html",
  "/academy": "/site/academy/index.html",
  "/en/academy": "/site/academy/index.html",
  "/fr/academy": "/site/academy/index.html",
  "/nl/academy": "/site/academy/index.html",
  "/client-access": "/site/client-access.html",
  "/en/client-access": "/site/client-access.html",
  "/fr/client-access": "/site/client-access.html",
  "/nl/client-access": "/site/client-access.html",
  "/create-account": "/site/create-account.html",
  "/en/create-account": "/site/create-account.html",
  "/fr/create-account": "/site/create-account.html",
  "/nl/create-account": "/site/create-account.html",
  "/payment": "/site/payment.html",
  "/en/payment": "/site/payment.html",
  "/fr/payment": "/site/payment.html",
  "/nl/payment": "/site/payment.html",
};

function checkAdminAuth(request: NextRequest) {
  const password = process.env.ADMIN_DASHBOARD_PASSWORD;
  const expected = password ? "Basic " + Buffer.from(`admin:${password}`).toString("base64") : null;
  const auth = request.headers.get("authorization");

  if (!expected || auth !== expected) {
    return new NextResponse("Authentication required", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="Admin"' },
    });
  }

  return null;
}

// Espace client protégé (/client/<slug>) : l'artéfact n'est servi qu'avec un
// cookie de session valide dont le slug correspond à l'URL. Sinon on renvoie
// vers la page de connexion /entreprise.
async function checkClientAuth(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestedSlug = pathname.split("/")[2] ?? "";
  const token = request.cookies.get(CLIENT_COOKIE)?.value;
  const slug = await verifySessionToken(token);

  if (!slug || slug !== requestedSlug) {
    return NextResponse.redirect(new URL("/client-access", request.url));
  }
  return NextResponse.next();
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/client" || pathname.startsWith("/client/")) {
    return checkClientAuth(request);
  }

  if (pathname.startsWith("/admin") || pathname.startsWith("/api/seo")) {
    const authResponse = checkAdminAuth(request);
    return authResponse ?? NextResponse.next();
  }

  // /_blob/<id> sert les images des artéfacts réhébergés (chemin en dur
  // attendu par leur HTML). Le middleware i18n ne doit pas y toucher : sans
  // cette exclusion il réécrit en /fr/_blob/<id>, qui n'existe pas (404).
  if (pathname.startsWith("/_blob")) {
    return NextResponse.next();
  }

  const siteFile = SITE_FILE_MAP[pathname];
  if (siteFile) {
    const url = request.nextUrl.clone();
    url.pathname = siteFile;
    return NextResponse.rewrite(url);
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/api/seo/:path*",
    "/client/:path*",
    "/_blob/:path*",
    "/((?!api|studio|_next|.*\\..*).*)",
  ],
};
