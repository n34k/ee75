import { expect, test } from "vitest";
import { buildRows, keyProblem, toCsv } from "@/scripts/guest-list.mjs";

const meta = (kind: string, slug: string, last: string, extra = {}) => ({
  app: "ee75",
  kind,
  event_slug: slug,
  first_name: "James",
  last_name: last,
  pledge_semester: "Fall",
  pledge_year: "1982",
  show_on_list: "true",
  party_size: "1",
  ...extra,
});
const payment = (metadata: object, extra = {}) => ({
  metadata,
  status: "succeeded",
  created: 1_797_000_000,
  amount_received: 10000,
  receipt_email: "buyer@example.com",
  latest_charge: { refunded: false, amount_refunded: 0 },
  ...extra,
});
const customer = (metadata: object) => ({
  metadata,
  created: 1_797_000_000,
  email: "rsvp@example.com",
  phone: "559-555-0100",
});

test("fills in the columns for tickets and RSVPs", () => {
  const couple = meta("ticket", "formal-dinner", "Young", { party_size: "2", guest_name: "Mary", phone: "555" });
  const rows = buildRows(
    [payment(couple, { amount_received: 20000, latest_charge: { refunded: false, amount_refunded: 5000 } })],
    [customer(meta("rsvp", "family-night", "Adams", { show_on_list: "false" }))],
  );
  expect(rows).toMatchObject([
    {
      Event: "Family Night",
      Day: "Thu, Feb 25",
      "Last name": "Adams",
      Email: "rsvp@example.com",
      Phone: "559-555-0100",
      "Pledge class": "Fall 1982",
      "Party size": 1,
      Type: "RSVP",
      "Shown on site": "No",
    },
    {
      Event: "Formal Dinner Party",
      Email: "buyer@example.com",
      Phone: "555",
      "Party size": 2,
      "Dinner guest": "Mary",
      Type: "Ticket",
      "Amount paid": "200.00",
      "Amount refunded": "50.00",
      "Shown on site": "Yes",
    },
  ]);
});

test("leaves out refunded, failed, cancelled and unrelated records", () => {
  const golf = meta("ticket", "golf", "A");
  expect(
    buildRows(
      [
        payment(golf, { latest_charge: { refunded: true, amount_refunded: 10000 } }),
        payment(golf, { status: "requires_payment_method", latest_charge: null }),
        payment({}),
      ],
      [customer(meta("rsvp", "family-night", "B", { cancelled: "true" })), customer({})],
    ),
  ).toEqual([]);
});

test("sorts by schedule then last name, and keeps unknown events at the end", () => {
  const rows = buildRows(
    [payment(meta("ticket", "golf", "Young")), payment(meta("ticket", "golf", "Adams"))],
    [customer(meta("rsvp", "old-event", "Old")), customer(meta("rsvp", "family-night", "Zed"))],
  );
  expect(rows.map((row) => [row.Event, row["Last name"]])).toEqual([
    ["Family Night", "Zed"],
    ["Golf Tournament", "Adams"],
    ["Golf Tournament", "Young"],
    ["old-event", "Old"],
  ]);
});

test("escapes quotes and formulas but leaves phone numbers alone", () => {
  const guest = { guest_name: "=HYPERLINK(1)", phone: "+1 (559) 555-0100" };
  const csv = toCsv(buildRows([payment(meta("ticket", "formal-dinner", 'O"Neill, Jr', guest))], []));
  expect(csv.startsWith('\uFEFF"Event","Day"')).toBe(true);
  expect(csv).toContain('"O""Neill, Jr"');
  expect(csv).toContain(`"'=HYPERLINK(1)"`);
  expect(csv).toContain('"+1 (559) 555-0100"');
});

test("refuses a missing key or one from the other mode", () => {
  expect(keyProblem("live", undefined)).toContain(".env.live.local");
  expect(keyProblem("live", "sk_test_x")).toContain("isn't a live-mode key");
  expect(keyProblem("test", "rk_live_x")).toContain("isn't a test-mode key");
  expect(keyProblem("live", "rk_live_x")).toBeNull();
});
