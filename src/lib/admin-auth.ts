// Shared-password admin gate. The cookie holds HMAC(ADMIN_PASSWORD, tag): it can't be forged without the password
// and changing the password signs everyone out. Web Crypto, so it runs in middleware (edge) and route handlers.
export const ADMIN_COOKIE = "rc_admin";
const TAG = "reality-check-admin-v1";

async function hmac(key: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function sessionToken() {
  const pw = process.env.ADMIN_PASSWORD;
  return pw ? hmac(pw, TAG) : null; // no password set → admin is closed
}

export async function isValidSession(cookie?: string) {
  const token = await sessionToken();
  return Boolean(token && cookie && same(cookie, token));
}

export async function passwordMatches(input: string) {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return false;
  return same(await hmac(TAG, input), await hmac(TAG, pw)); // hash first so the compare is length-independent
}
