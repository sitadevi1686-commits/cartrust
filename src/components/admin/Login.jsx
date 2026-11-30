"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Login() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: new FormData(e.currentTarget).get("password") }) });
    setBusy(false);
    if (res.ok) router.replace("/admin");
    else setError((await res.json().catch(() => ({}))).error ?? "Sign-in failed");
  };
  return (
    <main className="adm-login">
      <form onSubmit={submit} className="adm-card">
        <p className="adm-kicker">Reality Check</p>
        <h1>Admin sign-in</h1>
        <label>
          <span>Password</span>
          <input name="password" type="password" autoComplete="current-password" required autoFocus />
        </label>
        {error && <p className="adm-notice adm-notice--red" role="alert">{error}</p>}
        <button className="adm-btn" disabled={busy}>{busy ? "Checking…" : "Sign in"}</button>
      </form>
    </main>
  );
}
