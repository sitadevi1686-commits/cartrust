// Server-only Supabase access over its REST API (PostgREST). Uses the service-role key, so never import from client code.
const URL_ = process.env.SUPABASE_URL?.replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const dbConfigured = () => Boolean(URL_ && KEY);

export async function rest(path: string, init: RequestInit & { headers?: Record<string, string> } = {}) {
  if (!URL_ || !KEY) throw new Error("Supabase is not configured: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
  const res = await fetch(`${URL_}/rest/v1/${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      apikey: KEY,
      ...(KEY.startsWith("eyJ") ? { Authorization: `Bearer ${KEY}` } : {}), // legacy JWT keys; new sb_secret_ keys go in apikey only
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...init.headers,
    },
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const text = await res.text();
  return { data: text ? JSON.parse(text) : null, range: res.headers.get("content-range") };
}

/** Row count for a PostgREST filter, e.g. count("listings", "verdict=eq.red"). */
export async function count(table: string, filter = "") {
  const { range } = await rest(`${table}?select=id${filter ? `&${filter}` : ""}`, { headers: { Prefer: "count=exact", Range: "0-0" } });
  return Number(range?.split("/")[1] ?? 0);
}
