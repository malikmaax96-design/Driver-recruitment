import { randomUUID } from "node:crypto";
import { LIVE_LOCATIONS, NATIONWIDE_LOCATION } from "../../config/locations";
import { createApplicationSchema } from "../application/schema";
import { createSmtpMailer, type Mailer } from "../email/smtp-mailer";
import { getServerEnv } from "./env";
import { verifyFormToken } from "./form-token";
import { consoleLogger } from "./logger";
import type { ProcessDeps } from "./process-application";
import { SlidingWindowRateLimiter } from "./rate-limit";

/** Production wiring. Module-level singletons live for the life of one server instance. */

export const APPLICATION_RATE_LIMIT = { limit: 5, windowMs: 10 * 60 * 1_000, maxKeys: 10_000 } as const;

const rateLimiter = new SlidingWindowRateLimiter(APPLICATION_RATE_LIMIT);

let mailer: Mailer | undefined;

export const productionDeps: ProcessDeps = {
  now: () => Date.now(),
  newId: () => randomUUID(),
  schema: createApplicationSchema({
    liveSlugs: LIVE_LOCATIONS.map((l) => l.slug),
    nationwideLocation: NATIONWIDE_LOCATION,
  }),
  locations: LIVE_LOCATIONS,
  nationwideLocation: NATIONWIDE_LOCATION,
  verifyToken: (token, nowMs) => verifyFormToken(token, getServerEnv().formTokenSecret, nowMs),
  rateLimiter,
  getMailer: () => (mailer ??= createSmtpMailer(getServerEnv())),
  logger: consoleLogger,
};
