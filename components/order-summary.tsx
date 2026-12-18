import { eventKind, formatPrice, type ReunionEvent } from "@/lib/events";
import { Crest } from "./crest";

export function OrderSummary({ event }: { event: ReunionEvent }) {
  const free = eventKind(event) === "free";
  return (
    <aside className="summary" aria-label="Order summary">
      <p className="caps">Your order</p>
      <div className="summary-event">
        <Crest height={64} />
        <div>
          <p className="summary-name">{event.name}</p>
          <p className="muted">
            {event.day.short} · {event.time} · {event.venue}
          </p>
        </div>
      </div>
      <div className="summary-line">
        <span>{free ? "1 RSVP" : "1 ticket"}</span>
        <span>{free ? "Free" : formatPrice(event.priceCents)}</span>
      </div>
      {!free && (
        <>
          <div className="summary-line summary-total">
            <span>Total</span>
            <span>{formatPrice(event.priceCents)}</span>
          </div>
          <p className="summary-note">A receipt and ticket confirmation are emailed to you.</p>
        </>
      )}
    </aside>
  );
}
