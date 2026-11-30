import type { Metadata } from "next";
import "../../src/styles/admin.css";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false, follow: false } };

export default async function Unsubscribe({ searchParams }: { searchParams: Promise<{ t?: string; done?: string }> }) {
  const { t, done } = await searchParams;
  return (
    <div className="adm">
      <main className="adm-login">
        <section className="adm-card">
          <p className="adm-kicker">Reality Check</p>
          {done ? (
            <>
              <h1>You&apos;re unsubscribed.</h1>
              <p>We won&apos;t email this address again. Sorry for the interruption.</p>
            </>
          ) : t ? (
            <form method="post" action="/api/unsubscribe" className="adm-card" style={{ padding: 0, border: 0 }}>
              <h1>Stop these emails?</h1>
              <p>We&apos;ll never send another proposal to this address.</p>
              <input type="hidden" name="t" value={t} />
              <button className="adm-btn">Unsubscribe</button>
            </form>
          ) : (
            <h1>This link is incomplete.</h1>
          )}
        </section>
      </main>
    </div>
  );
}
