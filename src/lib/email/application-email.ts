import type { Attribution } from "../application/form-data";
import {
  LICENCE_YEARS_OPTIONS,
  START_DATE_OPTIONS,
  YES_NO_OPTIONS,
  optionLabel,
} from "../application/fields";
import { formatUkMobile } from "../application/normalize";
import type { Application } from "../application/schema";
import { escapeHtml, toHeaderText } from "./escape";

export interface ApplicationEmailInput {
  readonly application: Application;
  readonly attribution: Attribution;
  /** e.g. "Aberdeen" or "Other area (AB21)". */
  readonly areaLabel: string;
  /** e.g. "/drive/aberdeen (Aberdeen)" or "/drive (nationwide)". */
  readonly pageLabel: string;
  readonly submittedAt: Date;
  readonly submissionId: string;
}

export interface EmailMessage {
  readonly subject: string;
  readonly text: string;
  readonly html: string;
  /** Structured address — Nodemailer encodes it, so it cannot inject headers. */
  readonly replyTo: { readonly name: string; readonly address: string };
}

const NOT_PROVIDED = "(not provided)";

function formatUkDateTime(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Europe/London",
  }).format(date);
}

export function buildApplicationEmail(input: ApplicationEmailInput): EmailMessage {
  const { application: a, attribution } = input;

  const rows: ReadonlyArray<readonly [string, string]> = [
    ["Area wanted", input.areaLabel],
    ["Full name", a.fullName],
    ["Mobile", formatUkMobile(a.mobile)],
    ["Email", a.email],
    ["Home postcode", a.postcode],
    ["Own van", optionLabel(YES_NO_OPTIONS, a.ownVan)],
    ["Years holding full UK licence", optionLabel(LICENCE_YEARS_OPTIONS, a.licenceYears)],
    ["Multi-drop experience", optionLabel(YES_NO_OPTIONS, a.multiDropExperience)],
    ["Can start", optionLabel(START_DATE_OPTIONS, a.startDate)],
    ["Consent to be contacted", "Yes"],
    ["Applied from page", input.pageLabel],
    ["gclid", attribution.gclid ?? NOT_PROVIDED],
    ["utm_source", attribution.utm_source ?? NOT_PROVIDED],
    ["utm_medium", attribution.utm_medium ?? NOT_PROVIDED],
    ["utm_campaign", attribution.utm_campaign ?? NOT_PROVIDED],
    ["Submitted", formatUkDateTime(input.submittedAt)],
    ["Reference", input.submissionId],
  ];

  const subject = toHeaderText(
    `New driver application - ${toHeaderText(input.areaLabel, 60)} - ${toHeaderText(a.fullName, 100)}`,
    200,
  );

  const text = [
    "New driver application",
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    "Reply to this email to contact the applicant.",
  ].join("\n");

  const htmlRows = rows
    .map(
      ([label, value]) =>
        `<tr><th align="left" valign="top" style="padding:6px 12px 6px 0;font-weight:600;white-space:nowrap">${escapeHtml(label)}</th>` +
        `<td style="padding:6px 0">${escapeHtml(value)}</td></tr>`,
    )
    .join("");

  const html =
    `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head>` +
    `<body style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#111;line-height:1.4">` +
    `<h1 style="font-size:18px;margin:0 0 12px">New driver application</h1>` +
    `<table role="presentation" cellspacing="0" cellpadding="0" style="border-collapse:collapse">${htmlRows}</table>` +
    `<p style="margin-top:16px;color:#555">Reply to this email to contact the applicant.</p>` +
    `</body></html>`;

  return {
    subject,
    text,
    html,
    replyTo: { name: toHeaderText(a.fullName, 100), address: a.email },
  };
}
