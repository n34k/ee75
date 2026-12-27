import { CONTACT_EMAIL } from "@/lib/events";
import { Crest } from "./crest";

export function Footer() {
  return (
    <footer className="site-footer">
      <Crest height={96} alt="Sigma Chi crest" />
      <p className="caps">In Hoc Signo Vinces</p>
      <p>
        Questions? Contact <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </p>
      <p>To request a ticket refund, email the same address.</p>
    </footer>
  );
}
