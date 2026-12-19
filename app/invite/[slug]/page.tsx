import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AttendeeList } from "@/components/attendee-list";
import { Flyer } from "@/components/flyer";
import { eventKind, formatPrice, getEvent, type ReunionEvent } from "@/lib/events";

function ticketText(event: ReunionEvent): string {
  if (event.doorPriceCents) return `${formatPrice(event.doorPriceCents)} buy-in, cash at the door · RSVP requested`;
  if (event.noHost) return "No-host, pay at the venue · RSVP requested";
  if (event.priceCents === 0) return "Free · RSVP requested";
  const single = `${formatPrice(event.priceCents)} per person`;
  return event.couplePriceCents ? `${single} · ${formatPrice(event.couplePriceCents)} per couple` : single;
}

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
            <dd>{ticketText(event)}</dd>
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
          {event.doorPriceCents && (
            <p className="button-note">
              RSVP here, then bring {formatPrice(event.doorPriceCents)} cash to the door. Nothing is charged online.
            </p>
          )}
          {event.noHost && (
            <p className="button-note">
              RSVP here, then pay for your own orders at the venue. Nothing is charged online.
            </p>
          )}
        </div>
      </div>

      <AttendeeList event={event} />
    </main>
  );
}
