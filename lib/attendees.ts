import "server-only";
import { unstable_cache } from "next/cache";
import type Stripe from "stripe";
import { APP_ID, getStripe } from "./stripe";

export type Attendee = { id: string; name: string; pledgeClass: string };

type SearchPage<T> = { data: T[]; has_more: boolean; next_page?: string | null };

async function searchAll<T>(search: (page?: string) => Promise<SearchPage<T>>): Promise<T[]> {
  const results: T[] = [];
  let page: string | undefined;
  do {
    const response = await search(page);
    results.push(...response.data);
    page = response.has_more ? (response.next_page ?? undefined) : undefined;
  } while (page);
  return results;
}

function isRefunded(payment: Stripe.PaymentIntent): boolean {
  const charge = payment.latest_charge;
  return typeof charge === "object" && charge !== null && charge.refunded;
}

/** Reads the list straight from Stripe. `slug` must come from the event config. */
export async function fetchAttendees(slug: string): Promise<Attendee[]> {
  const stripe = getStripe();
  const scope = `metadata['app']:'${APP_ID}' AND metadata['event_slug']:'${slug}'`;

  const [payments, customers] = await Promise.all([
    searchAll((page) =>
      stripe.paymentIntents.search({
        query: `status:'succeeded' AND ${scope}`,
        expand: ["data.latest_charge"],
        limit: 100,
        page,
      }),
    ),
    searchAll((page) =>
      stripe.customers.search({ query: `${scope} AND metadata['kind']:'rsvp'`, limit: 100, page }),
    ),
  ]);

  return [
    // A refund leaves the payment's status as "succeeded", so check the charge.
    ...payments.filter((payment) => !isRefunded(payment)),
    ...customers.filter((customer) => customer.metadata.cancelled !== "true"),
  ]
    .filter(({ metadata }) => metadata.show_on_list === "true")
    .sort(
      (a, b) =>
        Number(a.metadata.pledge_year) - Number(b.metadata.pledge_year) ||
        (a.metadata.last_name ?? "").localeCompare(b.metadata.last_name ?? ""),
    )
    .map(({ id, metadata }) => ({
      id,
      name: `${metadata.first_name} ${metadata.last_name}`,
      pledgeClass: `${metadata.pledge_semester} ’${(metadata.pledge_year ?? "").slice(-2)}`,
    }));
}

/** Cached for 60 seconds per event to stay under Stripe's search rate limit. Errors aren't cached. */
export function getAttendees(slug: string): Promise<Attendee[]> {
  return unstable_cache(() => fetchAttendees(slug), ["attendees", slug], { revalidate: 60 })();
}
