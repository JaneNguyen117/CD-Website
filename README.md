# CommsDock

Solo engineering practice marketing site.
Built with Astro 7, MDX and vanilla CSS with design tokens.

## Run locally

Use Node.js 22.23.4 to match the Cloudflare Pages build (`.node-version`).

```powershell
npm ci
npm run dev
```

Dev server: http://localhost:4321

See the [security policy](SECURITY.md) and [admin setup and maintenance checklist](docs/security-maintenance.md) for alerts, dependency updates and browser test setup.

### SVG dependency maintenance

SVGO 4.1.0 pulls in older versions of `css-what` and `domutils`. The version-specific npm overrides use `css-what` 8.1 and `css-select` 7, which resolves to `domutils` 4.1.2 in the lockfile. When updating SVGO, try removing the overrides and rerun `npm audit` and `npm test`. The SVG test checks that Astro's optimizer still applies styles to the intended elements.

## Commands

| Command            | Purpose                                |
| ------------------ | -------------------------------------- |
| `npm run dev`      | Start the dev server with HMR          |
| `npm run build`    | Build for production into `./dist`     |
| `npm run preview`  | Preview the production build locally   |
| `npm run check`    | Astro type-check                       |
| `npm test`         | Build and run regression tests        |
| `npm run test:browser` | Check the built site in Chromium, Firefox and WebKit |

## Local analytics review

Run `npm run review` to build the separate `.review/` directory and serve it on loopback. With the server running, use `npm run review:build` to refresh it. Never deploy this directory.

- [Dashboard](http://127.0.0.1:4323/review/) and [test site](http://127.0.0.1:4323/) must use the same browser profile and origin. Open the site from the dashboard to see activity update across tabs. The sample journeys are fictional and kept in memory.
- Each tab session uses a random visit key. A gap of at least 30 minutes starts another visit. This measures visits, not unique people. Reloading a page counts another view. The dashboard itself is excluded.
- Enquiry action rate divides visits with at least one direct email click, draft link click or successful draft copy by all visits. Draft starts and Contact visits are separate signals. Page contribution counts a visit if the action occurs after viewing the page. Several pages may receive credit. No email delivery, qualified lead or sale is inferred.
- The tracker records event type, time, allowlisted page path and link area. Unknown paths become /404/. It does not save field values, mailto URLs, query strings, fragments or referrers. Browser storage is required. Reading the review data removes events older than seven days. Clear review data removes only the review event keys for this origin.
- Standard `npm run build` and `npm run preview` use `dist/` without the dashboard or tracker.

### Offline HubSpot review

Open the [lead queue](http://127.0.0.1:4323/review/leads/) on the review server. Sample enquiries reset on reload. To try your own fictional example, follow **New test enquiry**, enter the problem in the draft, then use **Test HubSpot qualification** and **Save local enquiry**. No email or external request is sent. Copying a draft and clicking an email link do not create leads.

- Email and problem are required. The provisional rule qualifies enquiries with a selected service, setup and timeline. Other enquiries wait for manual review. This checks completeness only. It does not verify a lead, the budget or commercial fit.
- The simulator previews contact lookup by email, contact creation on a miss and associated deal creation on qualification. Existing contacts are left untouched. Identical submissions reuse an enquiry. Adding or changing only the timeline updates that enquiry and any existing deal. A blank timeline preserves the previous value. A different brief for the same email is a new enquiry.
- The **This browser** queue stores the submitted fields and proposed requests in unencrypted local storage until cleared. Use fictional details only. **Clear local CRM** is independent of **Clear analytics**. Analytics count the initial routing decision without the submitted fields. Manual decisions are reflected in the CRM queue.
- Only the review build includes these tools. The request preview uses HubSpot's [Contacts](https://developers.hubspot.com/docs/api-reference/2026-03/crm/objects/contacts/guide), [Deals](https://developers.hubspot.com/docs/api-reference/2026-03/crm/objects/deals/guide) and [association](https://developers.hubspot.com/docs/api-reference/2026-03/crm/associations/associate-records/guide) formats. All IDs are simulated. No HubSpot transport, credentials or account access is configured. A live version would need a server-side integration with account-specific pipeline and stage IDs, authenticated operator access, validation and durable duplicate handling. Do not deploy the review queue.

## Cloudflare hosting

Use `npm ci` to install the locked dependencies, then build with `npm run build`. Publish only `dist/`. Keep `.review/` and the repository root out of the published files.

Before release, check the production branch, preview rules, build command and output directory in the Cloudflare dashboard. These settings are outside this repository. Verify that a missing URL returns HTTP 404 with the custom page and that inner URLs resolve to their trailing-slash versions.

## Alternative EC2 deployment

The optional Nginx configuration serves the static build from `/var/www/commsdock`. The deployment script defaults to the main branch and replaces the web root contents. It is independent of Cloudflare.

First-time server setup after cloning the repo:

```bash
cd ~/commsdock-site
chmod +x scripts/deploy.sh
sudo cp deploy/nginx/commsdock.conf /etc/nginx/sites-available/commsdock
sudo nginx -t
sudo systemctl reload nginx
```

Deploy future updates from the server:

```bash
~/commsdock-site/scripts/deploy.sh
```

The Nginx config makes `https://commsdock.com` canonical and redirects
`www.commsdock.com` to the root domain.

## Project shape

```
src/
  layouts/        BaseLayout — head metadata + JSON-LD wrapper
  components/     SiteHeader, SiteFooter, Hero, StatusTerminal
  pages/          File-based routing (index.astro is the home page)
  styles/         tokens.css (design system) + global.css (reset/base)
public/
  robots.txt      Allows GPTBot, ClaudeBot, PerplexityBot, etc.
  llms.txt        Plain-prose site summary for LLM crawlers
  favicon.svg
design-explorations/
  hero-accent-comparison.html   Earlier accent-color comparison mockup
```

## Design system

All visual tokens live in `src/styles/tokens.css`. Change the accent color globally
by editing `--accent` / `--accent-glow` / `--accent-soft`. Current accent is
electric cyan (`#22d3ee`).
