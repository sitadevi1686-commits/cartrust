"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Kpi, Notice } from "./ui";
import AreaMap from "./AreaMap";

const TABS = [
  ["all", "All"], ["found", "Found"], ["drafted", "Drafted"], ["approved", "Approved"],
  ["sent", "Sent"], ["replied", "Replied"], ["other", "Skipped / failed / opted out"],
];
const MAIN = new Set(["found", "drafted", "approved", "sent", "replied"]);
const json = (res) => res.json().catch(() => ({ error: "Server error" }));

async function call(url, method = "POST", body) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
  const data = await json(res);
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data;
}

export default function DealerOutreach() {
  const [state, setState] = useState(null); // { config, dealers, sent24h }
  const [tab, setTab] = useState("all");
  const [open, setOpen] = useState(null); // dealer id being reviewed
  const [msg, setMsg] = useState(null); // { tone, text }
  const [busy, setBusy] = useState("");
  const [preview, setPreview] = useState(null);
  const [where, setWhere] = useState(""); // place name, "lat, lng" or a Google Maps link
  const [point, setPoint] = useState(null); // centre shown on the map
  const [radius, setRadius] = useState(5);
  const stop = useRef(false);

  const load = useCallback(async () => {
    const data = await json(await fetch("/api/admin/dealers"));
    setState(data);
    if (data.error) setMsg({ tone: "red", text: data.error });
  }, []);
  useEffect(() => { load(); }, [load]);

  const dealers = state?.dealers ?? [];
  const counts = useMemo(() => {
    const c = { all: dealers.length, other: 0 };
    for (const d of dealers) MAIN.has(d.status) ? (c[d.status] = (c[d.status] ?? 0) + 1) : c.other++;
    return c;
  }, [dealers]);
  const rows = dealers.filter((d) => tab === "all" || (tab === "other" ? !MAIN.has(d.status) : d.status === tab));
  const merge = (row) => row?.id && setState((s) => ({ ...s, dealers: s.dealers.map((d) => (d.id === row.id ? row : d)) }));

  const find = async (e) => {
    e.preventDefault();
    setBusy("Searching OpenStreetMap…");
    setMsg(null);
    try {
      const r = await call("/api/admin/dealers", "POST", { place: where, radiusKm: radius });
      setPoint(r.center);
      setMsg({ tone: "green", text: `${r.found} dealers around ${r.place.split(",").slice(0, 2).join(",")} (${r.added} new). Listed contact details: ${r.withEmail} email, ${r.withWebsite} website, ${r.withPhone} phone.${r.source === "nominatim" ? " The radius search was busy, so this used the 40-result fallback search." : ""}` });
      await load();
    } catch (err) { setMsg({ tone: "red", text: err.message }); }
    setBusy("");
  };

  const importCsv = async (file) => {
    if (!file) return;
    setBusy("Importing…");
    try {
      const r = await call("/api/admin/dealers/import", "POST", { csv: await file.text() });
      setMsg({ tone: r.skipped.length ? "amber" : "green", text: `Imported ${r.added} new of ${r.rows} rows.${r.skipped.length ? ` Skipped: ${r.skipped.slice(0, 5).join("; ")}${r.skipped.length > 5 ? "…" : ""}` : ""}` });
      await load();
    } catch (err) { setMsg({ tone: "red", text: err.message }); }
    setBusy("");
  };

  // Runs one request per dealer so each stays well inside the server time limit; can be stopped.
  const bulk = async (label, list, fn) => {
    stop.current = false;
    let ok = 0, fail = 0, lastError = "";
    for (const [i, d] of list.entries()) {
      if (stop.current) break;
      setBusy(`${label} ${i + 1}/${list.length}…`);
      try { merge(await fn(d)); ok++; } catch (err) { fail++; lastError = err.message; }
    }
    setBusy("");
    setMsg({ tone: fail ? "amber" : "green", text: `${label}: ${ok} done${fail ? `, ${fail} failed (${lastError})` : ""}.` });
    await load();
  };
  const lookup = (d) => call(`/api/admin/dealers/${d.id}/email`).then((r) => r.dealer ?? d);
  const draft = (d) => call(`/api/admin/dealers/${d.id}/draft`);
  const patch = (d, body) => call(`/api/admin/dealers/${d.id}`, "PATCH", body);

  const send = async () => {
    setBusy("Sending…");
    setPreview(null);
    try {
      const r = await call("/api/admin/dealers/send");
      if (r.dryRun) {
        setPreview(r.preview);
        setMsg({ tone: "info", text: `Dry run: ${r.preview.length} email(s) would go out now. Nothing was sent. Set OUTREACH_SEND_LIVE=true to send for real.` });
      } else {
        const failed = r.results.filter((x) => !x.ok);
        setMsg({ tone: failed.length ? "amber" : "green", text: `Sent ${r.results.length - failed.length}${failed.length ? `, ${failed.length} failed (${failed[0].error})` : ""}.${r.more ? " More are approved: send again." : ""}` });
      }
      await load();
    } catch (err) { setMsg({ tone: "red", text: err.message }); }
    setBusy("");
  };

  if (!state) return <p className="adm-muted">Loading…</p>;
  const c = state.config;
  const needLookup = dealers.filter((d) => d.website && !d.email && !["sent", "unsubscribed"].includes(d.status));
  const needDraft = dealers.filter((d) => d.email && d.status === "found");
  const approved = counts.approved ?? 0;

  return (
    <>
      <div className="adm-setup" aria-label="Setup">
        <Check ok={c.db} label="Supabase" />
        <Check ok={c.deepseek} label="DeepSeek key" />
        <Check ok={c.smtp} label="SMTP mailbox" />
        <span className={`adm-chip ${c.live ? "adm-chip--live" : ""}`}>{c.live ? "Sending LIVE" : "Dry run (nothing sends)"}</span>
        <span className="adm-muted">{state.sent24h} / {c.cap} sent in the last 24 h</span>
      </div>
      {!c.db && <Notice tone="amber">Dealer outreach needs Supabase: run <code>supabase/migrations/0002_dealer_outreach.sql</code> and set the keys in <code>.env.local</code>.</Notice>}

      <section className="adm-card adm-find">
        <form onSubmit={find} className="adm-toolbar adm-filters">
          <input name="place" required value={where} onChange={(e) => setWhere(e.target.value)} placeholder="Click the map, or type an area or paste a Google Maps link" aria-label="Area, coordinates or Google Maps link" />
          <select name="radius" value={radius} onChange={(e) => setRadius(Number(e.target.value))} aria-label="Radius">
            {[1, 2, 5, 10, 25, 50].map((r) => <option key={r} value={r}>{r} km</option>)}
          </select>
          <button className="adm-btn" disabled={!c.db || !!busy}>Find dealers</button>
          <label className="adm-btn adm-btn--ghost">
            Import CSV
            <input type="file" accept=".csv,text/csv" hidden disabled={!c.db || !!busy} onChange={(e) => { importCsv(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </form>
        <AreaMap point={point} radiusKm={radius} dealers={dealers} onPick={(lat, lon) => { setPoint({ lat, lon }); setWhere(`${lat.toFixed(5)}, ${lon.toFixed(5)}`); }} />
        <p className="adm-muted">Click the map to pick the centre of the area (or paste a Google Maps link: open the place, then copy the address-bar or Share link). Green dots have an email. Dealers come from OpenStreetMap (© OpenStreetMap contributors, ODbL). Few list an email, so look them up on their websites, add ones you know, or import your own list (columns: name, email, phone, website, city).</p>
      </section>

      {(busy || msg) && (
        <div className="adm-toolbar">
          {busy ? <Notice>{busy}</Notice> : <Notice tone={msg.tone}>{msg.text}</Notice>}
          {busy && <button type="button" className="adm-btn adm-btn--ghost" onClick={() => (stop.current = true)}>Stop</button>}
        </div>
      )}

      <div className="adm-kpis">
        <Kpi label="Dealers" value={counts.all} />
        <Kpi label="With email" value={dealers.filter((d) => d.email).length} />
        <Kpi label="Approved" value={approved} tone="amber" note="ready to send" />
        <Kpi label="Sent" value={counts.sent ?? 0} tone="green" />
        <Kpi label="Replied" value={counts.replied ?? 0} tone="green" />
      </div>

      <div className="adm-toolbar">
        <div className="adm-tabs" role="tablist">
          {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{label} {counts[k] ?? 0}</button>)}
        </div>
        <div className="adm-toolbar">
          <button type="button" className="adm-btn adm-btn--ghost" disabled={!!busy || !needLookup.length} onClick={() => bulk("Email lookup", needLookup, lookup)}>Find emails ({needLookup.length})</button>
          <button type="button" className="adm-btn adm-btn--ghost" disabled={!!busy || !c.deepseek || !needDraft.length} onClick={() => bulk("Drafting", needDraft, draft)}>Draft proposals ({needDraft.length})</button>
          <button type="button" className="adm-btn" disabled={!!busy || !c.smtp || !approved} onClick={send}>{c.live ? "Send" : "Preview send"} approved ({approved})</button>
        </div>
      </div>

      {preview && (
        <section className="adm-card">
          <h3>Dry-run preview ({preview.length})</h3>
          {preview.map((p) => (
            <details key={p.id} className="adm-row">
              <summary><strong>{p.name}</strong><span>{p.to}</span><span>{p.subject}</span></summary>
              <pre className="adm-mail">{p.text}</pre>
            </details>
          ))}
        </section>
      )}

      <div className="adm-table-wrap" data-lenis-prevent>
        <table className="adm-table adm-dealers">
          <thead><tr><th>Dealer</th><th>Phone</th><th>Website</th><th>Email</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {rows.map((d) => [
              <tr key={d.id}>
                <td><strong>{d.name}</strong><br /><span className="adm-muted">{d.address || d.city}</span></td>
                <td>{d.phone ? <a href={`tel:${d.phone.replace(/[^\d+]/g, "")}`}>{d.phone}</a> : "–"}</td>
                <td>{d.website ? <a href={/^https?:/i.test(d.website) ? d.website : `https://${d.website}`} target="_blank" rel="noopener noreferrer">{d.website.replace(/^https?:\/\/(www\.)?/i, "").slice(0, 28)}</a> : "–"}</td>
                <td><EmailCell d={d} onSave={async (email) => merge(await patch(d, { email }))} /></td>
                <td><span className={`adm-pill adm-pill--${d.status}`}>{d.status}</span>{d.error && <span className="adm-error" title={d.error}> !</span>}</td>
                <td className="adm-actions">
                  {d.website && !d.email && d.status !== "sent" && <button type="button" className="adm-chip" disabled={!!busy} onClick={() => bulk("Email lookup", [d], lookup)}>Find email</button>}
                  {d.email && ["found", "drafted", "failed"].includes(d.status) && c.deepseek && <button type="button" className="adm-chip" disabled={!!busy} onClick={() => bulk("Drafting", [d], draft)}>{d.draft_body ? "Redraft" : "Draft"}</button>}
                  {d.draft_body && <button type="button" className="adm-chip" aria-expanded={open === d.id} onClick={() => setOpen(open === d.id ? null : d.id)}>Review</button>}
                  {d.status === "sent" && <button type="button" className="adm-chip" onClick={async () => merge(await patch(d, { status: "replied" }).catch((e) => setMsg({ tone: "red", text: e.message })))}>Replied</button>}
                </td>
              </tr>,
              open === d.id && (
                <tr key={`${d.id}-review`} className="adm-review-row">
                  <td colSpan={6}><Review d={d} onSave={async (body) => { try { merge(await patch(d, body)); if (body.status) setOpen(null); } catch (e) { setMsg({ tone: "red", text: e.message }); } }} /></td>
                </tr>
              ),
            ])}
          </tbody>
        </table>
        {!rows.length && <p className="adm-muted" style={{ padding: "1rem" }}>No dealers here yet. Search a city above.</p>}
      </div>
    </>
  );
}

function Check({ ok, label }) {
  return <span className={`adm-chip ${ok ? "adm-chip--ok" : "adm-chip--missing"}`}>{ok ? "✓" : "✗"} {label}</span>;
}

function EmailCell({ d, onSave }) {
  const [edit, setEdit] = useState(false);
  if (["sent", "unsubscribed"].includes(d.status) || (!edit && d.email))
    return <span>{d.email}{d.email_source && <small className="adm-muted"> · {d.email_source}</small>}{!["sent", "unsubscribed"].includes(d.status) && <button type="button" className="adm-link" onClick={() => setEdit(true)}>edit</button>}</span>;
  if (!edit) return <button type="button" className="adm-link" onClick={() => setEdit(true)}>Add email</button>;
  return (
    <form className="adm-inline" onSubmit={async (e) => { e.preventDefault(); await onSave(new FormData(e.currentTarget).get("email")); setEdit(false); }}>
      <input name="email" type="email" defaultValue={d.email ?? ""} aria-label={`Email for ${d.name}`} autoFocus />
      <button className="adm-chip">Save</button>
    </form>
  );
}

function Review({ d, onSave }) {
  const [subject, setSubject] = useState(d.draft_subject ?? "");
  const [body, setBody] = useState(d.draft_body ?? "");
  const dirty = subject !== d.draft_subject || body !== d.draft_body;
  return (
    <div className="adm-reviewbox">
      <label className="adm-field"><span>To</span><input value={d.email ?? ""} readOnly /></label>
      <label className="adm-field"><span>Subject</span><input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={150} /></label>
      <label className="adm-field"><span>Message (an unsubscribe footer is added when sending)</span><textarea value={body} onChange={(e) => setBody(e.target.value)} rows={10} /></label>
      <div className="adm-review">
        <button type="button" className="adm-btn" onClick={() => onSave({ draft_subject: subject, draft_body: body, status: "approved" })}>{dirty ? "Save and approve" : "Approve"}</button>
        {dirty && <button type="button" className="adm-btn adm-btn--ghost" onClick={() => onSave({ draft_subject: subject, draft_body: body })}>Save draft</button>}
        <button type="button" className="adm-btn adm-btn--ghost" onClick={() => onSave({ status: "skipped" })}>Skip dealer</button>
        {d.status === "approved" && <button type="button" className="adm-btn adm-btn--ghost" onClick={() => onSave({ status: "drafted" })}>Unapprove</button>}
      </div>
    </div>
  );
}
