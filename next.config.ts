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
    return pages.flatMap(({ from, to }) =>
      locales.map((prefix) => ({
        source: `${prefix}/${from}`,
        destination: `${prefix}${to}`,
        permanent: true,
      })),
    );
  },
};

export default withNextIntl(nextConfig);
