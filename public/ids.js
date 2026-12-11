// Draft ids must work on a plain-HTTP LAN address, where crypto.randomUUID() is
// absent because the page is not a secure context. getRandomValues() is the one
// Crypto member that insecure contexts may use, so the fallback builds the same
// RFC 4122 version 4 shape from raw random bytes.
// Sources: MDN Crypto.randomUUID and Crypto.getRandomValues.
export function createUid(source = globalThis.crypto) {
  if (source && typeof source.randomUUID === "function") return source.randomUUID();
  if (!source || typeof source.getRandomValues !== "function")
    throw new Error("This browser cannot create a draft id. Use a current browser.");
  const bytes = source.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
