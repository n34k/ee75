import { Fragment, useSyncExternalStore } from "react";
import { clearSavedDetails, getSavedDetails, subscribe, type SavedDetails } from "@/lib/saved-details";
import { FIRST_YEAR, LAST_YEAR, type FieldErrors } from "@/lib/validation";

const years = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => String(LAST_YEAR - i));

/** Reads the form's values in the shape that `parseDetails` expects. */
export function readDetails(form: HTMLFormElement) {
  const data = new FormData(form);
  return { ...Object.fromEntries(data), showOnList: data.has("showOnList") };
}

/** Details from this browser's last RSVP or purchase. Null on the server and during hydration. */
export function useSavedDetails(): SavedDetails | null {
  return useSyncExternalStore(subscribe, getSavedDetails, () => null);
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
  defaultValue = "",
  ...input
}: {
  name: FieldName;
  label: React.ReactNode;
  errors: FieldErrors;
  /** Options; when given, the field is a select. */
  children?: React.ReactNode;
} & Pick<React.ComponentProps<"input">, "type" | "defaultValue" | "autoComplete" | "placeholder" | "required" | "maxLength">) {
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
        <select {...shared} defaultValue={defaultValue}>
          <option value="">Select</option>
          {children}
        </select>
      ) : (
        <input {...input} {...shared} defaultValue={defaultValue} />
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
  const saved = useSavedDetails();
  return (
    // The inputs are uncontrolled, so remount them when the saved details load or are cleared.
    <Fragment key={JSON.stringify(saved)}>
      <fieldset>
        <legend>Your details</legend>
        {saved && (
          <p className="saved-note">
            Filled in from your last visit on this device.{" "}
            <button type="button" className="text-button" onClick={clearSavedDetails}>
              Not you? Clear
            </button>
          </p>
        )}
        <div className="field-row">
          <Field name="firstName" defaultValue={saved?.firstName} label="First name" errors={errors} type="text" autoComplete="given-name" maxLength={100} required />
          <Field name="lastName" defaultValue={saved?.lastName} label="Last name" errors={errors} type="text" autoComplete="family-name" maxLength={100} required />
        </div>
        <div className="field-row">
          <Field name="email" defaultValue={saved?.email} label="Email" errors={errors} type="email" autoComplete="email" placeholder="you@example.com" required />
          <Field name="phone" defaultValue={saved?.phone} label={<>Phone <span>(optional)</span></>} errors={errors} type="tel" autoComplete="tel" maxLength={20} />
        </div>
      </fieldset>
      <fieldset>
        <legend>Pledge class</legend>
        <div className="field-row">
          <Field name="pledgeSemester" defaultValue={saved?.pledgeSemester} label="Semester" errors={errors} required>
            <option>Spring</option>
            <option>Fall</option>
          </Field>
          <Field name="pledgeYear" defaultValue={saved?.pledgeYear} label="Year" errors={errors} required>
            {years.map((year) => (
              <option key={year}>{year}</option>
            ))}
          </Field>
        </div>
      </fieldset>
    </Fragment>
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
  const showOnList = useSavedDetails()?.showOnList ?? true;
  return (
    <>
      <label className="check">
        <input type="checkbox" key={String(showOnList)} name="showOnList" defaultChecked={showOnList} />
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
