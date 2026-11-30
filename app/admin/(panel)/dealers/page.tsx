import DealerOutreach from "../../../../src/components/admin/DealerOutreach";

export default function Page() {
  return (
    <>
      <header className="adm-head">
        <p className="adm-kicker">Dealer outreach</p>
        <h1>Invite dealers to list on Reality Check.</h1>
        <p>Find car dealers near a city, let DeepSeek draft a personal proposal for each, review every draft, then send from your own mailbox with an unsubscribe link and a daily cap.</p>
      </header>
      <DealerOutreach />
    </>
  );
}
