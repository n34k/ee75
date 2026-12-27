import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const stripe = vi.hoisted(() => ({
  paymentIntents: { create: vi.fn() },
  customers: { list: vi.fn(), create: vi.fn(), update: vi.fn() },
}));
const checkBotId = vi.hoisted(() => vi.fn());
vi.mock("botid/server", () => ({ checkBotId }));
vi.mock("@/lib/stripe", () => ({ APP_ID: "ee75", getStripe: () => stripe }));

import { createTicketIntent, submitRsvp } from "@/app/invite/[slug]/tickets/actions";
import { events } from "@/lib/events";

const details = {
  firstName: " James ",
  lastName: "O’Neill",
  email: "James@Example.com",
  phone: "",
  pledgeSemester: "Fall",
  pledgeYear: "1982",
  showOnList: true,
};

const original = events.map((event) => event.priceCents);
const setPrice = (slug: string, priceCents: number | null) => {
  events.find((event) => event.slug === slug)!.priceCents = priceCents;
};
const listReturns = (customers: object[]) =>
  stripe.customers.list.mockReturnValue(
    (async function* () {
      yield* customers;
    })(),
  );

beforeEach(() => {
  vi.resetAllMocks();
  checkBotId.mockResolvedValue({ isBot: false });
  setPrice("formal-dinner", 12500);
  setPrice("family-night", 0);
  setPrice("golf", null);
  listReturns([]);
  stripe.paymentIntents.create.mockResolvedValue({ client_secret: "secret" });
});
afterEach(() => events.forEach((event, i) => (event.priceCents = original[i])));

const expectNoWrites = () => {
  expect(stripe.paymentIntents.create).not.toHaveBeenCalled();
  expect(stripe.customers.create).not.toHaveBeenCalled();
  expect(stripe.customers.update).not.toHaveBeenCalled();
};

describe("refusals", () => {
  test.each(["formal-dinner", "golf", "nope", undefined])("RSVP to %s", async (slug) => {
    expect((await submitRsvp(slug, details)).ok).toBe(false);
    expectNoWrites();
  });
  test.each(["family-night", "golf", "nope", undefined])("payment for %s", async (slug) => {
    expect((await createTicketIntent(slug, details)).ok).toBe(false);
    expectNoWrites();
  });
  test.each([
    ["firstName", " "],
    ["lastName", ""],
    ["email", "not-an-email"],
    ["pledgeSemester", "Winter"],
    ["pledgeYear", "1951"],
    ["pledgeYear", "2027"],
    ["pledgeYear", ""],
  ])("invalid %s %j", async (field, value) => {
    const input = { ...details, [field]: value };
    for (const result of [await submitRsvp("family-night", input), await createTicketIntent("formal-dinner", input)]) {
      expect(result).toMatchObject({ ok: false, fieldErrors: { [field]: expect.any(String) } });
    }
    expectNoWrites();
  });
});

test("bots are refused before anything reaches Stripe", async () => {
  checkBotId.mockResolvedValue({ isBot: true });
  for (const result of [await submitRsvp("family-night", details), await createTicketIntent("formal-dinner", details)]) {
    expect(result).toMatchObject({ ok: false, message: expect.stringContaining("fresnoalumni@sigmachi.com") });
  }
  expect(stripe.customers.list).not.toHaveBeenCalled();
  expectNoWrites();
});

test("the charge uses the configured price, whatever the client sends", async () => {
  const result = await createTicketIntent("formal-dinner", { ...details, amount: 1, priceCents: 1 });
  expect(result).toEqual({ ok: true, clientSecret: "secret" });
  expect(stripe.paymentIntents.create).toHaveBeenCalledWith({
    amount: 12500,
    currency: "usd",
    allowed_payment_method_types: ["card"],
    receipt_email: "james@example.com",
    description:
      "Formal Dinner Party · Epsilon Eta 75th · Saturday, February 27, 2027, 6 PM · Pardini’s · 2257 W Shaw Ave, Fresno, CA",
    metadata: {
      app: "ee75",
      kind: "ticket",
      event_slug: "formal-dinner",
      first_name: "James",
      last_name: "O’Neill",
      pledge_semester: "Fall",
      pledge_year: "1982",
      show_on_list: "true",
      party_size: "1",
      ticket_type: "single",
    },
  });
});

describe("configured prices", () => {
  beforeEach(() => events.forEach((event, i) => (event.priceCents = original[i])));
  const created = () => stripe.paymentIntents.create.mock.calls[0][0];

  test.each([
    ["golf", "single", 10000],
    ["formal-dinner", "single", 10000],
    ["formal-dinner", "couple", 20000],
  ])("%s %s ticket charges %i", async (slug, ticketType, amount) => {
    expect((await createTicketIntent(slug, { ...details, ticketType, amount: 1 })).ok).toBe(true);
    expect(created().amount).toBe(amount);
  });

  test("a couple ticket records both people", async () => {
    await createTicketIntent("formal-dinner", { ...details, ticketType: "couple", guestName: " Mary " });
    expect(created()).toMatchObject({
      description: expect.stringContaining("Formal Dinner Party (couple) · Epsilon Eta 75th · "),
      metadata: { ticket_type: "couple", party_size: "2", guest_name: "Mary" },
    });
  });

  test("the guest name is optional, and dropped from a single ticket", async () => {
    await createTicketIntent("formal-dinner", { ...details, ticketType: "couple", guestName: "" });
    await createTicketIntent("formal-dinner", { ...details, ticketType: "single", guestName: "Mary" });
    expect(stripe.paymentIntents.create).toHaveBeenCalledTimes(2);
    for (const [params] of stripe.paymentIntents.create.mock.calls) {
      expect(params.metadata).not.toHaveProperty("guest_name");
    }
  });

  test.each([
    ["golf", "couple"],
    ["formal-dinner", "family"],
    ["holdem", "single"],
    ["holdem", "couple"],
    ["cocktail-reception", "single"],
    ["bowling", "single"],
  ])("refuses to sell a %s %s ticket", async (slug, ticketType) => {
    expect((await createTicketIntent(slug, { ...details, ticketType })).ok).toBe(false);
    expectNoWrites();
  });

  test.each(["family-night", "opening-reception", "bowling", "departure-brunch"])(
    "%s takes a free RSVP and refuses payment",
    async (slug) => {
      expect((await createTicketIntent(slug, details)).ok).toBe(false);
      expectNoWrites();
      expect(await submitRsvp(slug, details)).toEqual({ ok: true, already: false });
    },
  );

  test("poker and cocktails take a free RSVP, and the paid events don't", async () => {
    expect(await submitRsvp("cocktail-reception", details)).toEqual({ ok: true, already: false });
    listReturns([]);
    expect(await submitRsvp("holdem", details)).toEqual({ ok: true, already: false });
    expect(stripe.customers.create).toHaveBeenCalledWith(
      expect.objectContaining({ metadata: expect.objectContaining({ event_slug: "holdem", party_size: "1" }) }),
    );
    expect((await submitRsvp("golf", details)).ok).toBe(false);
    expect((await submitRsvp("formal-dinner", details)).ok).toBe(false);
  });
});

test("a new RSVP creates a Customer, ignoring the same person's RSVP to another event", async () => {
  listReturns([{ id: "other", metadata: { app: "ee75", event_slug: "golf", kind: "rsvp" } }]);
  expect(await submitRsvp("family-night", { ...details, showOnList: false })).toEqual({ ok: true, already: false });
  expect(stripe.customers.list).toHaveBeenCalledWith(expect.objectContaining({ email: "james@example.com" }));
  expect(stripe.customers.create).toHaveBeenCalledWith(
    expect.objectContaining({
      email: "james@example.com",
      name: "James O’Neill",
      metadata: expect.objectContaining({ kind: "rsvp", event_slug: "family-night", show_on_list: "false" }),
    }),
  );
  expect(stripe.customers.update).not.toHaveBeenCalled();
});

test("a repeat RSVP updates the same Customer and clears a cancellation", async () => {
  listReturns([{ id: "cus_1", metadata: { app: "ee75", event_slug: "family-night", kind: "rsvp", cancelled: "true" } }]);
  expect(await submitRsvp("family-night", details)).toEqual({ ok: true, already: false });
  expect(stripe.customers.create).not.toHaveBeenCalled();
  expect(stripe.customers.update).toHaveBeenCalledWith(
    "cus_1",
    expect.objectContaining({ metadata: expect.objectContaining({ cancelled: "" }) }),
  );
});

test("a Stripe failure returns a message instead of throwing", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  stripe.customers.create.mockRejectedValue(new Error("down"));
  stripe.paymentIntents.create.mockRejectedValue(new Error("down"));
  expect(await submitRsvp("family-night", details)).toMatchObject({ ok: false, message: expect.any(String) });
  expect(await createTicketIntent("formal-dinner", details)).toMatchObject({ ok: false, message: expect.any(String) });
});

test("someone with an active RSVP is told so, and their details are updated", async () => {
  listReturns([{ id: "cus_1", metadata: { app: "ee75", event_slug: "family-night", kind: "rsvp" } }]);
  expect(await submitRsvp("family-night", details)).toEqual({ ok: true, already: true });
  expect(stripe.customers.update).toHaveBeenCalledWith("cus_1", expect.anything());
  expect(stripe.customers.create).not.toHaveBeenCalled();
});
