import "server-only";
import Stripe from "stripe";

/** Scopes this site's records within the Stripe account. */
export const APP_ID = "ee75";

let client: Stripe | undefined;

/** Created on first use, so builds and pages work without a key. */
export function getStripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
    client = new Stripe(key, { timeout: 10_000 });
  }
  return client;
}
