import { getTranslations, setRequestLocale } from "next-intl/server";
import { SceneStage } from "@/components/home/scene-stage";
import { OriginSection } from "@/components/home/origin-section";
import { TechnologySection } from "@/components/home/technology-section";
import { SppSection } from "@/components/home/spp-section";
import { EcosystemSection } from "@/components/home/ecosystem-section";
import { SolutionsSection } from "@/components/home/solutions-section";
import { AboutSection } from "@/components/home/about-section";
import { ActionSection } from "@/components/home/action-section";

const NODE_KEYS = [
  "research",
  "suppliers",
  "manufacturers",
  "analytical",
  "distribution",
  "pharmacies",
  "patients",
] as const;

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const tNodes = await getTranslations("home.ecosystem.nodes");
  const nodeLabels = Object.fromEntries(NODE_KEYS.map((key) => [key, tNodes(key)]));

  return (
    <div className="landing relative">
      <SceneStage nodeLabels={nodeLabels} />
      <main className="relative z-10">
        <OriginSection />
        <TechnologySection />
        <SppSection />
        <EcosystemSection />
        <SolutionsSection />
        <AboutSection />
        <ActionSection />
      </main>
    </div>
  );
}
