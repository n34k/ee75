"use client";

import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe, type Appearance } from "@stripe/stripe-js";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { createTicketIntent } from "@/app/invite/[slug]/tickets/actions";
import { formatPrice, ticketPrice, type ReunionEvent, type TicketType } from "@/lib/events";
import { saveDetails } from "@/lib/saved-details";
import { parseDetails, type FieldErrors } from "@/lib/validation";
import { DetailsFields, Field, focusFirstError, FormFooter, readDetails } from "./details-fields";
import { OrderSummary } from "./order-summary";

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = publishableKey ? loadStripe(publishableKey) : null;

const FONTS = [{ cssSrc: "https://fonts.googleapis.com/css2?family=Cinzel:wght@500&family=Inter:wght@400;500&display=swap" }];

const APPEARANCE: Appearance = {
  theme: "night",
  labels: "above",
  variables: {
    colorPrimary: "#D9B86C",
    colorBackground: "#0E1B33",
    colorText: "#F3EEE3",
    colorTextSecondary: "#B9B3A6",
    colorTextPlaceholder: "#8F8A80",
    colorDanger: "#FFB4A6",
    fontFamily: "Inter, system-ui, sans-serif",
    fontSizeBase: "16px",
    borderRadius: "2px",
    gridColumnSpacing: "20px",
    gridRowSpacing: "20px",
  },
  rules: {
    ".Label": {
      fontFamily: "Cinzel, serif",
      fontSize: "13px",
      fontWeight: "500",
      letterSpacing: "0.14em",
      textTransform: "uppercase",
      color: "#D9B86C",
      marginBottom: "8px",
    },
    ".Input": { padding: "14px", border: "1px solid rgba(217,184,108,0.45)", boxShadow: "none" },
    ".Input:focus": { outline: "2px solid #D9B86C", outlineOffset: "1px", boxShadow: "none" },
    ".Input--invalid": { borderColor: "#FFB4A6", boxShadow: "none" },
  },
};

type FormProps = {
  event: ReunionEvent;
  ticketType: TicketType;
  onTicketTypeChange: (type: TicketType) => void;
};

/** The payment form and its order summary, which both follow the chosen ticket. */
export function PaidForm({ event }: { event: ReunionEvent }) {
  const [ticketType, setTicketType] = useState<TicketType>("single");
  return (
    <>
      <PaymentForm event={event} ticketType={ticketType} onTicketTypeChange={setTicketType} />
      <OrderSummary event={event} ticketType={ticketType} />
    </>
  );
}

function PaymentForm(props: FormProps) {
  const amount = ticketPrice(props.event, props.ticketType);
  if (!amount) return null;
  if (!stripePromise) {
    return (
      <div className="ticket-form">
        <p className="error" role="alert">
          Card payments aren’t available right now. Please try again later.
        </p>
      </div>
    );
  }
  return (
    <Elements
      stripe={stripePromise}
      options={{
        mode: "payment",
        // Display only. The server sets the amount that is charged.
        amount,
        currency: "usd",
        allowedPaymentMethodTypes: ["card"],
        appearance: APPEARANCE,
        fonts: FONTS,
      }}
    >
      <CheckoutForm {...props} />
    </Elements>
  );
}

function CheckoutForm({ event, ticketType, onTicketTypeChange }: FormProps) {
  const { slug, couplePriceCents } = event;
  const router = useRouter();
  const stripe = useStripe();
  const elements = useElements();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [cardUnavailable, setCardUnavailable] = useState(false);
  // The payment from an earlier attempt, kept so that a retry can't charge twice.
  const attempt = useRef<{ details: string; clientSecret: string } | null>(null);

  async function handleSubmit(submit: React.FormEvent<HTMLFormElement>) {
    submit.preventDefault();
    if (!stripe || !elements) return;
    const form = submit.currentTarget;
    const parsed = parseDetails(readDetails(form));
    setErrors(parsed.ok ? {} : parsed.fieldErrors);
    setMessage("");
    if (!parsed.ok) return focusFirstError(form);

    setPending(true);
    try {
      const { details } = parsed;
      const successPath = `/invite/${slug}/tickets/success`;

      const { error: cardError } = await elements.submit();
      if (cardError) return setMessage(cardError.message ?? "Please check your card details.");

      if (attempt.current) {
        // An earlier attempt may have gone through even if its response was lost.
        const { paymentIntent, error } = await stripe.retrievePaymentIntent(attempt.current.clientSecret);
        if (error) return setMessage("We couldn’t check your last payment attempt. Please try again.");
        if (paymentIntent.status === "succeeded" || paymentIntent.status === "processing") {
          return router.push(`${successPath}?payment_intent=${paymentIntent.id}`);
        }
      }

      const detailsKey = JSON.stringify(details);
      if (attempt.current?.details !== detailsKey) {
        const result = await createTicketIntent(slug, details);
        if (!result.ok) {
          setErrors(result.fieldErrors ?? {});
          return setMessage(result.message);
        }
        attempt.current = { details: detailsKey, clientSecret: result.clientSecret };
      }

      // Saved before paying, because a successful payment leaves this page.
      saveDetails(details);

      // On success, Stripe sends the browser to return_url.
      const { error } = await stripe.confirmPayment({
        elements,
        clientSecret: attempt.current.clientSecret,
        confirmParams: {
          return_url: window.location.origin + successPath,
          payment_method_data: {
            billing_details: { name: `${details.firstName} ${details.lastName}`, email: details.email },
          },
        },
      });
      if (error) setMessage(error.message ?? "The payment didn’t go through. Please try again.");
    } catch {
      setMessage("Something went wrong. Please check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="ticket-form" onSubmit={handleSubmit} noValidate>
      {couplePriceCents && (
        <fieldset disabled={pending}>
          <legend>Ticket</legend>
          <div className="field-row">
            {(["single", "couple"] as const).map((type) => (
              <label key={type} className="choice">
                <input
                  type="radio"
                  name="ticketType"
                  value={type}
                  checked={ticketType === type}
                  onChange={() => onTicketTypeChange(type)}
                />
                <span>{type === "couple" ? "Couple" : "Single"}</span>
                <span>{formatPrice(ticketPrice(event, type))}</span>
              </label>
            ))}
          </div>
          {ticketType === "couple" && (
            <Field
              name="guestName"
              label={<>Guest name <span>(optional)</span></>}
              errors={errors}
              type="text"
              autoComplete="off"
              maxLength={200}
            />
          )}
        </fieldset>
      )}
      <DetailsFields errors={errors} />
      <fieldset>
        <legend>Payment</legend>
        <PaymentElement
          options={{
            // Tabs show the card fields straight away; the default layout starts collapsed.
            layout: "tabs",
            wallets: { applePay: "never", googlePay: "never", link: "never" },
          }}
          onLoadError={() => {
            setCardUnavailable(true);
            setMessage("The card form couldn’t load. Please refresh the page or try again later.");
          }}
        />
        <p className="secure-note">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          Payments are processed securely by Stripe.
        </p>
      </fieldset>
      <FormFooter message={message} pending={pending} disabled={!stripe || cardUnavailable} label={`Pay ${formatPrice(ticketPrice(event, ticketType))}`} />
    </form>
  );
}
