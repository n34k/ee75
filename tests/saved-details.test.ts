import { beforeEach, expect, test, vi } from "vitest";

const details = {
  firstName: "James",
  lastName: "O’Neill",
  email: "james@example.com",
  phone: "",
  pledgeSemester: "Fall" as const,
  pledgeYear: "1982",
  showOnList: false,
};

let store: Map<string, string>;
/** A fresh copy of the module, as after a page load. */
const load = () => {
  vi.resetModules();
  return import("@/lib/saved-details");
};

beforeEach(() => {
  store = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  });
});

test("details survive a page load, without the ticket type or guest name", async () => {
  (await load()).saveDetails({ ...details, ticketType: "couple", guestName: "Mary" });
  expect((await load()).getSavedDetails()).toEqual({ ...details, rsvps: [] });
  expect([...store.values()].join()).not.toContain("Mary");
});

test("clearing removes the stored details and tells the form", async () => {
  const saved = await load();
  saved.saveDetails({ ...details, ticketType: "single", guestName: "" });
  const listener = vi.fn();
  saved.subscribe(listener);
  saved.clearSavedDetails();
  expect(listener).toHaveBeenCalledOnce();
  expect(saved.getSavedDetails()).toBeNull();
  expect(store.size).toBe(0);
});

test.each(["not json", "{}", JSON.stringify({ ...details, pledgeYear: "1900" })])("ignores bad data: %s", async (value) => {
  store.set("ee75-details", value);
  expect((await load()).getSavedDetails()).toBeNull();
});

test("works when storage is turned off", async () => {
  const fail = () => {
    throw new Error("denied");
  };
  vi.stubGlobal("localStorage", { getItem: fail, setItem: fail, removeItem: fail });
  const saved = await load();
  expect(saved.getSavedDetails()).toBeNull();
  saved.saveDetails({ ...details, ticketType: "single", guestName: "" });
  expect(saved.getSavedDetails()).toEqual({ ...details, rsvps: [] });
  saved.clearSavedDetails();
  expect(saved.getSavedDetails()).toBeNull();
});

test("remembers RSVPs for one person, and starts again for another", async () => {
  const saved = await load();
  const james = { ...details, ticketType: "single" as const, guestName: "" };
  saved.saveDetails(james, "family-night");
  saved.saveDetails(james, "holdem");
  saved.saveDetails(james, "holdem");
  saved.saveDetails(james); // a ticket purchase keeps them
  expect((await load()).getSavedDetails()?.rsvps).toEqual(["family-night", "holdem"]);
  saved.saveDetails({ ...james, email: "bob@example.com" }, "family-night");
  expect(saved.getSavedDetails()?.rsvps).toEqual(["family-night"]);
});
