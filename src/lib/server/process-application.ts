import type { LocationConfig } from "../../config/locations";
import { areaLabel, pageLabel } from "../application/area";
import { FIELD } from "../application/fields";
import { readApplicationFields, readString, sanitizeAttribution } from "../application/form-data";
import { validateApplication, type ApplicationSchema, type FieldErrors } from "../application/schema";
import { buildApplicationEmail } from "../email/application-email";
import type { Mailer } from "../email/smtp-mailer";
import type { FormTokenCheck } from "./form-token";
import type { Logger } from "./logger";
import type { RateLimiter } from "./rate-limit";

export type ProcessResult =
  /** Email accepted by the SMTP server. */
  | { readonly status: "sent"; readonly location: string; readonly submissionId: string }
  /** Honeypot filled: pretend success so bots learn nothing; nothing is sent. */
  | { readonly status: "discarded"; readonly location: string }
  | { readonly status: "invalid"; readonly fieldErrors: FieldErrors }
  | { readonly status: "rejected"; readonly reason: "too_fast" | "token_invalid" | "token_expired" | "rate_limited" }
  | { readonly status: "failed"; readonly reason: "email_failed" | "config" };

export interface ProcessDeps {
  readonly now: () => number;
  readonly newId: () => string;
  readonly schema: ApplicationSchema;
  readonly locations: readonly LocationConfig[];
  readonly nationwideLocation: string;
  /** Throws ConfigError if secrets are missing. */
  readonly verifyToken: (token: string, nowMs: number) => FormTokenCheck;
  readonly rateLimiter: RateLimiter;
  /** Resolved lazily so missing SMTP config is reported per request, not at import. */
  readonly getMailer: () => Mailer;
  readonly logger: Logger;
}

const TOKEN_REASON = { invalid: "token_invalid", expired: "token_expired", too_fast: "too_fast" } as const;

function knownLocationOr(value: string, deps: ProcessDeps): string {
  return value === deps.nationwideLocation || deps.locations.some((l) => l.slug === value)
    ? value
    : deps.nationwideLocation;
}

export async function processApplication(
  formData: FormData,
  clientKey: string,
  deps: ProcessDeps,
): Promise<ProcessResult> {
  const now = deps.now();

  // 1. Honeypot. Real people never see this field.
  if (readString(formData, FIELD.honeypot).length > 0) {
    deps.logger.log("info", "application_honeypot");
    return { status: "discarded", location: knownLocationOr(readString(formData, FIELD.location), deps) };
  }

  // 2. Server-measured time on page (also proves the token came from us).
  let tokenCheck: FormTokenCheck;
  try {
    tokenCheck = deps.verifyToken(readString(formData, FIELD.formToken), now);
  } catch (error) {
    deps.logger.log("error", "application_config_error", { error: errorName(error) });
    return { status: "failed", reason: "config" };
  }
  if (!tokenCheck.ok) {
    deps.logger.log("info", "application_token_rejected", { reason: tokenCheck.reason });
    return { status: "rejected", reason: TOKEN_REASON[tokenCheck.reason] };
  }

  // 3. Validate every field.
  const validation = validateApplication(deps.schema, readApplicationFields(formData));
  if (!validation.ok) {
    return { status: "invalid", fieldErrors: validation.fieldErrors };
  }
  const { application } = validation;

  // 4. Rate limit (counts only submissions that would send an email).
  const decision = deps.rateLimiter.consume(clientKey, now);
  if (!decision.allowed) {
    deps.logger.log("warn", "application_rate_limited", { location: application.location });
    return { status: "rejected", reason: "rate_limited" };
  }

  // 5. Send.
  const submissionId = deps.newId();
  let mailer: Mailer;
  try {
    mailer = deps.getMailer();
  } catch (error) {
    deps.logger.log("error", "application_config_error", { error: errorName(error), submissionId });
    return { status: "failed", reason: "config" };
  }

  const message = buildApplicationEmail({
    application,
    attribution: sanitizeAttribution((name) => readString(formData, name)),
    areaLabel: areaLabel(application.area, deps.locations),
    pageLabel: pageLabel(application.location, deps.locations),
    submittedAt: new Date(now),
    submissionId,
  });

  const startedAt = deps.now();
  try {
    await mailer.send(message);
  } catch (error) {
    const details = error as { code?: unknown; responseCode?: unknown; smtpCommand?: unknown; attempts?: unknown };
    deps.logger.log("error", "application_email_failed", {
      submissionId,
      location: application.location,
      error: errorName(error),
      code: typeof details.code === "string" ? details.code : undefined,
      responseCode: typeof details.responseCode === "number" ? details.responseCode : undefined,
      smtpCommand: typeof details.smtpCommand === "string" ? details.smtpCommand : undefined,
      attempts: typeof details.attempts === "number" ? details.attempts : undefined,
      durationMs: deps.now() - startedAt,
    });
    return { status: "failed", reason: "email_failed" };
  }

  deps.logger.log("info", "application_email_sent", {
    submissionId,
    location: application.location,
    areaKind: application.area.kind,
    durationMs: deps.now() - startedAt,
  });
  return { status: "sent", location: application.location, submissionId };
}

function errorName(error: unknown): string {
  return error instanceof Error ? error.name : "UnknownError";
}
