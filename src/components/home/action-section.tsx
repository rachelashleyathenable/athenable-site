import { getTranslations } from "next-intl/server";
import { Button } from "@/components/button";
import { siteConfig } from "@/lib/site-config";

export async function ActionSection() {
  const t = await getTranslations("home.action");

  return (
    <section data-stage="6" className="scene bg-white py-28 text-center sm:py-36" aria-labelledby="action-title">
      <div className="mx-auto max-w-[620px] px-5 sm:px-8">
        <h2 id="action-title" className="mb-8 font-display text-[clamp(26px,3.4vw,38px)] font-bold text-navy">
          {t("title")}
        </h2>
        <Button href={siteConfig.linkedinGroup} variant="ghost">
          {t("cta")}
        </Button>
      </div>
    </section>
  );
}
