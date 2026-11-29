import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/button";
import { siteConfig } from "@/lib/site-config";
import { HoloVideo } from "./holo-video";

export async function OriginSection() {
  const t = await getTranslations("home.origin");

  return (
    <section
      id="top"
      data-stage="0"
      className="scene relative overflow-hidden bg-navy pt-32 pb-24 text-white sm:pt-40"
    >
      <Image
        src="/scenes/stage-0.jpg"
        alt=""
        fill
        sizes="100vw"
        priority
        className="scene-fallback object-cover opacity-50"
      />
      <div className="relative mx-auto grid max-w-[1080px] gap-14 px-5 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div>
          <p className="mb-6 text-xs font-bold tracking-[0.16em] text-blue-light uppercase">
            {t("kicker")}
          </p>
          <h1 className="mb-7 max-w-[620px] font-display text-[clamp(32px,4.6vw,56px)] leading-[1.08] font-bold text-white">
            {t("title")}
          </h1>
          <p className="mb-10 max-w-[540px] text-[17px] leading-relaxed text-white/72">
            {t("lead")}
          </p>
          <div className="flex flex-wrap gap-4">
            <Button href={siteConfig.calendly} variant="white">
              {t("ctaDemo")}
            </Button>
            <Button href="/#solutions" variant="ghost-invert">
              {t("ctaSolutions")}
            </Button>
          </div>
        </div>

        <HoloVideo
          videoId={siteConfig.sppVideoId}
          title={t("holoTitle")}
          subtitle={t("holoSubtitle")}
          caption={t("holoCaption")}
          placeholder={t("holoPlaceholder")}
        />
      </div>

      <p className="relative mt-16 text-center text-xs tracking-wide text-white/40">
        {t("sceneCaption")}
      </p>
    </section>
  );
}
