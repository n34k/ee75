import Link from "next/link";

export default function NotFound() {
  return (
    <main className="notice">
      <h1>Page not found</h1>
      <p>We couldn’t find that page.</p>
      <Link href="/#schedule" className="button">
        See the schedule
      </Link>
    </main>
  );
}
