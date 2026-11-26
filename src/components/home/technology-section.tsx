import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { siteConfig } from "@/lib/site-config";

export async function TechnologySection() {
  const t = await getTranslations("home.technology");

  const points = [
    { title: t("point1Title"), text: t("point1Text") },
    { title: t("point2Title"), text: t("point2Text") },
    { title: t("point3Title"), text: t("point3Text") },
  ];
  const steps = [
    { label: t("step1Label"), text: t("step1Text") },
    { label: t("step2Label"), text: t("step2Text") },
    { label: t("step3Label"), text: t("step3Text") },
    { label: t("step4Label"), text: t("step4Text") },
  ];

  return (
    <section id="technology" data-stage="1" className="scene relative overflow-hidden bg-navy py-28 text-white sm:py-36">
      <Image src="/scenes/stage-1.jpg" alt="" fill sizes="100vw" className="scene-fallback object-cover opacity-50" />
      <div className="relative mx-auto max-w-[680px] px-5 sm:px-8">
        <p className="mb-5 text-xs font-bold tracking-[0.16em] text-blue-light uppercase">{t("banner")}</p>
        <p className="mb-3 text-sm font-semibold text-icy">{t("kicker")}</p>
        <h2 className="mb-6 font-display text-[clamp(26px,3.4vw,38px)] leading-[1.15] font-bold text-white">
          {t("title")}
        </h2>
        <p className="mb-10 text-[17px] leading-relaxed text-white/72">{t("lead")}</p>

        <ul className="mb-12 space-y-5">
          {points.map((p) => (
            <li key={p.title} className="text-[15.5px] leading-relaxed text-white/80">
              <strong className="font-display text-white">{p.title}</strong> {p.text}
            </li>
          ))}
        </ul>

        <h3 className="mb-6 font-display text-xl font-bold text-white">{t("subTitle")}</h3>
        <ol className="mb-10 grid gap-5 sm:grid-cols-2">
          {steps.map((s) => (
            <li key={s.label} className="rounded-lg border border-white/15 p-5">
              <span className="mb-2 block text-xs font-bold tracking-wide text-blue-light">{s.label}</span>
              <span className="text-[14.5px] leading-relaxed text-white/75">{s.text}</span>
            </li>
          ))}
        </ol>

        {siteConfig.lovableDemoUrl ? (
          <a
            href={siteConfig.lovableDemoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold text-blue-light hover:underline"
          >
            {t("demoCta")} →
          </a>
        ) : (
          <p className="text-sm font-semibold text-white/40">{t("demoCta")} — {t("demoSoon")}</p>
        )}
      </div>

      <p className="relative mt-16 text-center text-xs tracking-wide text-white/40">{t("sceneCaption")}</p>
    </section>
  );
}
