/**
 * Structured JSON logs for the hosting platform's log viewer.
 *
 * NEVER pass personal data (names, emails, phone numbers, postcodes, IP
 * addresses, SMTP server messages that may echo addresses). Only pass
 * codes, counts and our own identifiers.
 */
type LogValue = string | number | boolean | undefined;
type LogLevel = "info" | "warn" | "error";

export interface Logger {
  log(level: LogLevel, event: string, fields?: Readonly<Record<string, LogValue>>): void;
}

export const consoleLogger: Logger = {
  log(level, event, fields = {}) {
    const line = JSON.stringify({ level, event, time: new Date().toISOString(), ...fields });
    if (level === "error") console.error(line);
    else if (level === "warn") console.warn(line);
    else console.info(line);
  },
};
