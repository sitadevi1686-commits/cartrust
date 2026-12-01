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

const num = "(-?\\d{1,3}(?:\\.\\d+)?)";
/** A point from a Google Maps link (place pin !3d…!4d…, then ?q=/ll=, then the @lat,lng view centre) or plain "lat, lng". */
export function parsePoint(s: string): { lat: number; lon: number } | null {
  const m = s.match(new RegExp(`!3d${num}!4d${num}`))
    ?? s.match(new RegExp(`[?&](?:q|query|ll|center|destination)=${num}(?:,|%2C)\\s*${num}`, "i"))
    ?? s.match(new RegExp(`@${num},${num}`))
    ?? s.trim().match(new RegExp(`^${num}\\s*,\\s*${num}$`));
  if (!m) return null;
  const lat = Number(m[1]), lon = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

// Short share links (maps.app.goo.gl/…) only carry the point after their redirects; follow those on Google hosts only.
const GOOGLE = /^(maps\.app\.goo\.gl|goo\.gl|(www\.|maps\.)?google\.[a-z.]+)$/i;
async function expandMapLink(link: string) {
  let url = link;
  for (let i = 0; i < 4; i++) {
    const u = new URL(url);
    if (u.protocol !== "https:" || !GOOGLE.test(u.hostname)) break;
    const res = await fetch(u, { redirect: "manual", headers: { "User-Agent": UA }, signal: AbortSignal.timeout(8000) });
    const next = res.headers.get("location");
    if (!next) break;
    url = new URL(next, u).toString();
    if (parsePoint(url)) return url;
  }
  return url;
}

async function reverseGeocode(lat: number, lon: number) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&zoom=14&lat=${lat}&lon=${lon}`;
  const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en" }, signal: AbortSignal.timeout(10000) }).catch(() => null);
  const hit = res?.ok ? await res.json() : null;
  const a = hit?.address ?? {};
  const city: string = a.city ?? a.town ?? a.county ?? a.state_district ?? a.state ?? "";
  const area: string = a.suburb ?? a.neighbourhood ?? a.village ?? "";
  return { label: [area, city].filter(Boolean).join(", ") || `${lat.toFixed(4)}, ${lon.toFixed(4)}`, city };
}

/** Where to search: a picked point, "lat, lng", a Google Maps link, or a place name. */
export async function resolveArea(text: string) {
  let point = parsePoint(text);
  if (!point && /^https:\/\//i.test(text)) {
    point = parsePoint(await expandMapLink(text).catch(() => text));
    if (!point) throw new Error("That link has no map location in it. Open the place in Google Maps and copy the link from the address bar or Share.");
  }
  if (point) {
    const r = await reverseGeocode(point.lat, point.lon);
    return { ...point, label: r.label, city: r.city || r.label };
  }
  const g = await geocode(text);
  return { lat: g.lat, lon: g.lon, label: g.label, city: text };
}

/** Dealers around a point or place: Overpass radius search, falling back to Nominatim when Overpass is down. */
export async function searchDealers(where: string, radiusKm: number) {
  const a = await resolveArea(where);
  let elements: OsmElement[], source = "overpass";
  try {
    elements = await overpassDealers(a.lat, a.lon, radiusKm * 1000);
  } catch {
    // shortcut: the fallback searches the whole city, then keeps what falls inside the circle
    elements = (await nominatimDealers(a.city)).filter((e) => e.lat == null || distKm(a.lat, a.lon, e.lat, e.lon!) <= radiusKm);
    source = "nominatim";
  }
  const dealers = elements.map((e) => toDealer(e, a.city)).filter((d): d is FoundDealer => d !== null);
  return { place: a.label, center: { lat: a.lat, lon: a.lon }, source, dealers };
}

function distKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = Math.PI / 180, x = (lon2 - lon1) * r * Math.cos(((lat1 + lat2) / 2) * r), y = (lat2 - lat1) * r;
  return Math.hypot(x, y) * 6371;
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
