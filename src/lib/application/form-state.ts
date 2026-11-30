import type { FieldErrors } from "./schema";

/** What the server action returns to the form. */
export type SubmitResult =
  /** The email was accepted by the SMTP server (or the submission was silently discarded as spam). */
  | { readonly status: "sent"; readonly redirectTo: string }
  | {
      readonly status: "error";
      readonly message: string;
      readonly fieldErrors: FieldErrors;
      /** The signed form token must be replaced before the next attempt. */
      readonly renewToken: boolean;
    };
