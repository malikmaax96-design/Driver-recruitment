# FRL Couriers — driver recruitment landing pages

Landing pages for Google Ads that do one thing: get a driver to send the application form.

- `/drive`: nationwide page ("Multi-Drop Drivers Needed Across the UK"), with an area dropdown and a "Find your nearest depot" grid.
- `/drive/{city}`: one page per live city, all using the same design.
- `/drive/thanks` and `/drive/{city}/thanks`: thank-you pages. These are the only place the Google Ads conversion fires. Hidden from search engines.
- `/privacy`: privacy policy page.

Stack: Next.js 16 (App Router), TypeScript (strict), Tailwind CSS 4, Nodemailer, Zod. No database. Applications are emailed and never stored.

## Commands

```bash
npm install
cp .env.example .env.local   # then fill it in
npm run dev                  # http://localhost:3000/drive
npm run check                # typecheck + lint + tests
npm run build                # production build (stops if anything below is unfilled)
```

## Before launch (the production build refuses to run until these are done)

`npm run build` lists everything still missing. Fill in:

| What | Where |
|---|---|
| Aberdeen depot area | `src/config/locations.ts`: `depotArea` |
| Aberdeen no-van rate | `src/config/locations.ts`: `pay.noVan`, e.g. `{ amountGbp: 120, upTo: false }` |
| Registered company name, company number, registered address, contact | `src/config/site.ts`: `company` |
| Privacy policy | `src/config/site.ts`: `privacyPolicyHref`. Either `"https://…"` (an existing policy) or `"/privacy"` plus your text in `src/content/privacy-policy.ts` |
| Live site address | env `NEXT_PUBLIC_SITE_URL` |

Optional, also in `src/config/site.ts`:
- `nationwidePayLine`: a pay line for the nationwide hero. None is shown until you set one.
- `minimumLicenceYears`: shown in the FAQ. Unset means no minimum.
- `faq`: answers for "Who pays for the DBS check?", training length, working days and hours, how drivers are paid. Each question appears only once you answer it.
- `logo`: put the file in `/public` and set `{ src, width, height, alt }`.
- Brand colours: tokens at the top of `src/app/globals.css`.

## Adding a city

Add one entry to `LOCATIONS` in `src/config/locations.ts`, then set `live: true`. The page, the dropdown option, the depot card and the sitemap entry are all created automatically. Placeholders on a city that is not live never block the build.

## Environment variables

| Name | Secret? | Purpose |
|---|---|---|
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | yes | Your mailbox's SMTP. Port 465 = TLS, other ports = STARTTLS (required). `SMTP_USER` must be the mailbox address; it is also the From address. |
| `LEADS_TO_EMAIL` | yes | Where applications go. Separate several addresses with commas. |
| `FORM_TOKEN_SECRET` | yes | 32+ random characters. Signs the 3-second form timer. Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` |
| `NEXT_PUBLIC_SITE_URL` | no | e.g. `https://drive.example.co.uk` (https, no trailing slash) |
| `NEXT_PUBLIC_GOOGLE_ADS_ID` | no | e.g. `AW-123456789` |
| `NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL` | no | The label after the `/` in the conversion's `send_to` |

On Vercel, add these under Project, Settings, Environment Variables, for Production (and for Preview if you want working previews). Never commit `.env*` files; `.gitignore` already blocks them.

If the two Google Ads values are empty, tracking and the cookie banner are switched off completely.

## SMTP setup notes

- **Google Workspace / Gmail:** host `smtp.gmail.com`, port `465`. Turn on 2-Step Verification for the mailbox, then create an **App password** and use it as `SMTP_PASS` (the normal password will be refused).
- **Microsoft 365:** host `smtp.office365.com`, port `587`. "Authenticated SMTP" must be turned on for the mailbox (Microsoft 365 admin centre, Users, the mailbox, Mail, Manage email apps). Microsoft has been phasing out password-based SMTP sign-in, so check that it is still allowed for your tenant before relying on it.
- **cPanel hosting:** host is usually `mail.yourdomain.co.uk`, port `465`, the full email address and its mailbox password.
- **Hostinger:** host `smtp.hostinger.com`, port `465`, the full email address and its mailbox password.

Test by sending one application on a preview deployment. A failure shows the driver a "please try again" message, and your host's logs show `application_email_failed` with an SMTP error code (no personal data).

## How the form is protected

- Every field is checked again on the server with the same schema the browser uses (`src/lib/application/schema.ts`).
- Values are trimmed, length-limited and normalised: mobile to `+447…`, postcodes to `AB10 1AB`.
- Line breaks in the name and email are rejected. The subject and Reply-To are built so user text can never add an email header.
- Everything in the HTML email is escaped. Nothing a driver types is ever rendered as HTML on the site.
- **Honeypot:** a hidden field that bots fill in. Bots are shown the thanks page, but no email is sent and no conversion fires.
- **3-second rule:** the server signs the time the driver first touched the form, and rejects anything sent less than 3 seconds later. Bots can't fake this.
- **Rate limit:** 5 sends per IP address per 10 minutes, kept in memory. On serverless hosting each server instance counts separately, so it is a brake on abuse rather than a hard global limit. It reads the visitor IP from the platform's proxy headers, which Vercel sets itself. On another host, make sure the proxy overwrites `x-forwarded-for`.
- The send button is disabled while sending, and a second click is ignored.
- Next.js rejects cross-site form posts (Origin check), and form posts are capped at 32 KB.

## Tracking and consent (UK rules)

- Google's tag is not downloaded until the visitor presses **Accept**. Consent Mode v2 is set to "denied" first, then "granted".
- **Reject** is as easy as Accept. "Cookie settings" in the footer reopens the banner. Withdrawing consent deletes the Google Ads cookies.
- The conversion fires only on a thanks page, only after the server confirmed the email was sent, and only once. Each conversion's `transaction_id` matches the **Reference** in the application email, so you can cross-check them.
- Visitors who reject cookies are not counted as conversions. That is expected under UK rules.
- In Google Ads, create a conversion action of type "Website", choose the Google tag (gtag.js), and copy the `AW-…` ID and the label into the env variables.

## Hosting

The app needs a host that runs Next.js server code. Pages are static, but the form uses a Server Action. Vercel works out of the box. Check that your Vercel plan's terms allow commercial use: the Hobby plan is meant for personal, non-commercial projects.

## Project layout

```
src/
  app/                    routes (pages, thanks pages, privacy, sitemap, robots, layout)
  components/
    application-form/     the form (client component) and its inputs
    consent/              cookie banner + "Cookie settings" button (client)
    tracking/             thanks-page conversion (client)
    landing/              page sections (server components)
  config/                 locations, site facts, placeholders, pre-launch check
  content/                privacy policy text
  lib/
    application/          fields, schema, server action, shared helpers
    email/                email builder (escaping) and SMTP sender
    server/               env, timing token, rate limit, IP key, logger, submit pipeline
    tracking/             consent store, Google tag loader, cookies
```
