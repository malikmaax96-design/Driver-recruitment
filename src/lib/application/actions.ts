"use server";

import { cookies, headers } from "next/headers";
import { CONVERSION_COOKIE, CONVERSION_COOKIE_MAX_AGE_S } from "../tracking/constants";
import { productionDeps } from "../server/application-service";
import { clientKeyFromHeaders } from "../server/client-key";
import { getServerEnv } from "../server/env";
import { createFormToken } from "../server/form-token";
import { consoleLogger } from "../server/logger";
import { processApplication, type ProcessResult } from "../server/process-application";
import { thanksPath } from "./area";
import type { SubmitResult } from "./form-state";

/** Issues the signed "form opened at" token. Returns null if the server is misconfigured. */
export async function issueFormToken(): Promise<string | null> {
  try {
    return createFormToken(getServerEnv().formTokenSecret, Date.now());
  } catch (error) {
    consoleLogger.log("error", "form_token_config_error", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    return null;
  }
}

type ErrorResult = Exclude<ProcessResult, { status: "sent" | "discarded" }>;
type RejectReason = Extract<ProcessResult, { status: "rejected" }>["reason"];

const TRY_AGAIN = "Sorry, we could not send your application just now. Please try again in a minute.";

const REJECT_MESSAGES: Readonly<Record<RejectReason, { message: string; renewToken: boolean }>> = {
  too_fast: { message: "That was very quick! Please check your answers, then press Apply again.", renewToken: false },
  token_invalid: { message: "This page has been open for a long time. Please press Apply again.", renewToken: true },
  token_expired: { message: "This page has been open for a long time. Please press Apply again.", renewToken: true },
  rate_limited: {
    message: "You have sent several applications in a short time. Please wait 10 minutes and try again.",
    renewToken: false,
  },
};

function errorResult(result: ErrorResult): SubmitResult {
  switch (result.status) {
    case "invalid":
      return {
        status: "error",
        message: "Please check the highlighted answers.",
        fieldErrors: result.fieldErrors,
        renewToken: false,
      };
    case "rejected":
      return { status: "error", fieldErrors: {}, ...REJECT_MESSAGES[result.reason] };
    case "failed":
      return { status: "error", message: TRY_AGAIN, fieldErrors: {}, renewToken: false };
  }
}

/**
 * Validates, spam-checks and emails an application. Returns where to go next
 * only when the email was really accepted by the mail server.
 */
export async function submitApplication(formData: FormData): Promise<SubmitResult> {
  if (!(formData instanceof FormData)) {
    return errorResult({ status: "failed", reason: "email_failed" });
  }
  const clientKey = clientKeyFromHeaders(await headers());
  const result = await processApplication(formData, clientKey, productionDeps);

  if (result.status === "sent") {
    // One-time marker so the thanks page fires exactly one conversion for a real, sent application.
    // Its value doubles as the Google Ads transaction_id (dedupes repeat fires) and the email's Reference.
    (await cookies()).set(CONVERSION_COOKIE, result.submissionId, {
      maxAge: CONVERSION_COOKIE_MAX_AGE_S,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      httpOnly: false,
    });
    return { status: "sent", redirectTo: thanksPath(result.location) };
  }
  if (result.status === "discarded") {
    // Bots get the same answer as people, but no email and no conversion marker.
    return { status: "sent", redirectTo: thanksPath(result.location) };
  }
  return errorResult(result);
}
