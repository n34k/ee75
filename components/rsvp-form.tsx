"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { submitRsvp } from "@/app/invite/[slug]/tickets/actions";
import { saveDetails } from "@/lib/saved-details";
import { parseDetails, type FieldErrors } from "@/lib/validation";
import { DetailsFields, focusFirstError, FormFooter, readDetails, useSavedDetails } from "./details-fields";

export function RsvpForm({ slug }: { slug: string }) {
  const router = useRouter();
  const already = useSavedDetails()?.rsvps.includes(slug);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const parsed = parseDetails(readDetails(form));
    setErrors(parsed.ok ? {} : parsed.fieldErrors);
    setMessage("");
    if (!parsed.ok) return focusFirstError(form);

    setPending(true);
    try {
      const result = await submitRsvp(slug, parsed.details);
      if (result.ok) {
        saveDetails(parsed.details, slug);
        return router.push(`/invite/${slug}/tickets/success${result.already ? "?already=1" : ""}`);
      }
      setErrors(result.fieldErrors ?? {});
      setMessage(result.message);
    } catch {
      setMessage("We couldn’t reach the server. Please check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <form className="ticket-form" onSubmit={handleSubmit} noValidate>
      {already && !pending && (
        <p className="already-note" role="status">
          <strong>You’ve already RSVP’d for this event.</strong> You only need to submit this again to change your details.
        </p>
      )}
      <DetailsFields errors={errors} />
      <FormFooter message={message} pending={pending} label="Confirm RSVP" />
    </form>
  );
}
