import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/button";
import { siteConfig } from "@/lib/site-config";

export async function SolutionsSection() {
  const t = await getTranslations("home.solutions");

  return (
    <section id="solutions" data-stage="5" className="scene relative overflow-hidden bg-white py-28 sm:py-36">
      <Image src="/scenes/stage-5.jpg" alt="" fill sizes="100vw" className="scene-fallback object-cover opacity-15" />
      <div className="relative mx-auto max-w-[1080px] px-5 sm:px-8">
        <p className="mb-5 text-xs font-bold tracking-[0.16em] text-blue uppercase">{t("banner")}</p>
        <h2 className="mb-12 font-display text-[clamp(26px,3.4vw,38px)] font-bold text-navy">{t("title")}</h2>

        <article className="mb-8 rounded-2xl border border-line bg-ice p-8 sm:p-10">
          <span className="mb-2 block text-xs font-bold tracking-wide text-blue uppercase">{t("mainNum")}</span>
          <h3 className="mb-1 font-display text-2xl font-bold text-navy">{t("mainTitle")}</h3>
          <p className="mb-4 text-sm font-semibold text-blue">{t("mainTagline")}</p>
          <p className="mb-6 max-w-[620px] text-[15.5px] leading-relaxed text-ink-muted">{t("mainText")}</p>
          <Button href={siteConfig.calendly} variant="primary">
            {t("mainCta")}
          </Button>
        </article>

        <div className="grid gap-8 sm:grid-cols-2">
          <article className="rounded-2xl border border-line p-8">
            <span className="mb-2 block text-xs font-bold tracking-wide text-blue uppercase">{t("card1Num")}</span>
            <h3 className="mb-1 font-display text-xl font-bold text-navy">{t("card1Title")}</h3>
            <p className="mb-4 text-sm font-semibold text-blue">{t("card1Tagline")}</p>
            <p className="mb-6 text-[15px] leading-relaxed text-ink-muted">{t("card1Text")}</p>
            {/* TODO étape 4 : pointer vers la page "Create an account" MedTech dédiée une fois construite. */}
            <Link href={siteConfig.businessLoginUrl} className="text-sm font-semibold text-blue hover:underline">
              {t("card1Cta")} →
            </Link>
          </article>

          <article className="rounded-2xl border border-line p-8">
            <span className="mb-2 block text-xs font-bold tracking-wide text-blue uppercase">{t("card2Num")}</span>
            <h3 className="mb-1 font-display text-xl font-bold text-navy">{t("card2Title")}</h3>
            <p className="mb-4 text-sm font-semibold text-blue">{t("card2Tagline")}</p>
            <p className="mb-6 text-[15px] leading-relaxed text-ink-muted">{t("card2Text")}</p>
            <a
              href={siteConfig.calendly}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-blue hover:underline"
            >
              {t("card2Cta")} →
            </a>
          </article>
        </div>
      </div>

      <p className="relative mt-16 text-center text-xs tracking-wide text-ink-muted/60">{t("sceneCaption")}</p>
    </section>
  );
}
