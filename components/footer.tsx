import { Crest } from "./crest";

export function Footer() {
  return (
    <footer className="site-footer">
      <Crest height={96} alt="Sigma Chi crest" />
      <p className="caps">In Hoc Signo Vinces</p>
      <p>
        Questions? Contact <a href="mailto:fresnoalumni@sigmachi.com">fresnoalumni@sigmachi.com</a>
      </p>
    </footer>
  );
}
