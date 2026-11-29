// Chiffrement au repos (AES-GCM, Web Crypto) des jetons OAuth stockés dans
// client_oauth_tokens. Clé unique pour tout le site, dans la variable d'env
// OAUTH_TOKEN_ENCRYPTION_KEY (chaîne aléatoire d'au moins 32 caractères — en
// générer une avec `openssl rand -base64 32`).

function b64urlFromBytes(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function bytesFromB64url(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/").padEnd(b64url.length + ((4 - (b64url.length % 4)) % 4), "=");
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function getKey(): Promise<CryptoKey> {
  const secret = process.env.OAUTH_TOKEN_ENCRYPTION_KEY;
  if (!secret) {
    throw new Error("Missing environment variable: OAUTH_TOKEN_ENCRYPTION_KEY");
  }
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(secret));
  return crypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

// Format stocké : "<iv base64url>.<ciphertext base64url>"
export async function encryptSecret(plaintext: string): Promise<string> {
  const key = await getKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const enc = new TextEncoder();
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(plaintext));
  return `${b64urlFromBytes(iv)}.${b64urlFromBytes(new Uint8Array(ciphertext))}`;
}

export async function decryptSecret(stored: string): Promise<string> {
  const [ivPart, dataPart] = stored.split(".");
  if (!ivPart || !dataPart) throw new Error("malformed_encrypted_value");
  const key = await getKey();
  const iv = bytesFromB64url(ivPart);
  const data = bytesFromB64url(dataPart);
  const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv: iv as BufferSource }, key, data as BufferSource);
  return new TextDecoder().decode(plaintext);
}
