import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Crest } from "@/components/crest";
import { eventKind, formatPrice, getEvent } from "@/lib/events";
import { APP_ID, getStripe } from "@/lib/stripe";

export const metadata: Metadata = { title: "Confirmation", robots: { index: false } };

type Outcome = "rsvp" | "already" | "paid" | "processing" | "failed" | "unknown";

async function getPaymentOutcome(paymentIntentId: unknown, slug: string): Promise<Outcome> {
  if (typeof paymentIntentId !== "string" || !/^pi_\w+$/.test(paymentIntentId)) return "failed";
  try {
    const { status, metadata } = await getStripe().paymentIntents.retrieve(paymentIntentId);
    if (metadata.app !== APP_ID || metadata.event_slug !== slug) return "failed";
    if (status === "succeeded") return "paid";
    return status === "processing" ? "processing" : "failed";
  } catch (error) {
    console.error("Checking the payment failed", error);
    return "unknown";
  }
}

const LIST_NOTE = "Your name will appear on the event page within a minute or so.";

const COPY: Record<Outcome, { heading: string; body: string }> = {
  rsvp: { heading: "You’re on the list", body: LIST_NOTE },
  already: {
    heading: "You’re already on the list",
    body: "You had already RSVP’d for this event, so there’s nothing more to do. We’ve saved any changes to your details.",
  },
  paid: { heading: "You’re going", body: `${LIST_NOTE} Stripe will email your receipt.` },
  processing: {
    heading: "Payment processing",
    body: "Your payment is still going through. Once it does, your name will appear on the event page.",
  },
  failed: { heading: "Payment not completed", body: "Your ticket hasn’t been purchased. Please try again." },
  unknown: {
    heading: "We couldn’t check your payment",
    body: "It may have gone through. Refresh this page in a moment before trying again, so you don’t pay twice.",
  },
};

export default async function SuccessPage({ params, searchParams }: PageProps<"/invite/[slug]/tickets/success">) {
  const event = getEvent((await params).slug);
  if (!event) notFound();

  const { payment_intent, already } = await searchParams;
  const outcome =
    eventKind(event) === "free" && !payment_intent
      ? already
        ? "already"
        : "rsvp"
      : await getPaymentOutcome(payment_intent, event.slug);
  const isRsvp = outcome === "rsvp" || outcome === "already";
  const { heading, body } = COPY[outcome];

  return (
    <main className="notice">
      <Crest height={96} />
      <p className="caps">{event.name}</p>
      <h1>{heading}</h1>
      <p className="muted">
        {event.day.short} · {event.time} · {event.venue}
      </p>
      <p>{body}</p>
      {isRsvp && event.doorPriceCents && (
        <p>
          <strong>Please bring {formatPrice(event.doorPriceCents)} cash</strong> for your buy-in at the door.
        </p>
      )}
      {isRsvp && event.noHost && (
        <p>This is a no-host event, so you’ll pay for your own orders at the venue.</p>
      )}
      {outcome === "failed" ? (
        <Link href={`/invite/${event.slug}/tickets`} className="button">
          Back to the form
        </Link>
      ) : (
        <Link href={`/invite/${event.slug}`} className="button">
          Back to the event
        </Link>
      )}
    </main>
  );
}
