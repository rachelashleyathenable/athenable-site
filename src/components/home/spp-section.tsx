import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/button";
import { siteConfig } from "@/lib/site-config";

export async function SppSection() {
  const t = await getTranslations("home.spp");

  return (
    <section id="spp" data-stage="2" className="scene relative overflow-hidden bg-ice py-28 sm:py-36">
      <Image src="/scenes/stage-2.jpg" alt="" fill sizes="100vw" className="scene-fallback object-cover opacity-20" />
      <div className="relative mx-auto max-w-[680px] px-5 text-right sm:px-8">
        <p className="mb-5 text-xs font-bold tracking-[0.16em] text-blue uppercase">{t("banner")}</p>
        <p className="mb-3 text-sm font-semibold text-blue">{t("kicker")}</p>
        <h2 className="mb-6 font-display text-[clamp(26px,3.4vw,38px)] leading-[1.15] font-bold text-navy">
          {t("title")}
        </h2>
        <p className="mb-6 text-[17px] leading-relaxed text-ink-muted">{t("lead")}</p>
        <p className="mb-10 text-[15.5px] leading-relaxed text-ink-muted">{t("body")}</p>

        <div className="mb-10 rounded-xl border border-line bg-white p-6 text-left">
          <h3 className="mb-2 font-display text-base font-bold text-navy">{t("contextTitle")}</h3>
          <p className="text-[14.5px] leading-relaxed text-ink-muted">{t("contextText")}</p>
        </div>

        <div className="flex justify-end">
          <Button href={siteConfig.calendly} variant="primary">
            {t("cta")}
          </Button>
        </div>
      </div>

      <p className="relative mt-16 text-center text-xs tracking-wide text-ink-muted/60">{t("sceneCaption")}</p>
    </section>
  );
}
