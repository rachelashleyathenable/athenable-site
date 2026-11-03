// Résout la clé Anthropic à utiliser pour un client donné : une clé dédiée
// (ANTHROPIC_API_KEY_<SLUG>) si elle existe, sinon la clé globale du site.
// Permet de donner à un client sa propre clé (facturation, quota séparés)
// sans affecter les autres usages du site (chat, génération SEO, etc.) qui
// continuent d'utiliser ANTHROPIC_API_KEY directement.

function envKeyVarName(slug: string): string {
  return "ANTHROPIC_API_KEY_" + slug.toUpperCase().replace(/-/g, "_");
}

export function getAnthropicApiKey(slug: string): string {
  const perClient = process.env[envKeyVarName(slug)]?.trim();
  const key = perClient || process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY manquante");
  return key;
}
