export const siteConfig = {
  name: "Athenable",
  tagline: "Élargissez votre vision. Affinez vos décisions.",
  siteUrl: "https://athenable.app",
  linkedin: "https://www.linkedin.com/in/rachel-a-84b718253/",
  email: "RachelAshley@Athenable.onmicrosoft.com",
  calendly: "https://calendly.com/rachelashley-athenable/30min",
  instagram: "https://www.instagram.com/a.thenable/",
  youtube: "https://www.youtube.com/@athenable-v4r",
  communityUrl: "https://www.reddit.com/r/AnalyseEtDecision",
  linkedinGroup: "https://www.linkedin.com/groups/35150004/",
  // TODO: remplacer par l'ID de la vidéo YouTube de l'hologramme (section Origin de l'accueil)
  demoVideoId: "",
  // TODO: remplacer par l'ID de la vidéo YouTube de la démonstration SPP de 60s (section "In action")
  sppVideoId: "",
  // TODO: URL du prototype Lovable de Rachel (slot "Technology"). Laisser vide tant qu'il n'est pas prêt —
  // ne jamais construire de fausse démo à la place.
  lovableDemoUrl: "",
  methodologyUrl: "https://www.reddit.com/r/AnalyseEtDecision",
  // En attendant que l'app Athenable Starter soit prête, redirige vers le groupe LinkedIn communautaire
  starterAppUrl: "https://www.linkedin.com/groups/35150004/",
  // Page interne "Athenable pour entreprise" (onglets client / non-client)
  businessLoginUrl: "/entreprise",
} as const;

export const navLinks = [
  { href: siteConfig.businessLoginUrl, key: "clientLogin" },
  { href: "/blog", key: "blog" },
  { href: "/academy", key: "academy" },
] as const;
