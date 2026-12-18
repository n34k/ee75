import { beforeEach, expect, test, vi } from "vitest";

const stripe = vi.hoisted(() => ({
  paymentIntents: { search: vi.fn() },
  customers: { search: vi.fn() },
}));
vi.mock("@/lib/stripe", () => ({ APP_ID: "ee75", getStripe: () => stripe }));

import { fetchAttendees } from "@/lib/attendees";

const meta = (first: string, last: string, year: string, extra = {}) => ({
  first_name: first,
  last_name: last,
  pledge_semester: "Fall",
  pledge_year: year,
  show_on_list: "true",
  ...extra,
});
const payment = (id: string, metadata: object, refunded = false) => ({ id, metadata, latest_charge: { refunded } });
const page = (data: object[], next_page: string | null = null) => ({ data, has_more: !!next_page, next_page });

beforeEach(() => {
  vi.resetAllMocks();
  stripe.paymentIntents.search.mockResolvedValue(page([]));
  stripe.customers.search.mockResolvedValue(page([]));
});

test("merges tickets and RSVPs, sorted by pledge year then last name", async () => {
  stripe.paymentIntents.search.mockResolvedValue(
    page([payment("p1", meta("James", "O’Neill", "1982")), payment("p2", meta("Zed", "Young", "1968"))]),
  );
  stripe.customers.search.mockResolvedValue(page([{ id: "c1", metadata: meta("Al", "Adams", "1982") }]));

  expect(await fetchAttendees("golf")).toEqual([
    { id: "p2", name: "Zed Young", pledgeClass: "Fall ’68" },
    { id: "c1", name: "Al Adams", pledgeClass: "Fall ’82" },
    { id: "p1", name: "James O’Neill", pledgeClass: "Fall ’82" },
  ]);
  expect(stripe.paymentIntents.search.mock.calls[0][0]).toMatchObject({
    query: "status:'succeeded' AND metadata['app']:'ee75' AND metadata['event_slug']:'golf'",
    expand: ["data.latest_charge"],
  });
});

test("leaves off refunded, cancelled and hidden people", async () => {
  stripe.paymentIntents.search.mockResolvedValue(
    page([
      payment("refunded", meta("A", "A", "1990"), true),
      payment("hidden", meta("B", "B", "1990", { show_on_list: "false" })),
    ]),
  );
  stripe.customers.search.mockResolvedValue(
    page([{ id: "cancelled", metadata: meta("C", "C", "1990", { cancelled: "true" }) }]),
  );
  expect(await fetchAttendees("golf")).toEqual([]);
});

test("reads every page of results", async () => {
  stripe.customers.search
    .mockResolvedValueOnce(page([{ id: "c1", metadata: meta("A", "A", "1990") }], "next"))
    .mockResolvedValueOnce(page([{ id: "c2", metadata: meta("B", "B", "1991") }]));
  expect((await fetchAttendees("golf")).map((a) => a.id)).toEqual(["c1", "c2"]);
  expect(stripe.customers.search.mock.calls[1][0].page).toBe("next");
});

test("passes Stripe errors to the caller", async () => {
  stripe.customers.search.mockRejectedValue(new Error("down"));
  await expect(fetchAttendees("golf")).rejects.toThrow("down");
});
