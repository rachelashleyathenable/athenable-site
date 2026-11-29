// Équipe Athenable, affichée dans l'accordéon "About" de l'accueil.
// Une seule source : porté depuis athenable-site-maquette/assets/team.js.
// Ne jamais publier de photo ou de bio inventée — `photo: null` tant qu'elle n'est pas fournie,
// auquel cas l'UI affiche les initiales/un avatar générique à la place.
export type TeamMember = {
  name: string;
  displayName?: string; // peut contenir un retour à la ligne (ex: "Michel-Antony\nNgan Yamb")
  initials?: string;
  roles: string[];
  bio: string;
  photo: string | null;
  linkedin: string;
};

export const team: readonly TeamMember[] = [
  {
    name: "Rachel Ashley",
    roles: ["CEO · Chief Executive Officer", "CFO · Chief Financial Officer"],
    bio: "Business engineer, multiple venture owner trained at ICHEC Brussels Management School.",
    photo: null,
    linkedin: "https://www.linkedin.com/in/rachel-a-84b718253/",
  },
  {
    name: "Yvan Olivier Ngame",
    roles: ["CTO · Chief Technology Officer"],
    bio: "Data & AI Engineer, Azure and IBM certified. Trained at the Université de Technologie de Troyes.",
    photo: null,
    linkedin: "https://www.linkedin.com/in/yvan-olivier-ngame/",
  },
  {
    name: "Michel-Antony Ngan Yamb",
    displayName: "Michel-Antony\nNgan Yamb",
    initials: "MN",
    roles: ["CSO · Chief Scientific Officer"],
    bio: "PhD candidate and teaching assistant in engineering sciences at the École polytechnique de Bruxelles.",
    photo: null,
    linkedin: "https://www.linkedin.com/in/michel-antony-ngan-yamb-7ba72921b/",
  },
] as const;
