import { NextResponse } from "next/server";
import { parseCsv } from "../../../../../src/lib/csv";
import { isEmail } from "../../../../../src/lib/dealers";
import { dbConfigured, rest } from "../../../../../src/lib/db";

const MAX = 2000;
const col = (r: Record<string, string>, ...keys: string[]) => keys.map((k) => r[k]).find((v) => v?.trim())?.trim() ?? "";

// Import dealers from your own list: CSV with name plus any of email, phone, website, city, address.
export async function POST(req: Request) {
  if (!dbConfigured()) return NextResponse.json({ error: "Supabase isn't configured" }, { status: 503 });
  const b = await req.json().catch(() => ({}));
  if (typeof b.csv !== "string" || b.csv.length > 2_000_000) return NextResponse.json({ error: "Send a CSV under 2 MB" }, { status: 400 });
  const rows = parseCsv(b.csv);
  if (rows.length > MAX) return NextResponse.json({ error: `Max ${MAX} rows per import` }, { status: 400 });
  const skipped: string[] = [];
  const dealers = rows.flatMap((r, i) => {
    const name = col(r, "name", "dealer", "organization name", "company");
    const email = col(r, "email", "e-mail").toLowerCase();
    if (!name) return skipped.push(`row ${i + 2}: no name`), [];
    if (email && !isEmail(email)) return skipped.push(`row ${i + 2}: bad email "${email}"`), [];
    const city = col(r, "city", "area", "location");
    return [{
      osm_id: `import/${name.toLowerCase()}|${city.toLowerCase()}`.slice(0, 200), // same dealer re-imported isn't duplicated
      name: name.slice(0, 160), city: city || null, address: col(r, "address") || null,
      phone: col(r, "phone", "mobile") || null, website: col(r, "website", "url") || null,
      email: email || null, email_source: email ? "manual" : null,
    }];
  });
  try {
    const { data } = dealers.length
      ? await rest("dealers?on_conflict=osm_id", { method: "POST", body: JSON.stringify(dealers), headers: { Prefer: "resolution=ignore-duplicates,return=representation" } })
      : { data: [] };
    return NextResponse.json({ rows: rows.length, added: data.length, skipped });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
