import Nav from "../../../src/components/admin/Nav";
import { METRICS } from "../../../src/data/model";

export default function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="adm-shell">
      <Nav />
      <main className="adm-main">
        {METRICS.source === "synthetic" && (
          <p className="adm-notice adm-notice--red">Model trained on synthetic stand-in data. Put the CarDekho CSV in data/raw/ and run <code>npm run train</code> before the demo.</p>
        )}
        {children}
      </main>
    </div>
  );
}
