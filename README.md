# Hyderabad Holidays Co. website

Static HTML site with one serverless function, `api/enquiry.js`, that emails
enquiries from the package popup, the home search bar and the Contact page to
contact@hydholidays.com through Zoho Mail SMTP.

## Deploy on Vercel
1. Import this GitHub repo in Vercel (Framework preset: **Other**, no build command, output directory: root).
2. In **Project → Settings → Environment Variables**, add every variable from `.env.example`
   with real values. `SMTP_PASS` is a Zoho **app-specific password**, not your login password.
3. Deploy, then open the site and send a test enquiry.

The function is served at `/api/enquiry`. If emails don't arrive, check
**Vercel → Deployments → Functions → Logs** for the error message.

## Zoho checklist
- Enquiries are sent from and to `contact@hydholidays.com`. To send from another address (e.g. `noreply@`), create it as an alias of that mailbox in Zoho first, then change `MAIL_FROM`.
- If sending fails with an authentication error, check that SMTP access is enabled for the mailbox in the Zoho Mail Admin Console.
- Add SPF and DKIM records for hydholidays.com from Zoho Admin → Domains so emails don't land in spam.

## Other hosts
`api/enquiry.js` is a standard Node handler `(req, res)`. To use it on Express, mount it
with `app.post('/api/enquiry', express.json(), handler)` and add `res.status`/`res.json` (built into Express).
On Netlify or AWS Lambda it needs a small wrapper; ask before switching.

## Current setup
hydholidays.com is served from AWS (S3 + CloudFront) and deploys automatically when `main` is pushed
to GitHub; only the enquiry function runs on Vercel (https://hydholidays-website.vercel.app), and
`app.js` posts to that absolute URL. Every site that posts enquiries must be listed in
`ALLOWED_ORIGINS` on Vercel.

## Travel assistant
`travel-assistant.html` is a chat page where Claude (Haiku 5.5) answers visitors' questions about our packages
and latest Offers posts, helps plan trips, and, once a visitor gives a name and phone number and agrees, emails the
enquiry with the chat to `MAIL_TO` (same Zoho settings as the enquiry form). A "Continue on WhatsApp" button opens a
chat with +91 70750 40406 with the visitor's questions filled in.
- The page (`travel-assistant.js`) posts to the Vercel function `api/agent.js`, like the enquiry form.
- What it knows comes from the `P` list in `app.js` and the Offers posts in `blog/posts.json`, so it updates on
  every deploy. `vercel.json` makes Vercel include those files.
- Setup: add `ANTHROPIC_API_KEY` in Vercel → Project → Settings → Environment Variables (optional `AGENT_MODEL`),
  then redeploy. Without the key the page says the assistant is not set up yet.
- Limits: 20 visitor messages per chat, 40 messages per hour per visitor (best effort). Each message costs a fraction
  of a rupee with Haiku. Links in replies are checked against real pages before they're shown.

## Live chat and visitor alerts
When somebody opens the website, the **Live Desk** app on our phones shows an alert. We can see who is on the site
(city, page, how they found us, device) and chat with them; our message pops up on the page they are reading.
- `live-chat.js` (loaded by `app.js` on every page) reports the visit to `api/visitor.js` and shows the chat box.
  It shows nothing until live chat is set up.
- The app is in `desk/`, served only by Vercel at https://hydholidays-website.vercel.app/desk/; its backend is `api/desk.js`.
- One alert per visit (30 minutes away starts a new visit). Known bots are skipped. At most 60 arrival alerts in
  10 minutes. Each device can turn arrival alerts off; chat messages always alert.
- Chats and visit details are deleted 30 days after the visitor's last visit (`KEEP_DAYS` in `api/_live.js`; the
  privacy policy says 30 days too).

Setup, once:
1. Vercel → the project → **Storage** → create an **Upstash Redis** database and connect it to Production.
   It adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
2. Settings → Environment Variables: add `DESK_PASSWORD` (a long password). Check `ALLOWED_ORIGINS` has
   `https://www.hydholidays.com` and `https://hydholidays.com`. Redeploy.
3. On each phone open https://hydholidays-website.vercel.app/desk/ and sign in. Android (Chrome): menu → **Install app**.
   iPhone (iOS 16.4 or later, Safari): Share → **Add to Home Screen**, then open it from the home screen.
   Tap **Turn on alerts**, then Settings → **Send a test alert**.
4. Open https://www.hydholidays.com/?hh_staff=1 once in each browser we use, so our own visits don't alert.

Changing `DESK_PASSWORD` signs every device out and stops its alerts until it signs in again.

## Social media agent
A daily GitHub Actions job researches, writes, designs and posts travel content (package ideas, travel news) to Facebook, Instagram, X and YouTube Shorts.
Setup: `marketing/README.md`.

## Package pages
Each holiday package has its own page (`kashmir-tour-package.html`, `kerala-tour-package.html`, …) generated
from the package list in `app.js` plus the copy in `scripts/build-package-pages.js`. After changing a price,
itinerary or adding a package, run `node scripts/build-package-pages.js`; it rebuilds those pages and `sitemap.xml`.

Supplier offers you approve on WhatsApp (`marketing/whatsapp.js`) go through the **Add package** workflow
(`.github/workflows/add-package.yml` → `marketing/add-package.js`): Claude writes the card and page copy, the package
is added to the top of the `P` list, and its page copy is kept in `scripts/package-offers.json` (not in `EXTRA`).
Expired offers come down by themselves: each keeps its book-by date, the website hides its card the day after,
and every night the workflow removes it (card, page copy and page; the old address goes to `packages.html`).

## Services we don't offer
We don't offer visa assistance, flight booking or travel insurance, and the site doesn't mention them.
- `scripts/build-package-pages.js` refuses to build a package page that mentions visas, flights or insurance.
- The blog, social media and WhatsApp agents in `marketing/` are told never to write about them
  (`NOT_OFFERED_NOTE` in `marketing/offer.js`), and airfare-only supplier offers are skipped.
- The old visa pages, the old Bali package (Vietnam and Dubai returned as packages in Dec 2026), `flights-hotels.html` (now `hotels.html`) and the old
  visa and flight blog posts were removed. The Amplify build (`scripts/retired-pages.js`) publishes their old
  addresses as redirects to live pages, so old links and search results still work.
- Everything removed is in the git history, in the commit before "Remove visa, flight and insurance services".

## Design system and shared layout
- `style.css` holds the design tokens (ivory, charcoal, deep teal, muted gold; Gloock headings, Figtree text;
  type scale, spacing, radii) and every component. Fonts are self-hosted in `fonts/` (SIL Open Font License).
- The circular H&H seal (`images/brand/seal.png`, same file as `logo.png`) is the logo in the header and footer.
  Other brand files in `images/brand/` (H&H monogram, app icons, social image, unused wordmark drafts);
  `favicon.svg`, `favicon.ico`, `apple-touch-icon.png` and `site.webmanifest` sit at the site root.
- The header, footer, Call/WhatsApp bar and the icon and font links are written into every page by
  `node scripts/apply-layout.js`. Change them there, run it, then run `node scripts/build-package-pages.js`
  (package pages and blog posts copy their layout from `packages.html`).
- The homepage hero rotates three photos (`images/hero/`, credited on `credits.html`); only the first loads up front.
  `app.js` also runs the reading progress bar, the Back to top button under WhatsApp, and moves the floating
  Call/WhatsApp buttons out of the way while they would cover a form control.
- Package cards and filters live in `app.js`. A package's price basis defaults to "per person, twin sharing"
  (or "land only" for euro tours); set `b` on a package when it differs, e.g. group prices.
- Reviews show on the homepage only from the `REVIEWS` list in `app.js`, and each needs a public link to the
  review on Google, JustDial or Sulekha.
- Destination photos come from Wikimedia Commons under CC licences; every one is credited on `credits.html`.

## 404 page
`404.html` is the branded "page not found" page. On AWS Amplify, set the rewrite rule
`/<*>` → `/404.html` with type **404 (Rewrite)** in **Hosting → Rewrites and redirects**, replacing any rule that
sends unknown addresses to `index.html`.

## Tests
`tests/` holds Playwright smoke tests (navigation, titles and descriptions on every page, icons, search and
filters, package selection, enquiries with a mocked API, 404, mobile contact bar). They run on every branch push
in Chromium, Firefox and WebKit (`.github/workflows/e2e.yml`). Locally: `cd tests && npm ci && npx playwright test`.
Set the `STAGING_ENQUIRY_URL` repository variable to a staging copy of `api/enquiry` to send real test enquiries;
without it, enquiries are mocked and nothing reaches the inbox.
