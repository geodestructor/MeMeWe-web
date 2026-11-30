// SWEGenerator: Base64 + firma HMAC-SHA1 (Web Crypto)
const KEY = "2559F3" + "5097-" + "2021";
const enc = new TextEncoder();

export function toBase64(str) {
  const bytes = enc.encode(str); let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
export function fromBase64(b64) {
  const bin = atob(b64); const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  return new TextDecoder("utf-8").decode(bytes);
}
export async function signLevel(minifiedJson) {
  const b64 = toBase64(minifiedJson);
  const key = await crypto.subtle.importKey("raw", enc.encode(KEY), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(b64));
  const hex = [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, "0")).join("");
  return b64 + hex;
}
// Decodifica un .swe (Base64 + 40 chars de firma) → string JSON | null
export function decodeSwe(raw) {
  try {
    raw = raw.replace(/[\x00-\x1F\x7F-\x9F]/g, "").trim();
    if (raw.length < 40) return null;
    return fromBase64(raw.slice(0, -40).replace(/[^A-Za-z0-9+/=]/g, "")).trim();
  } catch (e) { console.error("decodeSwe", e); return null; }
}
