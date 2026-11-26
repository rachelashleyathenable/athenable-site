"use client";

import { usePathname } from "next/navigation";

// Affiche un artéfact HTML autonome réhébergé (pas un composant React) via
// /client/<slug>/raw/<artifactId>, dans une iframe same-origin pour que ses
// appels fetch relatifs portent le cookie de session du client.
export default function RawArtifactClient({ artifactId }: { artifactId: string }) {
  const pathname = usePathname();
  const slug = pathname.split("/")[2] ?? "minova";

  return (
    <iframe
      src={`/client/${slug}/raw/${artifactId}`}
      title={artifactId}
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", border: 0 }}
    />
  );
}
