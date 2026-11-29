import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "academy" });
  return { title: t("metaTitle") };
}

export default async function AcademyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("academy");

  return (
    <div className="mx-auto max-w-[720px] px-5 py-32 text-center sm:px-8">
      <h1 className="mb-4 font-display text-3xl font-bold text-navy">{t("title")}</h1>
      <p className="text-[16px] leading-relaxed text-ink-muted">{t("inPreparation")}</p>
    </div>
  );
}
