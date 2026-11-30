import * as z from "zod/mini";

/**
 * Server-only secrets. These names have no NEXT_PUBLIC_ prefix, so Next.js
 * never inlines them into browser bundles. Read lazily (at request time) so
 * builds do not need the secrets.
 */

const emailList = z.string().check(
  z.refine(
    (value) => {
      const parts = value.split(",").map((p) => p.trim());
      return parts.length > 0 && parts.every((p) => z.email().safeParse(p).success);
    },
    { error: "must be one email address, or several separated by commas" },
  ),
);

const serverEnvSchema = z.object({
  SMTP_HOST: z.string().check(z.minLength(1), z.regex(/^[A-Za-z0-9.-]+$/, { error: "must be a host name" })),
  SMTP_PORT: z.pipe(
    z.string().check(z.regex(/^\d{1,5}$/, { error: "must be a port number" })),
    z.transform((v) => Number(v)),
  ).check(z.refine((port) => port >= 1 && port <= 65_535, { error: "must be between 1 and 65535" })),
  SMTP_USER: z.email({ error: "must be the mailbox email address (it is also used as the From address)" }),
  SMTP_PASS: z.string().check(z.minLength(1)),
  LEADS_TO_EMAIL: emailList,
  FORM_TOKEN_SECRET: z.string().check(z.minLength(32, { error: "must be at least 32 characters" })),
});

export interface ServerEnv {
  readonly smtp: {
    readonly host: string;
    readonly port: number;
    /** Implicit TLS on 465; STARTTLS (required) on any other port. */
    readonly secure: boolean;
    readonly user: string;
    readonly pass: string;
  };
  readonly leadsTo: readonly string[];
  readonly formTokenSecret: string;
}

export class ConfigError extends Error {
  constructor(readonly invalidKeys: readonly string[]) {
    super(`Missing or invalid environment variables: ${invalidKeys.join(", ")}`);
    this.name = "ConfigError";
  }
}

let cached: ServerEnv | undefined;

export function getServerEnv(source: Readonly<Record<string, string | undefined>> = process.env): ServerEnv {
  if (cached && source === process.env) return cached;
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    // Report key names only — never values.
    const keys = [...new Set(result.error.issues.map((i) => String(i.path[0] ?? "unknown")))];
    throw new ConfigError(keys);
  }
  const env = result.data;
  const parsed: ServerEnv = {
    smtp: {
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
    leadsTo: env.LEADS_TO_EMAIL.split(",").map((p) => p.trim()),
    formTokenSecret: env.FORM_TOKEN_SECRET,
  };
  if (source === process.env) cached = parsed;
  return parsed;
}
