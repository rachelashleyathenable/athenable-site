import { getTranslations } from "next-intl/server";

const NODE_KEYS = [
  "research",
  "suppliers",
  "manufacturers",
  "analytical",
  "distribution",
  "pharmacies",
  "patients",
] as const;

export async function EcosystemSection() {
  const t = await getTranslations("home.ecosystem");

  return (
    <section
      id="vision"
      className="scene relative overflow-hidden bg-navy py-28 text-white sm:py-36"
      aria-labelledby="eco-title"
    >
      {/* Deux repères invisibles : la scène 3D passe de "capsule" à "réseau" entre ces deux points. */}
      <div data-stage="3" className="pointer-events-none absolute top-0 h-[45%] w-px" aria-hidden="true" />
      <div data-stage="4" className="pointer-events-none absolute bottom-0 h-[55%] w-px" aria-hidden="true" />

      <div className="relative mx-auto max-w-[680px] px-5 sm:px-8">
        <p className="mb-8 text-xs font-bold tracking-[0.16em] text-blue-light uppercase">{t("banner")}</p>
        <h2 id="eco-title" className="mb-6 font-display text-[clamp(26px,3.4vw,38px)] leading-[1.15] font-bold text-white">
          {t("title")}
        </h2>
        <p className="mb-5 text-[17px] leading-relaxed text-white/72">{t("lead")}</p>
        <p className="mb-5 font-display text-lg font-semibold text-icy">{t("turn")}</p>
        <p className="mb-10 text-[15.5px] leading-relaxed text-white/72">{t("body1")}</p>

        <h3 className="mb-4 font-display text-xl font-bold text-white">{t("subTitle")}</h3>
        <p className="mb-4 text-sm font-semibold text-blue-light">{t("kicker")}</p>
        <p className="mb-5 text-[15.5px] leading-relaxed text-white/72">{t("body2")}</p>
        <p className="mb-10 text-[15.5px] leading-relaxed text-white/72">{t("body3")}</p>

        {/* Alternative accessible au visuel 3D : la même information en liste, lisible par tous. */}
        <ul className="mb-10 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {NODE_KEYS.map((key) => (
            <li
              key={key}
              className={`rounded-full border px-4 py-2 text-center text-[13px] font-medium ${
                key === "manufacturers"
                  ? "border-icy text-icy"
                  : "border-white/20 text-white/70"
              }`}
            >
              {t(`nodes.${key}`)}
            </li>
          ))}
        </ul>

        <p className="space-y-1 text-[15px] leading-relaxed text-white/60">
          <span className="block">{t("closeToday")}</span>
          <span className="block font-semibold text-white">{t("closeTomorrow")}</span>
        </p>
      </div>
    </section>
  );
}
