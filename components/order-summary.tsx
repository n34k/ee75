import { CONTACT_EMAIL, eventKind, formatPrice, ticketPrice, type ReunionEvent, type TicketType } from "@/lib/events";
import { Crest } from "./crest";

export function OrderSummary({ event, ticketType = "single" }: { event: ReunionEvent; ticketType?: TicketType }) {
  const free = eventKind(event) === "free";
  const payThere = event.doorPriceCents
    ? [`${formatPrice(event.doorPriceCents)} buy-in`, "Cash at the door"]
    : event.noHost && ["No-host event", "Pay at the venue"];
  const price = formatPrice(ticketPrice(event, ticketType));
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
        <span>{free ? "1 RSVP" : ticketType === "couple" ? "1 couple ticket" : "1 ticket"}</span>
        <span>{!free ? price : payThere ? "No charge" : "Free"}</span>
      </div>
      {payThere && (
        <>
          <div className="summary-line">
            <span>{payThere[0]}</span>
            <span>{payThere[1]}</span>
          </div>
          <div className="summary-line summary-total">
            <span>Due today</span>
            <span>$0</span>
          </div>
        </>
      )}
      {!free && (
        <>
          <div className="summary-line summary-total">
            <span>Total</span>
            <span>{price}</span>
          </div>
          <p className="summary-note">Stripe will email your receipt, which includes the event details.</p>
          <p className="summary-note">
            Refunds: email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> to request one.
          </p>
        </>
      )}
    </aside>
  );
}
