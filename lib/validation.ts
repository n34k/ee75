import { z } from "zod";

export const FIRST_YEAR = 1952;
export const LAST_YEAR = 2026;

export const detailsSchema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name").max(100, "Use 100 characters or fewer"),
  lastName: z.string().trim().min(1, "Enter your last name").max(100, "Use 100 characters or fewer"),
  // Lowercased because Stripe's email filter is case-sensitive.
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
  phone: z.string().trim().max(20, "Use 20 characters or fewer"),
  pledgeSemester: z.enum(["Spring", "Fall"], "Select a semester"),
  pledgeYear: z
    .string()
    .regex(/^\d{4}$/, "Select a year")
    .refine((year) => Number(year) >= FIRST_YEAR && Number(year) <= LAST_YEAR, "Select a year"),
  showOnList: z.boolean(),
  ticketType: z.enum(["single", "couple"], "Select a ticket").default("single"),
  guestName: z.string().trim().max(200, "Use 200 characters or fewer").default(""),
});

export type Details = z.infer<typeof detailsSchema>;
export type FieldErrors = Partial<Record<keyof Details, string>>;

export function parseDetails(
  input: unknown,
): { ok: true; details: Details } | { ok: false; fieldErrors: FieldErrors } {
  const result = detailsSchema.safeParse(input);
  if (result.success) return { ok: true, details: result.data };

  const fieldErrors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as keyof Details | undefined;
    if (field) fieldErrors[field] ??= issue.message;
  }
  return { ok: false, fieldErrors };
}
