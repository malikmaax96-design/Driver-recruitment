import { cleanText } from "../application/normalize";

const HTML_ESCAPES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Escapes text for safe use inside HTML element content or quoted attributes. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch] ?? ch);
}

/**
 * Makes a value safe for a single-line email header (subject, display name):
 * every line break, tab and control character is removed, so user input can
 * never start a new header.
 */
export function toHeaderText(value: string, maxLength = 150): string {
  const single = cleanText(value);
  return single.length > maxLength ? `${single.slice(0, maxLength - 1)}…` : single;
}
