import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  serverExternalPackages: ["sanity", "next-sanity", "@sanity/vision"],
  devIndicators: false,
  async redirects() {
    // /services et /a-propos sont devenues des ancres de l'accueil refondu
    // (#solutions, #about) : on garde les anciennes URLs vivantes.
    const pages = [
      { from: "services", to: "/#solutions" },
      { from: "a-propos", to: "/#about" },
    ];
    const locales = ["", "/en", "/nl"];
    const legacyRedirects = pages.flatMap(({ from, to }) =>
      locales.map((prefix) => ({
        source: `${prefix}/${from}`,
        destination: `${prefix}${to}`,
        permanent: true,
      })),
    );

    // La maquette est servie telle quelle (public/site/*, cf. src/proxy.ts) :
    // les anciennes adresses React pointent maintenant vers ses pages, quelle
    // que soit la langue (la maquette elle-même n'est pas localisée).
    const siteRoutes = [
      { from: "entreprise", to: "/client-access" },
      { from: "entreprise/connexion", to: "/client-access" },
      { from: "entreprise/creer-un-compte", to: "/create-account" },
    ];
    const siteRedirects = siteRoutes.flatMap(({ from, to }) =>
      locales.map((prefix) => ({
        source: `${prefix}/${from}`,
        destination: to,
        permanent: true,
      })),
    );

    return [...legacyRedirects, ...siteRedirects];
  },
};

export default withNextIntl(nextConfig);
