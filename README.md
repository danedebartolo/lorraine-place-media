# Lorraine Place Media — Website

Single-page marketing site for **lorraineplacemedia.com**. Plain HTML, CSS, and JavaScript with no frameworks, no npm dependencies, and no third-party requests. Every font and image is served locally.

```
.
├── netlify.toml                      # Netlify build, headers, functions
├── scripts/netlify-build.mjs         # Decides whether a deploy may be indexed
├── netlify/functions/
│   └── submission-created.mjs        # Runs on every form submission (automation hook)
└── public/                           # ← the website (publish directory)
    ├── index.html                    # All page content
    ├── robots.txt / _headers         # Default: NO indexing (overwritten at build)
    ├── sitemap.xml
    └── assets/
        ├── css/main.css              # Brand system + all sections
        ├── css/showcase.css          # The 7 fictional concept sites + before/after
        ├── js/main.js                # All interactions
        ├── fonts/                    # Self-hosted, SIL Open Font License
        └── img/                      # favicon, touch icon, logo, social share image
```

---

## 1. Run locally

No build is needed. From the project folder:

```bash
cd public && python3 -m http.server 8080
# open http://localhost:8080
```

The inquiry form only submits when the site runs on Netlify. Locally it shows its error state, by design. To test real submissions locally, use the Netlify CLI:

```bash
npm install -g netlify-cli
netlify dev          # serves at http://localhost:8888 with Netlify features
```

## 2. Build for production

There is no compile step. The only "build" is `scripts/netlify-build.mjs`, which Netlify runs automatically. It writes `robots.txt` and `_headers` according to the indexing rules in section 4.

## 3. Deploy to Netlify

1. Push this folder to a Git repository (GitHub, GitLab, or Bitbucket).
2. In Netlify, choose **Add new site → Import an existing project** and select the repo. `netlify.toml` already sets the publish directory (`public`), build command, and functions folder.
3. **Enable form detection:** go to **Site configuration → Forms** and click **Enable form detection**. Netlify turns this off by default on new sites, and the form will not work without it. Then trigger a new deploy.
4. Connect the domain under **Domain management → Add a domain** → `lorraineplacemedia.com`, and follow Netlify's DNS instructions. HTTPS is provisioned automatically.
5. Once the domain works, uncomment the `www` redirect at the bottom of `netlify.toml`.

(Drag-and-drop deploys of the `public/` folder also work for a quick preview. Those skip the build script, so they stay non-indexed.)

## 4. Search engine indexing (off until you approve)

Indexing is **disabled by default** on every deploy. To launch:

1. In Netlify: **Site configuration → Environment variables → Add** `ALLOW_INDEXING` = `true` (scope: Production).
2. Redeploy.

Only production deploys with that variable get a crawlable `robots.txt` (with sitemap). Deploy previews and branch deploys always get `Disallow: /` plus an `X-Robots-Tag: noindex` header.

After launch, submit `https://www.lorraineplacemedia.com/sitemap.xml` in Google Search Console.

## 5. The inquiry form

- Netlify Forms, form name **`request-information`**. Submissions appear under **Forms** in Netlify.
- Fields: `full_name`, `business_name`, `email`, `phone`, `website_url`, `business_location`, `services` (multi-select), `services_summary` (comma-joined copy of the selections, filled in by JavaScript), `message`, `lead_source`.
- Spam protection: a honeypot field (`company_website_confirm`) plus Netlify's built-in spam filtering. For more protection you can enable Netlify's reCAPTCHA. That requires adding `data-netlify-recaptcha="true"` and a `<div data-netlify-recaptcha="true"></div>` to the form, and updating the CSP in `netlify.toml` to allow Google's reCAPTCHA domains.
- The success message only appears after Netlify confirms the submission (HTTP 2xx). Failures show an error and keep what the visitor typed.
- **Email notifications:** in Netlify go to **Forms → Form notifications → Add notification → Email notification** and enter the inbox that should receive leads. No email address is hardcoded anywhere in this project.

### CTA preselection

Any link with `data-service="…"` scrolls to the form and checks the matching service. Values: `website-redesign`, `new-website`, `website-management`, `business-automation`, `google-ads`, `digital-advertising`, `multiple-services`, `not-sure`.

## 6. Connecting future automations

`netlify/functions/submission-created.mjs` runs automatically after every verified submission. Out of the box it **only logs** a routing decision. It sends nothing.

To activate it, add environment variables in Netlify:

| Variable | Purpose |
|---|---|
| `LEAD_WEBHOOK_URL` | Where each lead is POSTed as JSON, e.g. a Zapier or Make "Catch Hook" URL. From there you can send customer confirmation emails, internal notifications, CRM records, etc. |
| `ROUTE_WEBSITES`, `ROUTE_MANAGEMENT`, `ROUTE_AUTOMATION`, `ROUTE_ADVERTISING` | Optional. An address or ID for whoever owns each service line. Included in the payload as `route_targets` so your automation tool can route the lead. |

The JSON payload includes the contact details, services, message, source, timestamp, and `routed_to` (one or more of `websites`, `management`, `automation`, `advertising`, or `general`).

Note: before sending automated customer confirmation emails or texts, make sure the messaging follows applicable consent rules (transactional confirmations are generally fine; marketing or SMS follow-ups need separate consent).

## 7. Updating content

Everything lives in `public/index.html`, organized by commented section blocks (`<!-- ============ SERVICES ============ -->` and so on).

- **Copy:** edit the text directly in `index.html`.
- **FAQs:** each question is one `<div class="acc">` block inside its category panel (`#fqp-general`, `#fqp-websites`, …). Copy an existing block to add one. IDs and search indexing are generated automatically.
- **Colors and fonts:** the tokens at the top of `assets/css/main.css` (`--forest`, `--brass`, `--ivory`, …).
- **Showcase concepts:** markup is in the `SHOWCASE` section, styles in `assets/css/showcase.css`. Each concept is a `.cx-<name>` block plus a matching tab button with `data-concept="<name>"`. Preview URLs are set in `main.js` (`urls` object).
- **Social share image:** `assets/img/og-image.png` (1200×630).

After editing, commit and push. Netlify redeploys automatically.

## 8. Items to complete before launch

- [ ] **Enable form detection** in Netlify (section 3, step 3), then redeploy.
- [ ] **Form notification email:** set the inbox that receives inquiries (section 5).
- [ ] **Connect the domain** and uncomment the www redirect.
- [ ] **Review the privacy notice** (the dialog at the bottom of `index.html` plus the short notice next to the form). It states that inquiry data isn't sold, isn't used for marketing, is stored by the hosting provider, and that the site uses no analytics or advertising cookies. Confirm these match your actual practices, and update them if you add analytics or a CRM.
- [ ] **Review FAQ statements about your policies.** Answers were written so they don't invent commitments, but confirm you agree with them. In particular: the ad budget is "typically" separate from the management fee; you "generally recommend" ad accounts be held in the client's name; ownership is "spelled out in writing" before work begins; redesigns are built separately and switched over after approval; and most work can be done remotely for businesses outside New Jersey.
- [ ] **Structured data:** only verified facts are included (name, URL, logo, description). Add a phone number, email, or service area to the JSON-LD in `<head>` once you want them public. Don't add a residential address.
- [ ] **Turn on indexing** with `ALLOW_INDEXING=true` (section 4) once approved.
- [ ] **Optional:** add `LEAD_WEBHOOK_URL` to start forwarding leads to your automation tool.

## 9. Content integrity notes

- The seven showcase websites and the before/after company are **fictional concepts**, labeled as such on the page and in each concept's footer. Phone numbers use the reserved 555-01xx range, and URLs use the reserved `.example` domain.
- Automation and journey demos are **simulations**. They never send data, store input, or make network requests.
- The site contains no testimonials, statistics, client counts, awards, pricing, or performance guarantees.

## 10. Quality checks performed

Tested in Chromium at 1440px, 820px, and 390px: no horizontal overflow, no console errors, no broken anchors or duplicate IDs. Also tested: the mobile menu, service preselection from every CTA type, form validation, the form error state, FAQ tabs, accordion, and search, showcase switching, filtering, device toggle, and expand/Esc, all five automation simulations, the journey player, the before/after slider, the privacy dialog, and hiding the sticky mobile CTA near the form. The site respects `prefers-reduced-motion`, and interactive components support keyboard use (tabs with arrow keys, radio group, range slider, accordion buttons, dialog).

## Font licenses

Manrope, Instrument Serif, JetBrains Mono, Archivo, DM Serif Display, and Bricolage Grotesque are licensed under the SIL Open Font License 1.1 (sourced via Fontsource), which permits self-hosting and commercial use.
