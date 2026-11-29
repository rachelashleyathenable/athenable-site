import { getTranslations } from "next-intl/server";
import { TeamGrid } from "./team-grid";

export async function AboutSection() {
  const t = await getTranslations("home.about");

  return (
    <section id="about" className="scene bg-navy py-28 text-white sm:py-36">
      <div className="mx-auto max-w-[680px] px-5 text-center sm:px-8">
        <p className="mb-5 text-xs font-bold tracking-[0.16em] text-blue-light uppercase">{t("banner")}</p>
        <p className="mb-3 text-sm font-semibold text-icy">{t("kicker")}</p>
        <h2 className="mb-6 font-display text-[clamp(26px,3.4vw,38px)] leading-[1.15] font-bold text-white">
          {t("titleLine1")}
          <br />
          {t("titleLine2")}
        </h2>
        <p className="mb-5 text-[17px] leading-relaxed text-white/80">{t("lead")}</p>
        <p className="mb-5 text-[15.5px] leading-relaxed text-white/70">{t("body")}</p>
        <p className="text-sm font-semibold text-white/50">{t("place")}</p>
      </div>

      <div className="mx-auto mt-24 max-w-[960px] px-5 sm:px-8">
        <div className="mb-14 text-center">
          <p className="mb-3 text-xs font-bold tracking-[0.16em] text-blue-light uppercase">{t("teamBanner")}</p>
          <h3 className="mb-3 font-display text-xl font-bold text-white">{t("teamSubTitle")}</h3>
          <p className="mx-auto max-w-[520px] text-[15px] leading-relaxed text-white/65">{t("teamText")}</p>
        </div>
        <TeamGrid />
      </div>
    </section>
  );
}
