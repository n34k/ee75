import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AttendeeList } from "@/components/attendee-list";
import { Flyer } from "@/components/flyer";
import { eventKind, formatPrice, getEvent } from "@/lib/events";

export async function generateMetadata({ params }: PageProps<"/invite/[slug]">): Promise<Metadata> {
  const event = getEvent((await params).slug);
  if (!event) return {};
  return {
    title: event.name,
    description: `You are invited to the ${event.name} ${event.flyerSubtitle}. ${event.day.long}, ${event.time}.`,
  };
}

export default async function EventPage({ params }: PageProps<"/invite/[slug]">) {
  const event = getEvent((await params).slug);
  if (!event) notFound();

  const kind = eventKind(event);
  const buttonLabel = kind === "free" ? "RSVP" : "Purchase ticket";

  return (
    <main className="page">
      <Link href="/#schedule" className="back">
        ← Back to the schedule
      </Link>

      <div className="event-top">
        <Flyer event={event} />
        <div className="event-info">
          <div>
            <p className="caps event-day">{event.day.heading}</p>
            <h1>{event.name}</h1>
            <p className="event-subtitle">{event.flyerSubtitle}</p>
          </div>

          <dl className="event-details">
            <dt className="caps">When</dt>
            <dd>{event.time}</dd>
            <dt className="caps">Where</dt>
            <dd>
              {event.venue}
              <br />
              <span className="muted">{event.address ?? "[VENUE ADDRESS]"}</span>
            </dd>
            <dt className="caps">Ticket</dt>
            <dd>{kind === "free" ? "Free · RSVP requested" : `${formatPrice(event.priceCents)} per person`}</dd>
          </dl>

          <p className="event-description">{event.description ?? "[A few lines about the event.]"}</p>

          {kind === "undecided" ? (
            <button type="button" className="button" disabled>
              {buttonLabel}
            </button>
          ) : (
            <Link href={`/invite/${event.slug}/tickets`} className="button">
              {buttonLabel}
            </Link>
          )}
        </div>
      </div>

      <AttendeeList event={event} />
    </main>
  );
}
