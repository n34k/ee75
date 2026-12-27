import { z } from "zod";
import { detailsSchema, type Details } from "./validation";

const KEY = "ee75-details";

const savedSchema = detailsSchema.omit({ ticketType: true, guestName: true }).extend({
  /** Slugs of the events this person has RSVP'd to from this browser. */
  rsvps: z.array(z.string()).default([]),
});
export type SavedDetails = z.infer<typeof savedSchema>;

// Read from storage once per page load, so another tab can't replace what someone is typing here.
let current: SavedDetails | null | undefined;
const listeners = new Set<() => void>();

function update(details: SavedDetails | null) {
  current = details;
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** The details this browser last submitted, or null if there are none or they're no longer valid. */
export function getSavedDetails(): SavedDetails | null {
  if (current === undefined) {
    try {
      current = savedSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "null")).data ?? null;
    } catch {
      current = null;
    }
  }
  return current;
}

/**
 * Remembers a person's details in this browser, leaving out the ticket type and guest name.
 * Pass `rsvpSlug` after an RSVP. A different email is a different person, so their RSVPs start empty.
 */
export function saveDetails(details: Details, rsvpSlug?: string) {
  const previous = getSavedDetails();
  const rsvps = new Set(previous?.email === details.email ? previous.rsvps : []);
  if (rsvpSlug) rsvps.add(rsvpSlug);
  const saved = savedSchema.parse({ ...details, rsvps: [...rsvps] });
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Storage can be full or turned off. The form still works without it.
  }
  update(saved);
}

export function clearSavedDetails() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // As above.
  }
  update(null);
}
