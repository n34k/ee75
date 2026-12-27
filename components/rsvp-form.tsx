"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { submitRsvp } from "@/app/invite/[slug]/tickets/actions";
import { saveDetails } from "@/lib/saved-details";
import { parseDetails, type FieldErrors } from "@/lib/validation";
import { DetailsFields, focusFirstError, FormFooter, readDetails } from "./details-fields";

export function RsvpForm({ slug }: { slug: string }) {
  const router = useRouter();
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
        saveDetails(parsed.details);
        return router.push(`/invite/${slug}/tickets/success`);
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
      <DetailsFields errors={errors} />
      <FormFooter message={message} pending={pending} label="Confirm RSVP" />
    </form>
  );
}
