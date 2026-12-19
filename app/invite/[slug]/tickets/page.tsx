import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderSummary } from "@/components/order-summary";
import { PaidForm } from "@/components/paid-form";
import { RsvpForm } from "@/components/rsvp-form";
import { eventKind, events, getEvent } from "@/lib/events";

export function generateStaticParams() {
  return events.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/invite/[slug]/tickets">): Promise<Metadata> {
  const event = getEvent((await params).slug);
  if (!event) return {};
  return { title: `${eventKind(event) === "free" ? "RSVP" : "Purchase ticket"}: ${event.name}` };
}

export default async function TicketsPage({ params }: PageProps<"/invite/[slug]/tickets">) {
  const event = getEvent((await params).slug);
  if (!event) notFound();

  if (event.priceCents === null) {
    return (
      <main className="notice">
        <p className="caps">{event.name}</p>
        <h1>Not open yet</h1>
        <p>Tickets for this event aren’t available yet. Please check back soon.</p>
        <Link href={`/invite/${event.slug}`} className="button">
          Back to the event
        </Link>
      </main>
    );
  }

  const free = event.priceCents === 0;
  return (
    <main className="page page-narrow">
      <Link href={`/invite/${event.slug}`} className="back">
        ← Back to {event.name}
      </Link>
      <h1 className="page-title">{free ? "RSVP" : "Purchase your ticket"}</h1>
      <div className="ticket-layout">
        {free ? (
          <>
            <RsvpForm slug={event.slug} />
            <OrderSummary event={event} />
          </>
        ) : (
          <PaidForm event={event} />
        )}
      </div>
    </main>
  );
}
