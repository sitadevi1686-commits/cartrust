import RulesLab from "../../../../src/components/admin/RulesLab";
import { MODEL } from "../../../../src/data/model";
import { DEFAULT_THRESHOLDS } from "../../../../src/lib/assess";

export default function Page() {
  return (
    <>
      <header className="adm-head">
        <p className="adm-kicker">Rules lab</p>
        <h1>Trade recall against false alarms.</h1>
        <p>Move a threshold and the rule layer re-runs on every holdout listing and its tampered twin.</p>
      </header>
      <RulesLab trained={{ ...DEFAULT_THRESHOLDS, ...MODEL.thresholds }} />
    </>
  );
}
