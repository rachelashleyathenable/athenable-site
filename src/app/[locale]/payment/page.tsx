import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "payment" });
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

// Jamais de carte collectée ici : le bouton ouvre un lien de paiement Stripe
// (Payment Link ou Checkout) défini côté Vercel. Tant que la variable
// d'environnement est vide, le bouton reste désactivé — cf. payment.html
// de la maquette, "Payment link coming soon".
export default async function PaymentPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("payment");
  const paymentUrl = process.env.NEXT_PUBLIC_STRIPE_PAYMENT_URL;

  const summary = [
    { label: t("planLabel"), value: t("tbc") },
    { label: t("billingLabel"), value: t("tbc") },
    { label: t("toolsLabel"), value: t("tbc") },
    { label: t("totalLabel"), value: t("tbc") },
  ];

  return (
    <section className="bg-ice py-28 sm:py-36">
      <div className="mx-auto max-w-[480px] px-5 sm:px-8">
        <div className="mb-8">
          <Link href="/entreprise/creer-un-compte" className="text-sm font-medium text-ink-muted hover:text-navy">
            ← {t("back")}
          </Link>
        </div>

        <div className="rounded-xl border border-line bg-white p-8 shadow-sm">
          <h1 className="mb-6 font-display text-xl font-bold text-navy">{t("title")}</h1>

          <dl className="mb-8 space-y-4 border-y border-line py-6">
            {summary.map((row) => (
              <div key={row.label} className="flex items-baseline justify-between gap-4">
                <dt className="text-sm text-ink-muted">{row.label}</dt>
                <dd className="text-sm font-semibold text-navy">{row.value}</dd>
              </div>
            ))}
          </dl>

          <p className="mb-6 text-xs leading-relaxed text-ink-muted">{t("secureNote")}</p>

          {paymentUrl ? (
            <a
              href={paymentUrl}
              className="block w-full rounded-lg bg-blue px-7 py-4 text-center text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#2670c7]"
            >
              {t("ctaReady")}
            </a>
          ) : (
            <span
              aria-disabled="true"
              title={t("ctaSoonTitle")}
              className="block w-full cursor-not-allowed rounded-lg bg-line px-7 py-4 text-center text-[15px] font-semibold text-ink-muted"
            >
              {t("ctaSoon")}
            </span>
          )}
        </div>

        <p className="mt-8 text-center text-sm text-ink-muted">
          {t("afterText")}{" "}
          <Link href="/entreprise/connexion" className="font-semibold text-blue hover:underline">
            {t("afterCta")}
          </Link>
        </p>
      </div>
    </section>
  );
}
