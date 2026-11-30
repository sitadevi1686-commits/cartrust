"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const OPTIONS = [["confirmed_fake", "Confirmed fake"], ["false_alarm", "False alarm"], ["unsure", "Unsure"]];

export default function ReviewButtons({ id, review }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = async (value) => {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/admin/listings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ review: value }) });
    setBusy(false);
    if (res.ok) router.refresh();
    else setError((await res.json().catch(() => ({}))).error ?? "Save failed");
  };
  return (
    <div className="adm-review" role="group" aria-label="Review decision">
      {OPTIONS.map(([v, label]) => (
        <button key={v} type="button" className={`adm-chip adm-chip--${v}`} aria-pressed={review === v} disabled={busy} onClick={() => set(review === v ? null : v)}>{label}</button>
      ))}
      {error && <span className="adm-error" role="alert">{error}</span>}
    </div>
  );
}
