"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/button";
import { siteConfig } from "@/lib/site-config";

// Demande de compte "MedTech Innovation Suite" (/entreprise/creer-un-compte) :
// un formulaire (nom, société, email), puis — une fois envoyé — la feuille de
// route des étapes suivantes (Calendly, paiement, accès). Porté depuis
// create-account.html de la maquette ; les étapes restent toutes visibles une
// fois révélées (pas d'assistant pas-à-pas strict), fidèle au prototype.
export function CreateAccountFlow() {
  const t = useTranslations("createAccount");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "done">("idle");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !company.trim() || !email.trim()) return;
    setStatus("loading");
    try {
      const res = await fetch("/api/medtech/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, company, email }),
      });
      setStatus(res.ok ? "done" : "error");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div className="mx-auto max-w-[560px] rounded-xl border border-line bg-white p-8 shadow-sm">
        <h2 className="mb-2 font-display text-xl font-bold text-navy">{t("successTitle")}</h2>
        <p className="mb-8 text-[15px] leading-relaxed text-ink-muted">{t("successText")}</p>

        <ol className="space-y-6">
          <li>
            <span className="mb-1 block text-xs font-bold tracking-wide text-blue uppercase">
              {t("step2Label")}
            </span>
            <h3 className="mb-1 font-display text-base font-bold text-navy">{t("step2Title")}</h3>
            <p className="mb-3 text-sm text-ink-muted">{t("step2Text")}</p>
            <a
              href={siteConfig.calendly}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-blue hover:underline"
            >
              {t("step2Cta")} →
            </a>
          </li>
          <li>
            <span className="mb-1 block text-xs font-bold tracking-wide text-blue uppercase">
              {t("step3Label")}
            </span>
            <h3 className="mb-1 font-display text-base font-bold text-navy">{t("step3Title")}</h3>
            <p className="mb-3 text-sm text-ink-muted">{t("step3Text")}</p>
            <Link href="/payment" className="text-sm font-semibold text-blue hover:underline">
              {t("step3Cta")} →
            </Link>
          </li>
          <li>
            <span className="mb-1 block text-xs font-bold tracking-wide text-blue uppercase">
              {t("step4Label")}
            </span>
            <h3 className="mb-1 font-display text-base font-bold text-navy">{t("step4Title")}</h3>
            <p className="mb-3 text-sm text-ink-muted">{t("step4Text")}</p>
            <Link href="/entreprise/connexion" className="text-sm font-semibold text-blue hover:underline">
              {t("step4Cta")} →
            </Link>
          </li>
        </ol>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      autoComplete="on"
      className="mx-auto max-w-[480px] rounded-xl border border-line bg-white p-8 shadow-sm"
    >
      <h2 className="mb-2 font-display text-xl font-bold text-navy">{t("formTitle")}</h2>
      <p className="mb-6 text-[15px] leading-relaxed text-ink-muted">{t("formText")}</p>

      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-navy">{t("nameLabel")}</span>
          <input
            type="text"
            name="name"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-lg border border-line bg-ice px-4 py-3 text-[15px] text-ink outline-none focus:border-blue"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-navy">{t("companyLabel")}</span>
          <input
            type="text"
            name="company"
            autoComplete="organization"
            required
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="rounded-lg border border-line bg-ice px-4 py-3 text-[15px] text-ink outline-none focus:border-blue"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-navy">{t("emailLabel")}</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-line bg-ice px-4 py-3 text-[15px] text-ink outline-none focus:border-blue"
          />
        </label>

        {status === "error" && (
          <p role="alert" className="text-sm font-medium text-[#c0392b]">
            {t("errorGeneric")}
          </p>
        )}

        <Button type="submit" variant="primary" disabled={status === "loading"} className="mt-2">
          {status === "loading" ? t("submitting") : t("submit")}
        </Button>
      </div>
    </form>
  );
}
