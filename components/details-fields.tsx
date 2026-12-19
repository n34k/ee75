import { FIRST_YEAR, LAST_YEAR, type FieldErrors } from "@/lib/validation";

const years = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => String(LAST_YEAR - i));

/** Reads the form's values in the shape that `parseDetails` expects. */
export function readDetails(form: HTMLFormElement) {
  const data = new FormData(form);
  return { ...Object.fromEntries(data), showOnList: data.has("showOnList") };
}

/** Moves focus to the first invalid field once its error has rendered. */
export function focusFirstError(form: HTMLFormElement) {
  requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
}

type FieldName = Exclude<keyof FieldErrors, "showOnList">;

export function Field({
  name,
  label,
  errors,
  children,
  ...input
}: {
  name: FieldName;
  label: React.ReactNode;
  errors: FieldErrors;
  /** Options; when given, the field is a select. */
  children?: React.ReactNode;
} & Pick<React.ComponentProps<"input">, "type" | "autoComplete" | "placeholder" | "required" | "maxLength">) {
  const error = errors[name];
  const shared = {
    id: name,
    name,
    required: input.required,
    "aria-invalid": !!error,
    "aria-describedby": error ? `${name}-error` : undefined,
  };
  return (
    <div className="field">
      <label htmlFor={name} className="caps">
        {label}
      </label>
      {children ? (
        <select {...shared} defaultValue="">
          <option value="">Select</option>
          {children}
        </select>
      ) : (
        <input {...input} {...shared} />
      )}
      {error && (
        <p id={`${name}-error`} className="error">
          {error}
        </p>
      )}
    </div>
  );
}

export function DetailsFields({ errors }: { errors: FieldErrors }) {
  return (
    <>
      <fieldset>
        <legend>Your details</legend>
        <div className="field-row">
          <Field name="firstName" label="First name" errors={errors} type="text" autoComplete="given-name" maxLength={100} required />
          <Field name="lastName" label="Last name" errors={errors} type="text" autoComplete="family-name" maxLength={100} required />
        </div>
        <div className="field-row">
          <Field name="email" label="Email" errors={errors} type="email" autoComplete="email" placeholder="you@example.com" required />
          <Field name="phone" label={<>Phone <span>(optional)</span></>} errors={errors} type="tel" autoComplete="tel" maxLength={20} />
        </div>
      </fieldset>
      <fieldset>
        <legend>Pledge class</legend>
        <div className="field-row">
          <Field name="pledgeSemester" label="Semester" errors={errors} required>
            <option>Spring</option>
            <option>Fall</option>
          </Field>
          <Field name="pledgeYear" label="Year" errors={errors} required>
            {years.map((year) => (
              <option key={year}>{year}</option>
            ))}
          </Field>
        </div>
      </fieldset>
    </>
  );
}

export function FormFooter({
  message,
  pending,
  disabled = false,
  label,
}: {
  message: string;
  pending: boolean;
  disabled?: boolean;
  label: string;
}) {
  return (
    <>
      <label className="check">
        <input type="checkbox" name="showOnList" defaultChecked />
        Show my name on the event’s “Who’s going” list
      </label>
      <div className="submit">
        <div role="alert">{message && <p className="error">{message}</p>}</div>
        <button type="submit" className="button" disabled={pending || disabled}>
          {pending ? "One moment…" : label}
        </button>
      </div>
    </>
  );
}
