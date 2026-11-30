// Finds car dealers on OpenStreetMap (Nominatim + Overpass, free and keyless) and looks for a published
// contact email on each dealer's own website. Server-only: it fetches third-party URLs.
const UA = "RealityCheckAdmin/1.0 (dealer directory)"; // generic client name: no personal contact details in requests

export type FoundDealer = {
  osm_id: string;
  name: string;
  city: string;
  address: string | null;
  phone: string | null;
  website: string | null;
  email: string | null;
  email_source: "osm" | null;
  lat: number | null;
  lon: number | null;
};

type OsmElement = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };

export async function geocode(place: string) {
  // shortcut: India only (countrycodes=in), drop the parameter to search worldwide
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(place)}`;
  const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en" }, signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`Place lookup failed (${res.status})`);
  const [hit] = await res.json();
  if (!hit) throw new Error(`Couldn't find "${place}" on the map`);
  return { lat: Number(hit.lat), lon: Number(hit.lon), label: String(hit.display_name) };
}

// Public Overpass instances are often overloaded, so try the next one on failure.
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];

export async function overpassDealers(lat: number, lon: number, radiusM: number): Promise<OsmElement[]> {
  const q = `[out:json][timeout:25];nwr["shop"="car"](around:${Math.round(radiusM)},${lat},${lon});out center tags 400;`;
  let last = "";
  for (const url of OVERPASS) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" },
        body: `data=${encodeURIComponent(q)}`,
        signal: AbortSignal.timeout(18000),
      });
      if (res.ok) return (await res.json()).elements ?? [];
      last = `${res.status}`;
    } catch (e) {
      last = (e as Error).name === "TimeoutError" ? "timeout" : (e as Error).message;
    }
  }
  throw new Error(`OpenStreetMap search failed (${last}), try again in a minute`);
}

// Fallback when every Overpass instance is busy: Nominatim's "car shop in <place>" search (shop=car, max 40 results).
export async function nominatimDealers(place: string): Promise<OsmElement[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=40&extratags=1&addressdetails=1&countrycodes=in&q=${encodeURIComponent(`car shop in ${place}`)}`;
  const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en" }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`OpenStreetMap search failed (${res.status}), try again in a minute`);
  const hits: any[] = await res.json();
  return hits.filter((h) => h.category === "shop" && h.type === "car").map((h) => ({
    type: h.osm_type, id: h.osm_id, lat: Number(h.lat), lon: Number(h.lon),
    tags: {
      ...h.extratags, name: h.name,
      "addr:housenumber": h.address?.house_number, "addr:street": h.address?.road, "addr:suburb": h.address?.suburb,
      "addr:city": h.address?.city ?? h.address?.town, "addr:postcode": h.address?.postcode,
    },
  }));
}

/** Dealers around a place: Overpass radius search, falling back to Nominatim when Overpass is down. */
export async function searchDealers(place: string, radiusKm: number) {
  const g = await geocode(place);
  let elements: OsmElement[], source = "overpass";
  try {
    elements = await overpassDealers(g.lat, g.lon, radiusKm * 1000);
  } catch {
    elements = await nominatimDealers(place);
    source = "nominatim";
  }
  const dealers = elements.map((e) => toDealer(e, place)).filter((d): d is FoundDealer => d !== null);
  return { place: g.label, source, dealers };
}

const clean = (v?: string) => v?.split(";")[0].trim() || null; // OSM packs multiple values as "a;b"

export function toDealer(el: OsmElement, city: string): FoundDealer | null {
  const t = el.tags ?? {};
  if (!t.name) return null;
  const email = clean(t["contact:email"] ?? t.email)?.toLowerCase() ?? null;
  const address = [t["addr:housenumber"], t["addr:street"], t["addr:suburb"], t["addr:city"], t["addr:postcode"]].filter(Boolean).join(", ");
  return {
    osm_id: `${el.type}/${el.id}`,
    name: t.name.slice(0, 160),
    city,
    address: address || null,
    phone: clean(t["contact:phone"] ?? t.phone ?? t["contact:mobile"] ?? t.mobile),
    website: clean(t["contact:website"] ?? t.website ?? t.url),
    email: email && isEmail(email) ? email : null,
    email_source: email && isEmail(email) ? "osm" : null,
    lat: el.lat ?? el.center?.lat ?? null,
    lon: el.lon ?? el.center?.lon ?? null,
  };
}

export const isEmail = (s: string) => /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(s) && s.length <= 254;

const JUNK = /\.(png|jpe?g|gif|svg|webp|css|js)$|@(example|domain|email|yourdomain)\.|@([\w-]+\.)*(sentry|sentry-next|wixpress)\.|^(your|name|user|test|noreply|no-reply)@/i;

/** Emails published in a page, same-domain ones first. */
export function extractEmails(html: string, siteHost?: string) {
  const text = html.replace(/&#0*64;|&#x0*40;|\s?\[at\]\s?|\s?\(at\)\s?/gi, "@").replace(/%40/g, "@");
  const found = new Set<string>();
  for (const m of text.matchAll(/[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/gi)) {
    const e = m[0].toLowerCase().replace(/^mailto:/, "");
    if (isEmail(e) && !JUNK.test(e)) found.add(e);
  }
  const host = siteHost?.replace(/^www\./, "");
  const other = (e: string) => Number(Boolean(host) && !e.endsWith(`@${host}`) && !e.endsWith(`.${host}`));
  return [...found].sort((a, b) => other(a) - other(b));
}

// shortcut: blocks IP literals and local names but not DNS rebinding; fine for an admin-only lookup, harden if exposed publicly
function safeUrl(raw: string) {
  const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  const h = u.hostname.toLowerCase();
  if (!/^https?:$/.test(u.protocol) || h === "localhost" || /^[\d.]+$/.test(h) || h.includes(":") || h.startsWith("[") || /\.(local|internal|localhost)$/.test(h) || !h.includes("."))
    throw new Error("Website address not allowed");
  return u;
}

async function getPage(start: URL) {
  let url = start;
  for (let hop = 0; hop < 4; hop++) {
    const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "manual", signal: AbortSignal.timeout(8000) });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      url = safeUrl(new URL(res.headers.get("location")!, url).toString()); // re-check every redirect target
      continue;
    }
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) return "";
    return (await res.text()).slice(0, 1_000_000);
  }
  return "";
}

/** Looks for a published email on the dealer's homepage, then its contact page. */
export async function emailFromWebsite(website: string) {
  const home = safeUrl(website);
  for (const path of ["", "/contact", "/contact-us", "/contactus"]) {
    const html = await getPage(path ? new URL(path, home) : home).catch(() => "");
    const [email] = extractEmails(html, home.hostname);
    if (email) return email;
  }
  return null;
}
