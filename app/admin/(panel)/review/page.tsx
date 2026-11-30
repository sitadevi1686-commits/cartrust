import ReviewButtons from "../../../../src/components/admin/ReviewButtons";
import { Kpi, Notice, pct, RangeBar, Verdict } from "../../../../src/components/admin/ui";
import { count, dbConfigured, rest } from "../../../../src/lib/db";

export const dynamic = "force-dynamic";

export default async function Review() {
  const head = (
    <header className="adm-head">
      <p className="adm-kicker">Review queue</p>
      <h1>Confirm or clear each flag.</h1>
      <p>Decisions feed the precision figure and show which rules misfire.</p>
    </header>
  );
  if (!dbConfigured()) return <>{head}<Notice>Supabase isn't configured, so there's nothing to review yet.</Notice></>;
  try {
    const [queue, open, fakes, alarms, unsure] = await Promise.all([
      rest("listings?select=*&verdict=in.(red,amber)&review=is.null&order=verdict.desc,id.desc&limit=25"),
      count("listings", "verdict=in.(red,amber)&review=is.null"),
      count("listings", "review=eq.confirmed_fake"),
      count("listings", "review=eq.false_alarm"),
      count("listings", "review=eq.unsure"),
    ]);
    return (
      <>
        {head}
        <div className="adm-kpis">
          <Kpi label="Waiting" value={open} />
          <Kpi label="Confirmed fake" value={fakes} tone="red" />
          <Kpi label="False alarm" value={alarms} tone="green" />
          <Kpi label="Unsure" value={unsure} />
          <Kpi label="Precision" value={fakes + alarms ? pct(fakes / (fakes + alarms)) : "–"} note="fakes / decided flags" />
        </div>
        <div className="adm-queue">
          {queue.data.map((l: any) => (
            <article key={l.id} className="adm-card adm-queue__item">
              <header><Verdict v={l.verdict} /><h3>{l.name} · {l.year}</h3></header>
              <RangeBar low={l.fair_low} fair={l.fair_price} high={l.fair_high} ask={l.selling_price} />
              <ul className="adm-reasons">{(l.reasons ?? "").split(" | ").map((r: string) => <li key={r}>{r}</li>)}</ul>
              <ReviewButtons id={l.id} review={l.review} />
            </article>
          ))}
          {!queue.data.length && <p className="adm-muted">Queue is empty.</p>}
        </div>
      </>
    );
  } catch (e) {
    return <>{head}<Notice tone="red">Supabase error: {(e as Error).message}</Notice></>;
  }
}
