"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import { issueFormToken, submitApplication } from "@/lib/application/actions";
import { readAttributionFromUrl } from "@/lib/application/attribution-client";
import {
  FIELD,
  LICENCE_YEARS_OPTIONS,
  LIMITS,
  OTHER_AREA,
  START_DATE_OPTIONS,
  YES_NO_OPTIONS,
  type Option,
  type ValidatedField,
} from "@/lib/application/fields";
import { readApplicationFields } from "@/lib/application/form-data";
import { createApplicationSchema, validateApplication, type FieldErrors } from "@/lib/application/schema";
import { FieldError, RadioGroup, SelectField, TextField, errorId } from "./fields";

export interface AreaOption {
  readonly slug: string;
  readonly city: string;
}

export type FormVariant =
  | { readonly kind: "city"; readonly location: string }
  | { readonly kind: "nationwide"; readonly location: string; readonly areas: readonly AreaOption[] };

interface ApplicationFormProps {
  readonly variant: FormVariant;
  readonly nationwideLocation: string;
  readonly privacyHref: string;
}

const NETWORK_ERROR = "We could not reach our server. Please check your connection and try again.";

export function ApplicationForm({ variant, nationwideLocation, privacyHref }: ApplicationFormProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const tokenRef = useRef<Promise<string | null> | null>(null);
  const inFlightRef = useRef(false);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [area, setArea] = useState("");
  const [isPending, startTransition] = useTransition();

  const schema = useMemo(
    () =>
      createApplicationSchema({
        liveSlugs: variant.kind === "nationwide" ? variant.areas.map((a) => a.slug) : [variant.location],
        nationwideLocation,
      }),
    [variant, nationwideLocation],
  );

  const areaOptions = useMemo<readonly Option<string>[]>(
    () =>
      variant.kind === "nationwide"
        ? [...variant.areas.map((a) => ({ value: a.slug, label: a.city })), { value: OTHER_AREA, label: "Other area" }]
        : [],
    [variant],
  );

  /** Starts the server-measured timer on first interaction (one request per engaged visitor). */
  const ensureToken = useCallback((renew = false): Promise<string | null> => {
    if (renew || tokenRef.current === null) {
      tokenRef.current = issueFormToken().catch(() => null);
    }
    return tokenRef.current;
  }, []);

  const validateCurrent = useCallback((): FieldErrors => {
    const form = formRef.current;
    if (!form) return {};
    const result = validateApplication(schema, readApplicationFields(new FormData(form)));
    return result.ok ? {} : result.fieldErrors;
  }, [schema]);

  /** Shows a field's error once the person leaves it (only if they typed something). */
  const handleBlur = useCallback(
    (name: string) => {
      const element = formRef.current?.elements.namedItem(name);
      const hasValue = element instanceof HTMLInputElement && element.value.trim().length > 0;
      if (!hasValue) return;
      const field = name as ValidatedField;
      const message = validateCurrent()[field];
      setErrors((previous) => (previous[field] === message ? previous : { ...previous, [field]: message }));
    },
    [validateCurrent],
  );

  /** Clears a field's error as soon as it becomes valid. */
  const handleChange = useCallback(
    (name: string) => {
      const field = name as ValidatedField;
      setErrors((previous) => {
        if (!previous[field]) return previous;
        const message = validateCurrent()[field];
        return message === previous[field] ? previous : { ...previous, [field]: message };
      });
    },
    [validateCurrent],
  );

  const focusFirstError = useCallback((fieldErrors: FieldErrors) => {
    requestAnimationFrame(() => {
      const form = formRef.current;
      if (!form) return;
      const first = form.querySelector<HTMLElement>('[aria-invalid="true"]');
      const target = first?.tagName === "FIELDSET" ? first.querySelector<HTMLElement>("input") : first;
      if (target) target.focus();
      else if (Object.keys(fieldErrors).length > 0) form.querySelector<HTMLElement>("input,select")?.focus();
    });
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlightRef.current) return;
    const form = event.currentTarget;

    const clientErrors = validateCurrent();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setFormMessage("Please check the highlighted answers.");
      focusFirstError(clientErrors);
      return;
    }

    inFlightRef.current = true;
    setFormMessage(null);
    const formData = new FormData(form);
    for (const [name, value] of Object.entries(readAttributionFromUrl())) formData.set(name, value);

    startTransition(async () => {
      try {
        const token = await ensureToken();
        formData.set(FIELD.formToken, token ?? "");
        const result = await submitApplication(formData);
        if (result.status === "sent") {
          router.replace(result.redirectTo);
          return; // Keep the button disabled while the thanks page loads.
        }
        if (result.renewToken) void ensureToken(true);
        setErrors(result.fieldErrors);
        setFormMessage(result.message);
        focusFirstError(result.fieldErrors);
      } catch {
        setFormMessage(NETWORK_ERROR);
      }
      inFlightRef.current = false;
    });
  };

  const consentError = errors[FIELD.consent];

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit}
      onFocusCapture={() => void ensureToken()}
      aria-describedby={formMessage ? "form-message" : undefined}
      className="space-y-5"
    >
      <input type="hidden" name={FIELD.location} value={variant.location} />

      {/* Honeypot: hidden from people and assistive tech; bots tend to fill every field. */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label htmlFor={FIELD.honeypot}>Leave this field empty</label>
        <input id={FIELD.honeypot} name={FIELD.honeypot} type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      {variant.kind === "nationwide" ? (
        <>
          <SelectField
            name={FIELD.preferredArea}
            label="Which area do you want to work in?"
            error={errors[FIELD.preferredArea]}
            options={areaOptions}
            value={area}
            onValueChange={setArea}
            onBlur={handleBlur}
            onChange={handleChange}
          />
          {area === OTHER_AREA ? (
            <TextField
              name={FIELD.otherAreaPostcode}
              label="Postcode of the area you want to work in"
              hint="A full postcode or just the first part, like AB21"
              error={errors[FIELD.otherAreaPostcode]}
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={10}
              onBlur={handleBlur}
              onChange={handleChange}
            />
          ) : null}
        </>
      ) : null}

      <TextField
        name={FIELD.fullName}
        label="Full name"
        error={errors[FIELD.fullName]}
        autoComplete="name"
        autoCapitalize="words"
        maxLength={LIMITS.fullNameMax}
        onBlur={handleBlur}
        onChange={handleChange}
      />
      <TextField
        name={FIELD.mobile}
        label="Mobile number"
        type="tel"
        inputMode="tel"
        error={errors[FIELD.mobile]}
        autoComplete="tel"
        maxLength={20}
        placeholder="07123 456789"
        onBlur={handleBlur}
        onChange={handleChange}
      />
      <TextField
        name={FIELD.email}
        label="Email"
        type="email"
        inputMode="email"
        error={errors[FIELD.email]}
        autoComplete="email"
        autoCapitalize="none"
        maxLength={LIMITS.emailMax}
        onBlur={handleBlur}
        onChange={handleChange}
      />
      <TextField
        name={FIELD.postcode}
        label="Your home postcode"
        error={errors[FIELD.postcode]}
        autoComplete="postal-code"
        autoCapitalize="characters"
        maxLength={10}
        onBlur={handleBlur}
        onChange={handleChange}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <RadioGroup
          name={FIELD.ownVan}
          legend="Do you have your own van?"
          error={errors[FIELD.ownVan]}
          options={YES_NO_OPTIONS}
          onChange={handleChange}
        />
        <RadioGroup
          name={FIELD.multiDropExperience}
          legend="Multi-drop experience?"
          error={errors[FIELD.multiDropExperience]}
          options={YES_NO_OPTIONS}
          onChange={handleChange}
        />
      </div>

      <SelectField
        name={FIELD.licenceYears}
        label="How long have you held a full UK driving licence?"
        error={errors[FIELD.licenceYears]}
        options={LICENCE_YEARS_OPTIONS}
        onBlur={handleBlur}
        onChange={handleChange}
      />
      <SelectField
        name={FIELD.startDate}
        label="When can you start?"
        error={errors[FIELD.startDate]}
        options={START_DATE_OPTIONS}
        onBlur={handleBlur}
        onChange={handleChange}
      />

      <div>
        <div className="flex items-start gap-3">
          <input
            id={FIELD.consent}
            name={FIELD.consent}
            type="checkbox"
            value="yes"
            required
            aria-required="true"
            aria-invalid={consentError ? true : undefined}
            aria-describedby={consentError ? errorId(FIELD.consent) : undefined}
            className="mt-0.5 size-6 shrink-0 cursor-pointer rounded border-line accent-brand-700"
            onChange={() => handleChange(FIELD.consent)}
          />
          <label htmlFor={FIELD.consent} className="text-sm text-ink">
            I agree that FRL Couriers can use these details to contact me about this job. See our{" "}
            <a
              href={privacyHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-brand-700 underline underline-offset-2"
            >
              privacy policy<span className="sr-only"> (opens in a new tab)</span>
            </a>
            .
          </label>
        </div>
        <FieldError name={FIELD.consent} error={consentError} />
      </div>

      <div aria-live="assertive" id="form-message">
        {formMessage ? (
          <p role="alert" className="rounded-lg border border-danger/30 bg-danger-50 px-4 py-3 text-sm font-semibold text-danger">
            {formMessage}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={isPending}
        aria-disabled={isPending}
        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-accent px-6 text-lg font-bold text-accent-ink shadow-sm transition-colors hover:bg-accent-hover disabled:cursor-wait disabled:opacity-80"
      >
        {isPending ? (
          <>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 animate-spin motion-reduce:animate-none" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
              <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
            Sending your application…
          </>
        ) : (
          "Send my application"
        )}
      </button>
      <noscript>
        <p className="text-sm font-semibold text-danger">Please turn on JavaScript to send this form.</p>
      </noscript>
    </form>
  );
}
