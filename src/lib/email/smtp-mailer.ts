import nodemailer, { type Transporter } from "nodemailer";
import type { ServerEnv } from "../server/env";
import type { EmailMessage } from "./application-email";

export interface Mailer {
  send(message: EmailMessage): Promise<void>;
}

/** Error raised when sending fails. Carries only non-personal diagnostics. */
export class MailSendError extends Error {
  constructor(
    readonly code: string,
    readonly responseCode: number | undefined,
    readonly smtpCommand: string | undefined,
    readonly attempts: number,
  ) {
    super(`Email send failed (${code})`);
    this.name = "MailSendError";
  }
}

interface NodemailerErrorShape {
  code?: unknown;
  responseCode?: unknown;
  command?: unknown;
}

function describe(error: unknown): { code: string; responseCode?: number; command?: string } {
  const e = (typeof error === "object" && error !== null ? error : {}) as NodemailerErrorShape;
  return {
    code: typeof e.code === "string" ? e.code : "UNKNOWN",
    responseCode: typeof e.responseCode === "number" ? e.responseCode : undefined,
    // Keep only the SMTP verb (e.g. "RCPT TO"); never anything that could echo an address.
    command: typeof e.command === "string" ? /^[A-Z]+(?: [A-Z]+)?/.exec(e.command)?.[0] : undefined,
  };
}

/**
 * Retry only when the message was certainly NOT accepted (could not connect,
 * DNS failure, or a 4xx "try again later" reply), so a retry can never
 * produce a duplicate email.
 */
export function isSafeToRetry(info: { code: string; responseCode?: number; command?: string }): boolean {
  if (info.code === "ECONNECTION" || info.code === "EDNS") return true;
  // Failed while still connecting: nothing was transmitted.
  if (info.command === "CONN" && (info.code === "ESOCKET" || info.code === "ETIMEDOUT")) return true;
  return info.responseCode === 421 || info.responseCode === 450 || info.responseCode === 451;
}

const RETRY_DELAY_MS = 750;

export function createSmtpMailer(env: ServerEnv): Mailer {
  let transporter: Transporter | undefined;
  const getTransporter = (): Transporter =>
    (transporter ??= nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      requireTLS: !env.smtp.secure,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
      tls: { minVersion: "TLSv1.2" },
      // Fail fast so the driver gets an answer well inside serverless time limits.
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    }));

  return {
    async send(message) {
      const mail = {
        from: { name: "FRL Couriers Website", address: env.smtp.user },
        to: [...env.leadsTo],
        replyTo: message.replyTo,
        subject: message.subject,
        text: message.text,
        html: message.html,
        disableUrlAccess: true,
        disableFileAccess: true,
      };

      const maxAttempts = 2;
      for (let attempt = 1; ; attempt++) {
        try {
          await getTransporter().sendMail(mail);
          return;
        } catch (error) {
          const info = describe(error);
          if (attempt < maxAttempts && isSafeToRetry(info)) {
            await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
            continue;
          }
          throw new MailSendError(info.code, info.responseCode, info.command, attempt);
        }
      }
    },
  };
}
