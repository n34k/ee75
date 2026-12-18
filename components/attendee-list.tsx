import { connection } from "next/server";
import { getAttendees, type Attendee } from "@/lib/attendees";
import { eventKind, type ReunionEvent } from "@/lib/events";

export async function AttendeeList({ event }: { event: ReunionEvent }) {
  // Read at request time, so a Stripe outage during a build can't be baked into the page.
  await connection();

  let attendees: Attendee[] | null = null;
  try {
    attendees = await getAttendees(event.slug);
  } catch (error) {
    console.error("Loading the attendee list failed", error);
  }

  return (
    <section className="going">
      <div className="going-head">
        <h2>Who’s going</h2>
        {!!attendees?.length && (
          <p className="caps">
            {attendees.length} {attendees.length === 1 ? "brother" : "brothers"} attending
          </p>
        )}
      </div>
      {attendees === null && <p className="muted going-note">List unavailable right now</p>}
      {attendees?.length === 0 && (
        <p className="muted going-note">
          {eventKind(event) === "free" ? "Be the first to RSVP" : "Be the first to get a ticket"}
        </p>
      )}
      {!!attendees?.length && (
        <ul>
          {attendees.map((attendee) => (
            <li key={attendee.id}>
              <span>{attendee.name}</span>
              <span className="muted">{attendee.pledgeClass}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
