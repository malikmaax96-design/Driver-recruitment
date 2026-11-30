import type { ReactNode } from "react";
import type { Option } from "@/lib/application/fields";

/** Presentational inputs for the application form. Rendered inside the client form. */

const INPUT_CLASS =
  "mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-3 text-base text-ink shadow-sm " +
  "placeholder:text-ink-muted/70 aria-[invalid=true]:border-danger aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-danger " +
  "border-line focus-visible:border-brand-700";

export function errorId(name: string): string {
  return `${name}-error`;
}

function hintId(name: string): string {
  return `${name}-hint`;
}

function describedBy(name: string, error: string | undefined, hint: string | undefined): string | undefined {
  const ids = [hint ? hintId(name) : null, error ? errorId(name) : null].filter(Boolean);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

export function FieldError({ name, error }: { name: string; error: string | undefined }) {
  if (!error) return null;
  return (
    <p id={errorId(name)} className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-danger">
      <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-0.5 size-4 shrink-0" fill="currentColor">
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm.75-11.25a.75.75 0 0 0-1.5 0v4.5a.75.75 0 0 0 1.5 0v-4.5ZM10 15a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
          clipRule="evenodd"
        />
      </svg>
      <span>{error}</span>
    </p>
  );
}

interface TextFieldProps {
  readonly name: string;
  readonly label: string;
  readonly error: string | undefined;
  readonly hint?: string;
  readonly type?: "text" | "email" | "tel";
  readonly inputMode?: "text" | "email" | "tel";
  readonly autoComplete: string;
  readonly maxLength: number;
  readonly autoCapitalize?: "none" | "words" | "characters";
  readonly placeholder?: string;
  readonly onBlur: (name: string) => void;
  readonly onChange: (name: string) => void;
}

export function TextField(props: TextFieldProps) {
  const { name, label, error, hint } = props;
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      {hint ? (
        <p id={hintId(name)} className="mt-0.5 text-sm text-ink-muted">
          {hint}
        </p>
      ) : null}
      <input
        id={name}
        name={name}
        type={props.type ?? "text"}
        inputMode={props.inputMode}
        autoComplete={props.autoComplete}
        autoCapitalize={props.autoCapitalize}
        spellCheck={false}
        maxLength={props.maxLength}
        placeholder={props.placeholder}
        required
        aria-required="true"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, error, hint)}
        className={INPUT_CLASS}
        onBlur={() => props.onBlur(name)}
        onChange={() => props.onChange(name)}
      />
      <FieldError name={name} error={error} />
    </div>
  );
}

interface SelectFieldProps<V extends string> {
  readonly name: string;
  readonly label: string;
  readonly error: string | undefined;
  readonly options: readonly Option<V>[];
  readonly value?: string;
  readonly onValueChange?: (value: string) => void;
  readonly onBlur: (name: string) => void;
  readonly onChange: (name: string) => void;
}

export function SelectField<V extends string>(props: SelectFieldProps<V>) {
  const { name, label, error, options } = props;
  const controlled = props.value !== undefined ? { value: props.value } : { defaultValue: "" };
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <select
          id={name}
          name={name}
          required
          aria-required="true"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId(name) : undefined}
          className={`${INPUT_CLASS} appearance-none pr-10`}
          onBlur={() => props.onBlur(name)}
          onChange={(event) => {
            props.onValueChange?.(event.target.value);
            props.onChange(name);
          }}
          {...controlled}
        >
          <option value="" disabled>
            Please choose
          </option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="pointer-events-none absolute top-1/2 right-3 mt-0.75 size-5 -translate-y-1/2 text-ink-muted"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
            clipRule="evenodd"
          />
        </svg>
      </div>
      <FieldError name={name} error={error} />
    </div>
  );
}

interface RadioGroupProps<V extends string> {
  readonly name: string;
  readonly legend: string;
  readonly error: string | undefined;
  readonly options: readonly Option<V>[];
  readonly onChange: (name: string) => void;
}

export function RadioGroup<V extends string>({ name, legend, error, options, onChange }: RadioGroupProps<V>) {
  return (
    <fieldset aria-describedby={error ? errorId(name) : undefined} aria-invalid={error ? true : undefined}>
      <legend className="block text-sm font-semibold text-ink">{legend}</legend>
      <div className="mt-1.5 grid grid-cols-2 gap-2">
        {options.map((option, index) => {
          const id = `${name}-${option.value}`;
          return (
            <div key={option.value}>
              <input
                id={id}
                type="radio"
                name={name}
                value={option.value}
                required={index === 0}
                className="peer sr-only"
                onChange={() => onChange(name)}
              />
              <label
                htmlFor={id}
                className={
                  "flex min-h-12 cursor-pointer items-center justify-center rounded-lg border bg-white px-3 py-2.5 text-base font-medium text-ink " +
                  "peer-checked:border-brand-700 peer-checked:bg-brand-50 peer-checked:ring-2 peer-checked:ring-brand-700 " +
                  "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus " +
                  (error ? "border-danger" : "border-line")
                }
              >
                {option.label}
              </label>
            </div>
          );
        })}
      </div>
      <FieldError name={name} error={error} />
    </fieldset>
  );
}

export function FormNote({ children }: { children: ReactNode }) {
  return <p className="text-sm text-ink-muted">{children}</p>;
}
