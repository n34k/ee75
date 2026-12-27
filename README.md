# Epsilon Eta 75th Anniversary Reunion

Event site for the Epsilon Eta Chapter of Sigma Chi (Fresno State), February 25–28, 2027. Built with Next.js. Stripe is the only data store: there is no database, webhook or admin page.

## Run it locally

```sh
npm install
cp .env.example .env.local   # then add Stripe test-mode keys
npm run dev
```

| Variable | Use |
|---|---|
| `STRIPE_SECRET_KEY` | Server only. Never commit it. |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Card form in the browser. Set it before building. |

Other commands: `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`.

## Edit events

Everything about the events is in `lib/events.ts`. Redeploy after changing it.

| `priceCents` | Result |
|---|---|
| `12500` | Paid event, $125 |
| `0` | Free event with an RSVP form |
| `null` | Not decided: shows `[$PRICE]` and the button is disabled |

Three optional fields cover special cases:

- `couplePriceCents` (paid events): also offers a couple ticket at that total price, with an optional guest name. Formal Dinner uses this.
- `doorPriceCents` (events with `priceCents: 0`): cash due at the door. The site shows it clearly but never charges it. Texas Hold'em uses this.
- `noHost` (events with `priceCents: 0`): tells people they pay for their own orders at the venue. Cocktail Reception uses this.

`address` and `description` show bracketed placeholders while they are `null`.

## Manage attendees in the Stripe dashboard

- **Paid tickets** are under **Payments**. Each payment's metadata shows the event and the buyer's details. To cancel someone, **refund the full payment**. They then drop off the list. A partial refund keeps them on it.
- **Free RSVPs** are under **Customers**. To remove someone, add the metadata `cancelled` = `true` to their Customer, or delete the Customer. If a cancelled person submits the RSVP form again, they go back on the list.
- **Guest list and headcounts:** run `npm run guests`. It prints the headcount for each event and saves one spreadsheet file (CSV) in `guest-lists/` with everyone's event, name, email, phone, pledge class, party size and dinner guest. Refunded, failed and cancelled signups are left out. People who chose not to show their name on the site are included and marked. A couple is one row with a party size of 2, so add up `Party size` instead of counting rows.

`npm run guests` needs Node 22.18 or later and a live key. In the live Stripe account, create a restricted key with read access to Customers, PaymentIntents and Charges, and put it in `.env.live.local` as `STRIPE_SECRET_KEY=rk_live_...`. To list sandbox signups instead, run `npm run guests:test`, which uses `.env.local`. The files contain contact details, so Git ignores them. Share them carefully.

Changes in Stripe take a minute or two to show on the site, because Stripe's search index and the site's 60-second cache both lag.

## Bot protection

- **Vercel BotID** checks every RSVP and ticket request. The pages it covers are listed in `instrumentation-client.ts`. If a form moves outside `/invite/`, add its path there, or every visitor will be blocked. BotID always passes in local development, so test changes to it on a Vercel preview.
- **Rate limit:** this is a Vercel Firewall rule, not code. In the project's Firewall tab, add a rule: request path starts with `/invite/` and method is `POST`, then rate limit to 20 requests per 10 minutes per IP address.

## Before launch

- Set every price, address and description in `lib/events.ts`.
- Use the live Stripe keys in the hosting environment.
- Turn on refund emails in Stripe's customer email settings. Receipts for live payments are sent whatever that setting is.
- Add the rate limit rule described above.
- Buy one real ticket, check the receipt, then refund it.
