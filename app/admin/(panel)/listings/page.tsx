import Link from "next/link";
import ReviewButtons from "../../../../src/components/admin/ReviewButtons";
import { Notice, RangeBar, Verdict } from "../../../../src/components/admin/ui";
import { fmtINR, fmtKm } from "../../../../src/lib/assess";
import { dbConfigured, rest } from "../../../../src/lib/db";

export const dynamic = "force-dynamic";
const PAGE = 50;
const VERDICTS = ["red", "amber", "green", "out_of_market", "error"];

type Search = { q?: string; verdict?: string; batch?: string; page?: string };

export default async function Listings({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const head = (
    <header className="adm-head">
      <p className="adm-kicker">Listings</p>
      <h1>Every scored listing.</h1>
    </header>
  );
  if (!dbConfigured()) return <>{head}<Notice>Supabase isn't configured. Listings appear here once batches are saved.</Notice></>;

  const page = Math.max(1, Number(sp.page) || 1);
  const q = (sp.q ?? "").replace(/[^\w\s.-]/g, "").trim().slice(0, 60); // keeps PostgREST filter syntax out of the search
  const filters = [
    VERDICTS.includes(sp.verdict ?? "") && `verdict=eq.${sp.verdict}`,
    /^[0-9a-f-]{36}$/.test(sp.batch ?? "") && `batch_id=eq.${sp.batch}`,
    q && `name=ilike.${encodeURIComponent(`*${q}*`)}`,
  ].filter(Boolean);
  let rows: any[] = [], total = 0, error = "";
  try {
    const res = await rest(`listings?select=*&order=id.desc&limit=${PAGE}&offset=${(page - 1) * PAGE}${filters.map((f) => `&${f}`).join("")}`, { headers: { Prefer: "count=exact" } });
    rows = res.data;
    total = Number(res.range?.split("/")[1] ?? 0);
  } catch (e) {
    error = (e as Error).message;
  }
  const link = (p: number) => `?${new URLSearchParams({ ...(sp as Record<string, string>), page: String(p) })}`;

  return (
    <>
      {head}
      <form className="adm-toolbar adm-filters" role="search">
        <input name="q" defaultValue={q} placeholder="Search car name" aria-label="Search car name" />
        <select name="verdict" defaultValue={sp.verdict ?? ""} aria-label="Verdict">
          <option value="">All verdicts</option>
          {VERDICTS.map((v) => <option key={v} value={v}>{v.replace(/_/g, " ")}</option>)}
        </select>
        {sp.batch && <input type="hidden" name="batch" value={sp.batch} />}
        <button className="adm-btn">Filter</button>
        {sp.batch && <Link href="/admin/listings" className="adm-muted">Clear batch filter</Link>}
        <span className="adm-muted">{total} listings</span>
      </form>
      {error && <Notice tone="red">Supabase error: {error}</Notice>}
      <div className="adm-rows">
        {rows.map((l) => (
          <details key={l.id} className="adm-row">
            <summary>
              <Verdict v={l.verdict} />
              <strong>{l.name}</strong>
              <span>{l.year}</span>
              <span>{l.km_driven != null ? fmtKm(l.km_driven) : "–"}</span>
              <span>{l.selling_price != null ? fmtINR(l.selling_price) : "–"}</span>
              <span className={l.gap_pct < 0 ? "is-neg" : ""}>{l.gap_pct != null ? `${l.gap_pct > 0 ? "+" : ""}${l.gap_pct}%` : "–"}</span>
              <span className="adm-muted">{l.review ? l.review.replace(/_/g, " ") : l.flags.join(", ")}</span>
            </summary>
            <div className="adm-row__body">
              <RangeBar low={l.fair_low} fair={l.fair_price} high={l.fair_high} ask={l.selling_price} />
              <ul className="adm-reasons">
                {(l.reasons ?? "No flags: price, mileage and ownership line up.").split(" | ").map((r: string) => <li key={r}>{r}</li>)}
              </ul>
              <p className="adm-muted">{[l.fuel, l.transmission, l.owner].filter(Boolean).join(" · ")}</p>
              {(l.verdict === "red" || l.verdict === "amber") && <ReviewButtons id={l.id} review={l.review} />}
            </div>
          </details>
        ))}
        {!rows.length && !error && <p className="adm-muted">No listings match.</p>}
      </div>
      {total > PAGE && (
        <nav className="adm-pager" aria-label="Pages">
          {page > 1 && <Link href={link(page - 1)}>← Newer</Link>}
          <span>Page {page} of {Math.ceil(total / PAGE)}</span>
          {page * PAGE < total && <Link href={link(page + 1)}>Older →</Link>}
        </nav>
      )}
    </>
  );
}
