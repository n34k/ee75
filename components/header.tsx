import Link from "next/link";
import { Crest } from "./crest";

export function Header() {
  return (
    <header className="site-header">
      <nav aria-label="Main">
        <Link href="/" className="brand">
          <Crest height={40} />
          <span>Epsilon Eta · 75</span>
        </Link>
        <div className="nav-links">
          <Link href="/#schedule">Schedule</Link>
          <Link href="/#schedule">Tickets</Link>
        </div>
      </nav>
    </header>
  );
}
