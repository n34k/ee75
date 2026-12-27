// Writes one CSV of everyone going to each event. See "Manage attendees" in README.md.
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { events } from "../lib/events.ts";
import { APP_ID, getStripe } from "../lib/stripe.ts";

const COLUMNS = [
  "Event",
  "Day",
  "First name",
  "Last name",
  "Email",
  "Phone",
  "Pledge class",
  "Party size",
  "Dinner guest",
  "Type",
  "Amount paid",
  "Amount refunded",
  "Shown on site",
  "Signed up",
];

const dollars = (cents) => (cents / 100).toFixed(2);

/** Local time as YYYY-MM-DD HH:mm, which spreadsheets sort correctly. */
function timestamp(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

function isGoing({ metadata }, kind) {
  return metadata.app === APP_ID && metadata.kind === kind && metadata.cancelled !== "true";
}

function toRow(record, email, phone, type, paid, refunded) {
  const { metadata } = record;
  const event = events.find(({ slug }) => slug === metadata.event_slug);
  return {
    // An event that was renamed or removed still shows up, under its slug.
    Event: event?.name ?? metadata.event_slug ?? "Unknown event",
    Day: event?.day.short ?? "",
    "First name": metadata.first_name ?? "",
    "Last name": metadata.last_name ?? "",
    Email: email ?? "",
    Phone: phone ?? "",
    "Pledge class": [metadata.pledge_semester, metadata.pledge_year].filter(Boolean).join(" "),
    "Party size": Number(metadata.party_size) || 1,
    "Dinner guest": metadata.guest_name ?? "",
    Type: type,
    "Amount paid": dollars(paid),
    "Amount refunded": dollars(refunded),
    "Shown on site": metadata.show_on_list === "true" ? "Yes" : "No",
    "Signed up": timestamp(new Date(record.created * 1000)),
  };
}

/** One row per signup, in schedule order, then by last name. */
export function buildRows(payments, customers) {
  const rows = [
    ...payments
      // A refund leaves the payment's status as "succeeded", so check the charge.
      .filter((p) => isGoing(p, "ticket") && p.status === "succeeded" && !p.latest_charge?.refunded)
      .map((p) =>
        toRow(p, p.receipt_email, p.metadata.phone, "Ticket", p.amount_received, p.latest_charge?.amount_refunded ?? 0),
      ),
    ...customers.filter((c) => isGoing(c, "rsvp")).map((c) => toRow(c, c.email, c.phone, "RSVP", 0, 0)),
  ];
  const order = (row) => {
    const index = events.findIndex(({ name }) => name === row.Event);
    return index === -1 ? events.length : index;
  };
  return rows.sort(
    (a, b) =>
      order(a) - order(b) ||
      a.Event.localeCompare(b.Event) ||
      a["Last name"].localeCompare(b["Last name"]) ||
      a["First name"].localeCompare(b["First name"]),
  );
}

function cell(value) {
  let text = String(value);
  // Guests type these values, so stop a spreadsheet from running one as a formula.
  const isPhone = /^\+[\d\s().-]+$/.test(text);
  if (/^\s*[=+\-@]/.test(text) && !isPhone) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function toCsv(rows) {
  const lines = [COLUMNS, ...rows.map((row) => COLUMNS.map((column) => row[column]))];
  // The byte order mark makes Excel read accents and curly quotes correctly.
  return `\uFEFF${lines.map((line) => line.map(cell).join(",")).join("\r\n")}\r\n`;
}

/** Returns a message if the key is missing or belongs to the other mode. */
export function keyProblem(mode, key) {
  if (mode !== "live" && mode !== "test") return "Run this with: npm run guests, or npm run guests:test";
  const file = mode === "live" ? ".env.live.local" : ".env.local";
  if (!key) return `Add STRIPE_SECRET_KEY to ${file} first. See README.md.`;
  if (!new RegExp(`^(sk|rk)_${mode}_`).test(key)) return `STRIPE_SECRET_KEY in ${file} isn't a ${mode}-mode key.`;
  return null;
}

async function main() {
  const mode = process.argv[2];
  const problem = keyProblem(mode, process.env.STRIPE_SECRET_KEY);
  if (problem) throw new Error(problem);

  const stripe = getStripe();
  const collect = async (list) => {
    const items = [];
    for await (const item of list) items.push(item);
    return items;
  };
  // list() is up to date immediately; search() lags.
  const [payments, customers] = await Promise.all([
    collect(stripe.paymentIntents.list({ limit: 100, expand: ["data.latest_charge"] })),
    collect(stripe.customers.list({ limit: 100 })),
  ]);
  const rows = buildRows(payments, customers);

  const folder = fileURLToPath(new URL("../guest-lists/", import.meta.url));
  const stamp = timestamp(new Date()).replace(" ", "-").replace(":", "");
  const file = resolve(folder, `guests-${mode}-${stamp}.csv`);
  await mkdir(folder, { recursive: true });
  await writeFile(file, toCsv(rows), { mode: 0o600 });

  const headcounts = new Map(events.map(({ name }) => [name, 0]));
  for (const row of rows) headcounts.set(row.Event, (headcounts.get(row.Event) ?? 0) + row["Party size"]);
  console.log(mode === "live" ? "People going:" : "People going (TEST signups, not real):");
  for (const [name, count] of headcounts) console.log(`${String(count).padStart(5)}  ${name}`);
  console.log(`\nGuest list: ${file}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
