import BatchCheck from "../../../../src/components/admin/BatchCheck";
import { MODEL } from "../../../../src/data/model";

export default function Page() {
  return (
    <>
      <header className="adm-head">
        <p className="adm-kicker">Batch check</p>
        <h1>Score a whole file of listings.</h1>
        <p>Every row gets a fair-price range, a verdict and a plain-language reason for each flag. Same model and rules as the public site and <code>npm run predict</code>.</p>
      </header>
      <BatchCheck dataYear={MODEL.data_year} />
    </>
  );
}
