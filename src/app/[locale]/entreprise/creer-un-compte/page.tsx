import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { VideoBackground } from "@/components/video-background";
import { CreateAccountFlow } from "@/components/create-account-flow";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "createAccount" });
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

export default async function CreateAccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("createAccount");

  return (
    <section className="relative overflow-hidden py-28 sm:py-32">
      <VideoBackground src="/experience-bg.mp4" />
      <div aria-hidden="true" className="absolute inset-0 bg-navy/80" />
      <div className="relative mx-auto max-w-[1080px] px-5 sm:px-8">
        <div className="mx-auto mb-8 max-w-[480px]">
          <Link href="/entreprise" className="text-sm font-medium text-white/70 hover:text-white">
            ← {t("back")}
          </Link>
        </div>
        <div className="mx-auto mb-10 max-w-[560px] text-center text-white">
          <h1 className="mb-3 font-display text-[clamp(26px,3.2vw,34px)] leading-tight">{t("title")}</h1>
          <p className="text-[15.5px] leading-relaxed text-white/72">{t("subtitle")}</p>
        </div>
        <CreateAccountFlow />
      </div>
    </section>
  );
}
