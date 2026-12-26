# Raft Design site

Static HTML site deployed on Vercel. Merging to main deploys to production.

## Keeping the AI-readable files in sync

When you change content on any page listed in /llms.txt (services, offers, pricing, work, about, contact, FAQ), update /llms.txt, /ai.md and /ja/ai.md in the same commit, keep facts identical across all three, and update their Last updated dates. If a change can't be reflected without a judgment call, flag it in your summary instead of guessing.

## Telling search engines about changes

After a deploy that changes page content, remind Lance to run `node scripts/indexnow.js` with the changed paths (for example `node scripts/indexnow.js /ai.md /about/`). Run it only after the deploy is live, because the script checks that the key file is reachable first. Do not run it without asking, since it submits URLs to external search engines.

## Global brand launch page (any number of languages)

`/services/globalization/` and `/ja/services/globalization/` (plus `/privacy/` and `/ja/privacy/`) are rendered in full by `node build-pages.js`, using the template in `scripts/global-page.js`. This is a different model from the two pages above: there are no hand-authored HTML files with markers.

- Content: `content/global/facts.json` (numbers, URLs, images, the language registry) plus one `content/global/<lang>.json` per language. Every visible string, alt text, form message, JS message, aria-label and structured-data field lives in the language file. The list of languages comes from those files.
- The build fails on a missing or extra key, an empty string, a dash character (em or en dash), or a `[bracket]` placeholder that is not on the allowed list in `scripts/global-page.js`. `node build-pages.js --release` fails on any placeholder at all: run it before merging.
- Typography per language is set in one place, `css/global.css` section 1, with `:lang()` blocks (hyphens, line-break, word-break, line height, tracking, CJK font stacks, quote marks). Layout never fixes a width or height on text.
- Header rule: a language with a `chrome` block in its JSON gets a translated nav and footer (Japanese today). A language without one gets the English nav and footer until the whole site is localized in that language. When the whole site is localized, add `chrome` to that language file.
- The language switch is the same `.lang-switch` used on every other page (styles in `css/home.css`), one button per language in `facts.json`, each with a short `glyph` (A, あ, ...). Only add a language to `facts.json` when its page exists, and give it a `glyph`.
- The form is rendered from the language file; `js/global-form.js` reads its messages from data attributes. The Japanese form shared by `/ja/services/`, `/ja/about/` and the Japanese Trident page is separate (`content/ja/jcta-form.html`, `scripts/build-jcta.js`).
- Adding a language: add `content/global/<lang>.json` (copy `en.json`, translate every value), add its entry to `facts.json` `languages`, add a `:lang()` block to `css/global.css` if it needs one, run `node build-pages.js`, then add the sitemap entries (the `<!--global:start-->` block in `sitemap.xml`), update `llms.txt`, `ai.md` and `ja/ai.md`, and screenshot at 1440, 1024, 768, 390 and 320 wide.
- No terminal (`/ai/`) version exists for these pages.

## Shared content for human and terminal pages

Two pages render from content files, each into four outputs (the EN and JA human pages and their terminal versions):

- AI-Ready Design Systems: `content/design-system.json` → `/design-system/`, `/ja/design-system/`, `/ai/design-system/`, `/ja/ai/design-system/`.
- Design Foundation Sprint: `content/design-foundation.json` → `/design-foundation/`, `/ja/design-foundation/`, `/ai/design-foundation/`, `/ja/ai/design-foundation/`. Prices, the billing split, week numbers and client names live once in `facts`. Marker keys can end in `|format` (for example `@offers.0.price|usd`), which renders the fact through that language's `formats` template, so EN shows `$28,000` and JA shows `28,000米ドル` from the same number. The visible prices, the Service/Offer JSON-LD and the FAQPage JSON-LD are all built from these values, so change a price in the JSON only.

- The JSON holds `facts` (shared by both languages: links, tool names, project names and URLs, pricing status) and `en` / `ja` (headlines, body copy, labels, meta). Layout, styles, animation and components stay hand-authored in the HTML.
- In the human pages, only text between `<!--c:key-->` and `<!--/c-->` markers, attributes tagged `data-c-href` / `data-c-content`, the `<title>`, and the `<!--c:block:…-->` JSON-LD block come from the JSON. Keys starting with `@` read from `facts`.
- The terminal pages are rendered in full by one template in `build-pages.js`, which borrows the styles, scripts, logo, nav, footer and toggle from `/ai/index.html` and `/ja/ai/index.html` (read only, never written). Only the `/ai/` home page uses the animated logo morph; terminal subpages get the static ASCII logo with occasional glitch bursts from `ai/logo-glitch.js` and `ai/logo-glitch.css`, which the template adds. Terminal titles follow `Raft Design: <page name>` on EN (built from `meta.offer_name`, so new pages get it automatically) and `<page>｜Raft Design` on JA (written in `terminal.title`). They carry `noindex`, stay out of `sitemap.xml`, and are not blocked in `robots.txt`.
- After editing `content/*.json`, run `node build-pages.js` and commit the regenerated HTML. `node build-pages.js --check` exits 1 if any output is out of date. Vercel has no build step, so the committed HTML is what ships.
- Never hand-edit text inside markers. The next build overwrites it. Edit the JSON instead. Markup outside the markers can be edited by hand as before.

To add another page: create `content/<page>.json` (copy the shape of `design-foundation.json`; each language needs `meta.offer_name`, `terminal.description`, `terminal.question` and `terminal.source_line`, and JA also needs `terminal.title`), wrap the page's text in markers (keys in document order, same scheme as the design system page), add an entry to `PAGES` in `build-pages.js` with its own terminal render function, add the human/AI toggle to the page pointing at its terminal URL, then run the build and confirm the human page's visible text is unchanged.

`ai.md`, `ja/ai.md` and `llms.txt` are still written by hand (they were part of a 60-day indexing test that started 2026-10-18; the owner ended the test early on 2026-12-11). Later, their per-offer sections could be generated from the same JSON files so facts cannot drift.
