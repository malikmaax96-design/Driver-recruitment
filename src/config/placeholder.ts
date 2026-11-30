/**
 * A business fact that has not been supplied yet.
 *
 * Placeholders render visibly in development (e.g. "[NO-VAN RATE]") so the
 * page can be previewed, but `next build` refuses to produce a production
 * build while any placeholder is still used by a live page
 * (see `launch-check.ts`).
 */
export interface Placeholder {
  readonly __placeholder: true;
  readonly label: string;
}

export type Fillable<T> = T | Placeholder;

export function placeholder(label: string): Placeholder {
  return Object.freeze({ __placeholder: true, label });
}

export function isPlaceholder(value: unknown): value is Placeholder {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { __placeholder?: unknown }).__placeholder === true
  );
}

/** Text for a fillable string: the value itself, or "[LABEL]" while unfilled. */
export function fillableText(value: Fillable<string>): string {
  return isPlaceholder(value) ? `[${value.label}]` : value;
}
