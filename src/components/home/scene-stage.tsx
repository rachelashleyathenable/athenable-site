"use client";

import dynamic from "next/dynamic";

const Scene3D = dynamic(() => import("./scene-3d").then((m) => m.Scene3D), { ssr: false });

// Frontière client : next/dynamic avec ssr:false n'est autorisé que depuis un
// composant client, donc ce petit wrapper isole Scene3D (lourd, Three.js)
// pour que le reste de l'accueil reste rendu côté serveur.
export function SceneStage({ nodeLabels }: { nodeLabels: Record<string, string> }) {
  return <Scene3D nodeLabels={nodeLabels} />;
}
