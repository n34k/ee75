"use server";

import { checkBotId } from "botid/server";
import { CONTACT_EMAIL, eventKind, getEvent, ticketPrice, type ReunionEvent } from "@/lib/events";
import { APP_ID, getStripe } from "@/lib/stripe";
import { parseDetails, type Details, type FieldErrors } from "@/lib/validation";

type Failure = { ok: false; message: string; fieldErrors?: FieldErrors };
/** `already` means this email had an active RSVP, which has now been updated. */
export type RsvpResult = { ok: true; already: boolean } | Failure;
export type TicketIntentResult = { ok: true; clientSecret: string } | Failure;

const CHECK_FIELDS = "Please check the highlighted fields.";
const BLOCKED: Failure = {
  ok: false,
  message: `We couldn’t confirm this request came from a person. Refresh the page and try again, or email ${CONTACT_EMAIL}.`,
};

/** Appears on the buyer's Stripe receipt. */
function receiptDescription(event: ReunionEvent, couple: boolean): string {
  return [
    `${event.name}${couple ? " (couple)" : ""}`,
    "Epsilon Eta 75th",
    `${event.day.long}, ${event.time}`,
    event.venue,
    event.address,
  ]
    .filter(Boolean)
    .join(" · ");
}

function attendeeMetadata(kind: "ticket" | "rsvp", slug: string, details: Details) {
  return {
    app: APP_ID,
    kind,
    event_slug: slug,
    first_name: details.firstName,
    last_name: details.lastName,
    pledge_semester: details.pledgeSemester,
    pledge_year: details.pledgeYear,
    show_on_list: String(details.showOnList),
    party_size: kind === "ticket" && details.ticketType === "couple" ? "2" : "1",
  };
}

// Both actions can be called by anyone with any arguments, so each one looks up
// the event and its price in the config and ignores what the client believes.

export async function submitRsvp(slug: unknown, input: unknown): Promise<RsvpResult> {
  const event = getEvent(slug);
  if (!event || eventKind(event) !== "free") {
    return { ok: false, message: "This event isn’t open for free RSVPs." };
  }
  const parsed = parseDetails(input);
  if (!parsed.ok) return { ok: false, message: CHECK_FIELDS, fieldErrors: parsed.fieldErrors };

  const { details } = parsed;
  const record = {
    name: `${details.firstName} ${details.lastName}`,
    phone: details.phone,
    metadata: attendeeMetadata("rsvp", event.slug, details),
  };

  try {
    if ((await checkBotId()).isBot) return BLOCKED;
    const stripe = getStripe();
    // list() is immediately consistent; search() isn't.
    let existingId: string | undefined;
    let already = false;
    for await (const customer of stripe.customers.list({ email: details.email, limit: 100 })) {
      const { app, event_slug, kind } = customer.metadata;
      if (app === APP_ID && event_slug === event.slug && kind === "rsvp") {
        existingId = customer.id;
        already = customer.metadata.cancelled !== "true";
        break;
      }
    }

    if (existingId) {
      // An empty value deletes the key, so an RSVP that was cancelled becomes active again.
      await stripe.customers.update(existingId, {
        ...record,
        metadata: { ...record.metadata, cancelled: "" },
      });
    } else {
      await stripe.customers.create({ ...record, email: details.email });
    }
    return { ok: true, already };
  } catch (error) {
    console.error("RSVP failed", error);
    return { ok: false, message: "We couldn’t save your RSVP. Please try again in a moment." };
  }
}

export async function createTicketIntent(slug: unknown, input: unknown): Promise<TicketIntentResult> {
  const event = getEvent(slug);
  if (!event || eventKind(event) !== "paid") {
    return { ok: false, message: "Tickets aren’t on sale for this event." };
  }
  const parsed = parseDetails(input);
  if (!parsed.ok) return { ok: false, message: CHECK_FIELDS, fieldErrors: parsed.fieldErrors };

  const { details } = parsed;
  const couple = details.ticketType === "couple";
  const amount = ticketPrice(event, details.ticketType);
  if (!amount) return { ok: false, message: "That ticket isn’t available for this event." };

  try {
    if ((await checkBotId()).isBot) return BLOCKED;
    const intent = await getStripe().paymentIntents.create({
      amount,
      currency: "usd",
      allowed_payment_method_types: ["card"],
      receipt_email: details.email,
      description: receiptDescription(event, couple),
      metadata: {
        ...attendeeMetadata("ticket", event.slug, details),
        ticket_type: details.ticketType,
        ...(details.phone && { phone: details.phone }),
        ...(couple && details.guestName && { guest_name: details.guestName }),
      },
    });
    if (!intent.client_secret) throw new Error("PaymentIntent has no client secret");
    return { ok: true, clientSecret: intent.client_secret };
  } catch (error) {
    console.error("Creating the payment failed", error);
    return { ok: false, message: "We couldn’t start the payment. You haven’t been charged. Please try again." };
  }
}
