# TextForge: product strategy and implementation roadmap

Dec 20, 2026 · @alien

## Executive summary

TextForge can win a defensible niche as the text expander people can audit: free and unlimited, local-first, open source and secure by design. It will not out-feature Text Blaze, which reports over 700,000 users and a 4.9 Chrome Web Store rating. It competes on trust, easy switching, and a few capabilities the incumbents gate behind paywalls or leave out.

**Why installs are near zero today.** Five causes, all fixable:

- A new publisher account with no reviews, and a trust warning for users who run Chrome’s Enhanced protection.
- A listing that does not say why anyone should switch.
- A free tier (10 snippets in the README) that is weaker than Text Blaze (20) and TextExpander (unlimited saved).
- No way to import an existing snippet library.
- A README that promises teams, payments and a backend the product does not have, which hurts credibility.

**The bet.** Three pillars:

1. **Trust.** Nothing leaves the device by default, permissions are minimal, builds are public and reproducible, and a privacy ledger lets users verify it.
2. **Zero-friction switching.** One-click import from Text Blaze, TextExpander, Espanso and CSV, plus a published compatibility matrix for the sites people use most.
3. **A generous free core with modern capabilities.** HTML snippets, forms and logic, encrypted secret snippets, AI with the user’s own key and automatic redaction of personal data, developer commands, and shareable snippet packs.

**Plan.** Five phases, assuming one developer at 10 to 15 hours a week.

| Phase | Weeks | Outcome |
| --- | --- | --- |
| 0. Foundation and trust | 1-3 | Clean repo, minimal permissions, rebuilt store listings in three stores, validated gaps *(Tech, Chrome Web Store & Firefox Add-ons published; Edge & interviews remaining)* |
| 1. Reliable core | 4-10 | Imports, forms, logic, site adapters, compatibility matrix *(Phase 1 engineering implemented on master: Forms, Safe Logic & Math, Clipboard/Selection, Fuzzy Search/Bulk/Trash, Top-10 Site Adapters & Matrix; real-site E2E/beta next)* |
| 2. Differentiators | 11-20 | HTML snippets, privacy ledger, secret vault, free sync, AI, developer pack, packs |
| 3. Growth and community | 4-30, in parallel | Landing page, docs, launches, reviews, contributors *(GitHub Pages live)* |
| 4. Revenue | After the gate, about month 8-10 | Paid managed sync, team libraries and managed AI; the local core stays free |

## Implementation status & next priorities (Dec 21, 2026)

- **Shipped (`v1.0.1`–`v1.0.2`):** Open-source Apache-2.0 repo (`SECURITY.md`, `CONTRIBUTING.md` + DCO, CodeQL, gitleaks, provenance attestations), minimal permissions (`optional_host_permissions`, `activeTab`, `scripting`, `connect-src 'none'`, `style-src 'self'`), unlimited local snippets, GitHub Pages site (`docs/site/`), **Chrome Web Store published** (`ojajgfhbjflihoecfogeheppmndaimmm`), **Firefox Add-ons published** (`textforge-local-text-expander`), core expansion engine + 1-key `Ctrl+Z` undo + case modes + multi-line `contentEditable` (`A1`), Quick Command Palette (`A3`), core dynamic placeholders (`A4`: date offsets, cursor, page title/URL, random, nested snippets, variables), multi-format import/export (`A7`: JSON, Text Blaze JSON, CSV, Espanso YAML), per-site rules (`A8`/`B1`), sensitive-field guard (`B2`), local stats (`A9`), and 30-day backup reminders (`A10`).
- **Remaining Phase 0 owner actions:** Submit `v1.0.2` package to Microsoft Edge Add-ons, run the 10-snippet / 10-site teardown, and complete the 10 user interviews to lock the launch persona.
- **Phase 1 engineering implemented (next release `v1.1.0`):**
  1. `{{clipboard}}` and `{{selection}}` runtime placeholders (`A4`) + optional `clipboardRead` grant UI in Settings.
  2. Interactive Snippet Forms (`{{form:...}}`) with Shadow-DOM modal (`FormModal.ts`), remembered values (`FormMemory.ts`), and zero inline styles (`A5`).
  3. Safe Logic & Math (`if`/`elseif`/`else`, `repeat`, arithmetic, string/math builtins) via CSP-safe recursive-descent parser with zero `eval` (`SafeTemplateEvaluator.ts`, `A6`).
  4. Library upgrades (`A2`, `A7`): deterministic fuzzy search (`FuzzySearch.ts`), bulk edit, soft-delete Trash/Restore, duplicate detection, and Espanso YAML export.
  5. Top-10 Site Adapters (`SiteAdapters.ts`), CSP/accessibility static tests, and published [Compatibility Matrix](docs/compatibility/matrix.md) (`B3`, `B14`).
- **Remaining Phase 1 / Parallel Growth exit gate:** Live browser E2E smoke pass on the 10 target sites, recruit 50 beta users (~20 WAU), and collect ≥10 store reviews averaging ≥4.5★.

**Revenue later.** Open core: the extension is Apache-2.0 and every shipped feature stays free. Revenue comes from hosted services that cost money to run: encrypted cloud sync, team libraries with admin controls, and managed AI credits.

## Product principles

Six principles decide every feature and trade-off. Each has a test so it stays honest.

| Principle | What it means in decisions | How we test it |
| --- | --- | --- |
| Simple | Defaults work with no setup. Advanced features stay hidden until used. No more than three settings screens. | Median time from install to first expansion under 60 seconds with five first-time users |
| Productive | Every feature saves keystrokes or clicks compared with doing it by hand. Switching costs nothing because import is built in. | A local time-saved counter; a 200-snippet import finishes in under a minute |
| Secure and private | No network access in the default build. Minimal permissions. Sensitive fields never expand. HTML is sanitized. | The privacy ledger shows zero requests; CI fails if the default manifest requests broad host access |
| Easy to navigate | Keyboard-first, accessible, correct for right-to-left and non-Latin typing, one consistent interface. | Full keyboard pass; no critical accessibility violations in automated checks; UI available in five languages |
| Reliable | An expansion either works or fails visibly with a reason. No silent misses. | Public compatibility matrix run in CI against the top sites |
| Open now, revenue later | Apache-2.0 core, open data format, no lock-in. Paid plans only for hosted services with running costs. | A published “free forever” list; no shipped feature ever moves behind a paywall |

The last row matters commercially. Reviewers of Text Blaze complain that advanced snippets sit behind Pro. A written promise that shipped free features stay free is a differentiator that costs nothing to keep.

## Market and competitor analysis

The incumbents are strong on dynamic snippets and teams, and weak on openness, free-tier generosity and auditability. Figures below come from the vendors’ own pages and comparison articles as of December 2026; several are competitor-written, so Phase 0 includes a hands-on check of each claim.

| Product | Platforms | Free tier | Paid | Strengths | Gaps we can use |
| --- | --- | --- | --- | --- | --- |
| [Text Blaze](https://blaze.today/plans/) | Chrome, Edge, Windows, Mac; no iPhone or Android keyboard app | Up to 20 active snippets; forms and other Pro features capped at 5 uses a day ([per TextExpander](https://textexpander.com/blog/text-blaze-vs-textexpander)) | Pro $2.99 a month billed yearly; Business $6.99 per user | Forms, formulas, if/then rules, repeat, autopilot, API calls, page data, command packs, marketplace, usage stats; over 700,000 users and a 4.9 rating (vendor claim) | Closed source; tables, images and if/then rules are paid; some features Chrome-only |
| [TextExpander](https://textexpander.com/vs/text-blaze) | Mac, Windows, Chrome, iPhone, iPad | Unlimited saved snippets, 5 active at a time; sharing with up to 5 teammates | Pro $5 per user a month; Business $10 per user | Mobile apps, AI recommended snippets, JavaScript and shell snippets, SOC 2, HIPAA with a BAA, admin approval workflows | Closed source; only 5 active snippets free; paid plans cost roughly double Text Blaze |
| [Espanso](https://textexpander.com/blog/best-espanso-alternatives) | Windows, Mac, Linux | Free and open source | None | Rust, fast, scriptable, system-wide | Configuration is YAML; no browser extension; not friendly to non-technical users |
| [Magical](https://blaze.today/blog/text-blaze-vs-magical/) | Chrome, Edge | Free for individuals | Reported at $6.50 to $12 a month (competitor-reported) | AI-centred workflows and data transfer | AI-first rather than expansion-first; closed |
| [Auto Text Expander](https://textexpander.com/blog/free-text-expander) | Chrome | Free | None | Simple abbreviations | Open-source original last updated in 2021; now owned by Magical |

**Where the gaps are**

- **Paywalled dynamic content.** Text Blaze charges for tables, images and if/then rules; a reviewer on [G2](https://g2.com/products/text-blaze/reviews?page=3) calls Pro expensive. TextForge can give these away because they run locally and cost nothing to serve.
- **No auditable option in the browser.** Espanso is open but desktop-only and YAML-driven. Every browser-native leader is closed source, so users cannot check what happens to text they type, which can include client data and credentials.
- **Tight free caps.** 20 active snippets on one side, 5 active on the other. Unlimited local snippets is a clear, checkable promise.
- **Mobile.** Text Blaze has no mobile keyboard app. Firefox for Android supports extensions, so a cross-browser TextForge reaches phones at no extra build cost (to be verified in Phase 2).
- **Reliability.** One G2 reviewer reports shortcuts that sometimes do not fire. It is a single anecdote, but reliability is the thing users judge first, so a public compatibility matrix is worth building.

**What the incumbents already do well.** Forms, formulas, repeat blocks, usage statistics, API calls and shared libraries are standard. TextForge must reach parity on these in Phase 1 before it can claim to be a replacement.

## Target customer and positioning

The launch customer is anyone who types the same replies all day in a browser and cares where that text goes: developers, IT staff, support agents, recruiters and sales reps. This is a hypothesis to confirm with ten interviews in Phase 0.

| Segment | Job to be done | Why they pick TextForge | Features that matter | Main risk |
| --- | --- | --- | --- | --- |
| Developers and IT | Paste commands, ticket and review replies, boilerplate code | Open source, scriptable, library kept in Git | Regex triggers, sandboxed formulas, Markdown, Gist or Git sync, packs | Small willingness to pay; high expectations on quality |
| Support and sales agents | Canned replies in helpdesks, CRMs and email | Free and unlimited, forms and HTML free | Forms, rich HTML, per-site snippet sets, packs, palette | Teams will want shared libraries and admin (Phase 4) |
| Freelancers and small businesses, including Urdu and Arabic users | Quick replies in several languages, often on WhatsApp Web | Correct right-to-left and IME handling, free, simple | RTL support, language packs, palette, per-site sets | WhatsApp Web changes its page structure often; test early |
| Privacy-sensitive professionals (legal, health, finance) | Reuse text that contains client details | Local-only, encrypted secret snippets, visible network ledger | Vault, privacy ledger, sensitive-field protection | Compliance expectations; TextForge must make no HIPAA or SOC 2 claims it cannot back |

**Recommendation.** Lead the launch with developers and support agents. Treat the regional segment as a validated bet after the interviews, and let the ledger and vault serve the fourth segment as a trust bonus rather than a separate product.

**Positioning statement.** For people who type the same things all day, TextForge is the free text expander you can audit. It offers unlimited snippets, keeps your text on your device unless you choose otherwise, and imports your library in one click. Unlike Text Blaze and TextExpander, it is open source and does not put dynamic snippets behind a paywall.

**Proof points to show on the listing and landing page**

1. Unlimited snippets, free forever, with the list of free features published.
2. A privacy ledger that shows zero network requests in the default build.
3. Import from Text Blaze, TextExpander, Espanso and CSV in one click.
4. A public compatibility matrix and public source code.

Working taglines to test: “Type less. Trust more.” and “The text expander you can read.”

## Feature catalogue

TextForge needs 11 parity features to be a credible replacement and 18 differentiators to give people a reason to switch. Every item below can be built with free, permissively licensed tools. “HTML” appears twice in this plan: HTML snippets (rich content, below) and a public HTML landing page and docs site (section 10).

### A. Parity features (Phase 1, plus one in Phase 2)

| # | Feature | What the customer gets | Free build approach | Phase |
| --- | --- | --- | --- | --- |
| A1 | Trigger engine | Expansion by prefix, word boundary or immediately; case propagation; undo with one key; never fires mid-composition | Pure TypeScript library with unit tests; listen to `beforeinput` and composition events; ignore untrusted events | 1 |
| A2 | Library management | Folders, tags, fuzzy search, bulk edit, duplicate detection, trash and restore | IndexedDB through Dexie (Apache-2.0); Fuse.js (Apache-2.0) for search | 1 |
| A3 | Command palette | Search and insert any snippet from a hotkey in any field | Shadow-DOM overlay in a content script; hotkey through the extension commands API | 1 |
| A4 | Placeholders | Date with offsets (“in 2 weeks”), cursor position, clipboard, selection, page title and URL, counters, nested snippets | Small tokenizer and renderer; no `eval` | 1 |
| A5 | Forms | Text, multi-line, dropdown, checkbox and date fields that appear when a snippet runs; last values remembered | Shadow-DOM dialog driven by a field schema stored in the snippet | 1 |
| A6 | Logic and math | If/else, repeat blocks, arithmetic and text functions | Hand-written expression parser (no `eval`); property-based tests | 1 |
| A7 | Import and export | Bring a library from Text Blaze, TextExpander (CSV), Espanso (YAML), CSV or JSON; export the same | js-yaml (MIT) and a CSV parser; fixtures from real exports | 1 |
| A8 | Per-site rules | Turn expansion on or off per site; show only relevant snippet sets per domain | Rules table in storage; matches resolved in the content script | 1 |
| A9 | Time-saved statistics | Local counters for expansions and estimated time saved | Aggregated counters in storage; nothing leaves the device | 1 |
| A10 | Backup and restore | One-click JSON export and a monthly reminder | Blob download and `chrome.alarms` | 1 |
| A11 | Rich content | Formatting, tables and images in snippets | Delivered through HTML snippets (section C) | 2 |

### B. Differentiators: what others lack, gate or do poorly

Competitor gap claims marked “typically” are to be confirmed in the Phase 0 teardown.

| # | Feature | Why a customer wants it | Free build approach | Phase |
| --- | --- | --- | --- | --- |
| B1 | Optional per-site permissions | Expanders typically ask for access to every site. TextForge asks per site, with a one-click starter list for common sites. Less exposure and an easier store review | `optional_host_permissions` requested at runtime | 1 |
| B2 | Sensitive-field protection | Snippets never expand in password, card-number or one-time-code fields, and confirm before inserting on unknown domains | Field checks on `type` and `autocomplete` attributes; domain allow list | 1 |
| B3 | Public compatibility matrix | Proof that it works on the sites people use, with failures visible | Playwright tests against fixtures and real-site smoke tests in GitHub Actions; results published to a Markdown table | 1 |
| B4 | Privacy ledger and no-network build | A panel that lists every outbound request by feature. The default build ships with no network access | One network gateway module that logs; Content Security Policy that blocks other connections; a lint rule enforcing the gateway | 2 |
| B5 | Encrypted secret vault | API keys, bank details and addresses stored encrypted; inserted only on explicit action, never by automatic trigger; auto-locks | WebCrypto AES-GCM; key from a passphrase using Argon2id (hash-wasm, MIT) | 2 |
| B6 | AI actions with redaction | Rewrite, shorten or translate selected text. Emails, phone numbers and card numbers are masked before anything goes to a cloud model; a preview shows the result before insertion | Providers: Chrome’s built-in on-device AI if available, Ollama on localhost, or the user’s own API key; regex and checksum-based redaction | 2 |
| B7 | Developer pack | Regex triggers with capture groups, sandboxed JavaScript formulas, generators (UUID, hashes, Base64, timestamp conversion, lorem), Markdown to HTML | QuickJS compiled to WebAssembly (MIT) in a sandboxed page with no network | 2 |
| B8 | Open library format | The library is plain files (Markdown with YAML front matter) that can live in Git, a Gist, WebDAV or Drive. No lock-in | Documented schema; sync adapters; GitHub Gist API with a personal token | 2 |
| B9 | Free sync | Same library on several browsers and machines | `chrome.storage.sync` for small libraries (about 100 KB total), Google Drive `appDataFolder` through `chrome.identity`, or Gist | 2 |
| B10 | Espanso bridge | Export the library to Espanso YAML so the same snippets work in desktop apps | Exporter plus a documented import path | 2 |
| B11 | Signed snippet packs | Install a pack (support replies, recruiting, developer, teaching) with a preview, and know who published it | Ed25519 signatures (tweetnacl, public domain); packs hosted in a GitHub repository served by GitHub Pages | 2 |
| B12 | Data commands with consent | Look up a value from Google Sheets, or call a webhook, with a prompt the first time each domain is used | Sheets API and plain `fetch` through the gateway; per-domain approval stored locally and logged in the ledger | 2 |
| B13 | Right-to-left and multilingual correctness | Urdu, Arabic and Hebrew expand with correct direction and caret; triggers work on typed text so any keyboard layout works; interface in five languages | Direction handling in the inserter; `chrome.i18n`; tests with real IME input | 2 |
| B14 | Accessibility | Full keyboard use, screen-reader labels, reduced motion, high contrast | axe-core in tests; manual screen-reader pass | 1-2 |
| B15 | Undo and preview | Reverse any expansion with one key; preview dynamic or AI output before it is inserted | Keep the pre-expansion range in memory; preview in the palette overlay | 1-2 |
| B16 | Local suggestions | “You typed this sentence six times. Save it as a snippet?” Opt-in; only hashed counts are kept until the user accepts | Rolling hashes in memory; no raw text stored without consent | 2 (stretch) |
| B17 | Mobile reach | Same extension on Firefox for Android, with no separate app | Build the Firefox target; test on Android | 2 |
| B18 | Limited page actions (optional) | Simple key sequences such as Tab or Enter after insertion | Whitelisted key sequences only; no arbitrary clicking | 3 (optional) |

### C. HTML snippets

HTML snippets deliver rich content for free: formatting, links, tables, images, signatures and layouts. Text Blaze places tables and images in its Pro plan.

| Area | Decision |
| --- | --- |
| Content types | Each snippet is plain text, rich HTML or Markdown. The plain-text version is always stored as a fallback |
| Editor | A visual editor with an HTML source view. Tiptap (MIT) over ProseMirror, or Lexical (MIT); Markdown shortcuts for developers |
| Sanitizing | Every HTML snippet passes through DOMPurify before storage and again before insertion. Scripts, event handlers, forms and iframes are removed |
| Remote content | Remote images and fonts are off by default, which also blocks tracking pixels. Images are embedded as data URIs with a size limit, or stored locally |
| Insert into inputs and textareas | Insert the plain-text fallback, keeping line breaks |
| Insert into rich editors (Gmail, Outlook on the web, Slack, Notion) | Dispatch a synthetic paste carrying `text/html` and `text/plain`; fall back to `insertHTML` and then to Range operations |
| Editors that block insertion (Google Docs, canvas editors) | Copy the rich content to the clipboard from the palette and tell the user to paste |
| Dynamic content | Placeholders, forms and logic work inside HTML; values are escaped before insertion so a form entry cannot inject markup |
| Testing | A fixture page per target editor in the compatibility matrix, run in Playwright |

## Security and trust architecture

The default build makes no network request, asks for no site access until the user grants it, and ships releases anyone can verify. This is also the best long-term answer to the Enhanced Safe Browsing warning, because that warning reflects publisher history rather than code quality, and a transparent, minimal extension earns reviews and history faster.

### Threat model

| Threat | Example | Control |
| --- | --- | --- |
| A web page tries to read the snippet library | Hostile script probes the page for extension data | Library lives in extension storage, never in the page; the content script runs in an isolated world and injects only the text being inserted |
| A page fakes keystrokes to trigger expansion | Script dispatches synthetic input events to force a secret snippet out | Act only on trusted events; secret snippets never expand from an automatic trigger |
| Script injection through HTML snippets | An imported pack contains `<script>` or an inline handler | DOMPurify on save and again before insertion; extension pages run under a strict Content Security Policy with no remote code |
| Form input injects markup | A value typed into a form field contains HTML | Escape all form and variable values before insertion |
| Data leaves the device | A feature quietly calls a server | One network gateway, a Content Security Policy that blocks other connections, a lint rule, and the privacy ledger |
| Tampered snippet pack | A shared pack is modified in transit | Ed25519 signatures; unsigned packs show a warning and a full preview |
| Stolen laptop or profile | Someone opens the browser profile and reads stored snippets | Secret vault encrypted with a passphrase; optional encrypted exports |
| Malicious dependency | A compromised package update | Lockfile, pinned versions, Dependabot, few dependencies, review of every dependency added |
| Hijacked store account | Attacker publishes a bad update | Hardware-key two-factor on GitHub, Chrome Web Store and Edge; verified uploads in the Chrome Web Store |
| Abuse of data commands | A shared snippet posts typed data to an attacker’s server | Per-domain approval prompt, logged in the ledger; packs that use data commands are flagged before install |

### Permission plan

| Permission | Used for | When requested |
| --- | --- | --- |
| `storage` | Settings and library | At install |
| `activeTab` and `scripting` | Expansion and palette on the current tab | At install |
| `commands` | Palette hotkey | At install |
| Site access (`optional_host_permissions`) | Expansion on a given site | When the user enables a site, or applies the starter list |
| `clipboardRead` (optional) | `{clipboard}` placeholder | First time a snippet uses it |
| `identity` (optional) | Google Drive sync | When the user turns on Drive sync |
| `alarms` | Backup reminder | At install |

The manifest has no all-sites host permission and no remotely hosted code. A CI check fails the build if either appears.

### Trust signals and the Enhanced Safe Browsing warning

- The warning appears only for users who turned on Enhanced protection, and Chrome documents that it relates to the publisher’s track record. New publishers typically wait a few months.
- It cannot be removed on request. Moving the extension to another account or publisher can bring it back, so keep one publisher account for the product’s life.
- What can be controlled: a clean policy record, minimal and justified permissions, an honest listing, a privacy policy URL, the open-source repository linked from the listing, and real reviews from real users.
- Add a short note on the install page explaining that the warning is a new-publisher notice and pointing to the public source and release checksums.
- Publish to Edge Add-ons and Firefox Add-ons as well; they have their own review processes and audiences.

### Release and supply-chain security

1. Lockfile committed, versions pinned, Dependabot on, a short list of approved dependencies.
2. CodeQL, Semgrep and gitleaks in CI.
3. Release builds made by GitHub Actions with build-provenance attestation; the SHA-256 of each release zip published in the release notes.
4. A documented build so anyone can rebuild from the tag and compare the result with the store package.
5. Branch protection with required status checks and signed commits.
6. A `SECURITY.md` and GitHub private vulnerability reporting. Targets: acknowledge within seven days and fix critical issues within thirty.

### Privacy commitments

- No telemetry in the first releases. Usage is measured through the store dashboards.
- Any later analytics are opt-in, aggregate and documented field by field.
- Everything is stored locally unless the user turns on a sync target.
- A plain-language privacy policy, hosted on the project site, that matches the manifest.
- Export and delete everything with one click.
- No claims of HIPAA, SOC 2 or similar compliance until they are independently true.

## Free technology stack and integrations

Every component below is free to use, and the whole product can be built and run at close to zero cost. The only unavoidable spend is an optional domain name; the one-time Chrome Web Store registration fee is already paid.

| Layer | Choice | License or cost | Note |
| --- | --- | --- | --- |
| Language and UI | TypeScript with React (or Preact for a smaller bundle) | MIT | Matches the existing code |
| Build and cross-browser | WXT, or the current webpack setup | MIT | Decide in Phase 0: WXT gives Chrome, Edge and Firefox builds, hot reload and store upload helpers |
| Content UI | Shadow DOM overlays | Built in | Keeps page styles from leaking into the palette and forms |
| Library storage | IndexedDB through Dexie; settings in `chrome.storage.local` | Apache-2.0 | Versioned schema with migrations from day one |
| Search | Fuse.js | Apache-2.0 | Fuzzy search in the palette and manager |
| Rich editor | Tiptap | MIT | HTML and Markdown snippets |
| HTML sanitizing | DOMPurify | Apache-2.0 or MPL-2.0 | Runs on save and before insertion |
| Encryption | WebCrypto, with hash-wasm for Argon2id | Built in; MIT | Vault and encrypted exports |
| Formula sandbox | QuickJS compiled to WebAssembly | MIT | Developer formulas without `eval` or network |
| Import and export | js-yaml, Papa Parse | MIT | Espanso and CSV formats |
| Pack signatures | tweetnacl | Public domain | Ed25519 |
| Unit and end-to-end tests | Vitest, Playwright | MIT; Apache-2.0 | Playwright drives a real browser with the extension loaded |
| Accessibility checks | axe-core | MPL-2.0 | Run inside Playwright |
| CI, security scanning, releases | GitHub Actions, CodeQL, Dependabot | Free for public repositories | Includes build-provenance attestation |
| Store publishing | chrome-webstore-upload-cli, web-ext | Open source | Automated uploads from CI |
| Site, docs, pack registry | GitHub Pages with VitePress | Free | Landing page, privacy policy, documentation, signed packs |
| Translations | `chrome.i18n`; Crowdin or Weblate | Free tiers for open-source projects | Confirm eligibility when applying |
| Landing-page analytics | GoatCounter | Free for non-commercial use | Cookie-free; extension itself has no analytics |
| Community | GitHub Issues and Discussions | Free | Add chat later if needed |

### Integrations that cost nothing

| Integration | What it enables | Notes |
| --- | --- | --- |
| `chrome.storage.sync` | Small-library sync across browsers | Roughly 100 KB total and 8 KB per item; good for settings and small libraries |
| Google Drive `appDataFolder` | Full-library sync in a hidden app folder | Needs Google sign-in through `chrome.identity` and an OAuth consent screen |
| GitHub Gist or a Git repository | Developer-friendly sync and version history | Personal access token stored in the vault |
| WebDAV | Self-hosted sync | Works with Nextcloud and similar |
| Google Sheets API | Look up values from a spreadsheet inside a snippet | Free quota; OAuth through `chrome.identity` |
| Webhooks to Zapier, Make or n8n | Send a snippet’s result to other tools | Free plans of those services apply |
| Chrome built-in AI | On-device rewriting and summarizing | Availability and limits vary by Chrome version; verify before building |
| Ollama on localhost | Fully local AI | Runs on the user’s own machine |
| User’s own API key | Cloud models without a TextForge server | Key kept in the vault; requests go through the ledger |
| Espanso export | System-wide use on desktop | Covers the desktop gap without building an app |
| Firefox for Android | Mobile reach | Same codebase; requires testing on a device |

## Phased roadmap

Five phases, each ending in a gate with measurable criteria. A phase does not start its successor’s features until its gate is met, except Phase 3, which runs alongside the others. Week numbers assume one developer at 10 to 15 hours a week; scale them to the time actually available. Gate targets are planning assumptions, to be revised after Phase 0.

*Diagram: Revenue waits for the growth gate; the free core is built first (roadmap · 4 sequential phases, 1 parallel track, 4 gates)*

Phases 0 to 2 run in order, each closed by a gate; growth runs alongside, and its gate unlocks revenue.

### Phase 0: Foundation and trust (weeks 1-3)

Goal: make the project credible and findable, and confirm where the gaps really are.

1. **Teardown.** Install Text Blaze, TextExpander, Magical and Espanso. Build the same ten snippets in each and run them on ten target sites. Record failures, setup time and permissions requested. This validates or corrects every competitor claim in this document.
2. **User interviews.** Talk to ten people from the target segments. Record what they use now, what they pay for, and what made them switch before. Decide the launch persona in writing.
3. **Repository hygiene.** Add LICENSE (Apache-2.0), rewrite the README to about 60 lines, delete stale documents, fix leftover names, add `SECURITY.md`, `CONTRIBUTING.md` with a Developer Certificate of Origin sign-off, and issue templates. Add CI for build, lint, tests, CodeQL, gitleaks and Dependabot.
4. **Permission audit.** Reduce the manifest to the permission plan in section 6. Write the privacy policy and publish it on GitHub Pages.
5. **Architecture decisions.** Choose WXT or webpack; define a versioned snippet schema with migrations; draft the open library format.
6. **Listings.** Rewrite the Chrome listing with a keyword-rich title, a 30-second demo, four or five real screenshots and an honest description. Submit to Edge Add-ons and Firefox Add-ons.
7. **Free tier.** Remove the 10-snippet limit. Publish the “free forever” list.

**Exit gate:** listed in three stores; CI green; no all-sites permission in the default manifest; ten interviews done and persona decided; teardown report written.

### Phase 1: Reliable core (weeks 4-10)

Goal: a Text Blaze user can switch in minutes and nothing breaks.

1. Rebuild the trigger engine as a tested library (A1), including composition-safe input and undo.
2. Build site adapters and the Playwright compatibility matrix (B3) for plain fields, Gmail, Outlook on the web, Slack, LinkedIn, WhatsApp Web, Notion, Jira and one helpdesk.
3. Library management, tags and fuzzy search (A2); command palette (A3).
4. Placeholders, forms and logic (A4, A5, A6).
5. Importers and exporters (A7) with fixtures taken from real exports.
6. Per-site rules and optional permissions (A8, B1); sensitive-field protection (B2).
7. Local statistics and backup (A9, A10); undo (B15); accessibility pass (B14).
8. Recruit 50 beta users from the interviews and communities; ship fortnightly.

**Exit gate:** a 200-snippet import finishes in under a minute with no manual fixes for plain-text snippets; every scenario passes on all ten sites in CI; 50 beta users with at least 20 weekly active; at least 10 store reviews averaging 4.5 or higher.

### Phase 2: Differentiators (weeks 11-20)

Goal: give people reasons to stay and to tell others.

1. HTML snippets with the editor, sanitizer and per-target insertion (section 5C, A11).
2. Privacy ledger and the no-network build (B4); secret vault (B5).
3. Free sync: storage sync, Drive and Gist (B9); open library format (B8).
4. AI actions with redaction (B6).
5. Developer pack (B7) and data commands (B12).
6. Snippet packs: signing, registry, ten starter packs (B11); Espanso bridge (B10).
7. Right-to-left, multilingual and interface translations (B13); Firefox for Android test (B17).
8. Suggestions (B16) if time allows.
9. Security review of the vault, the HTML pipeline and data commands using the checklist in section 6, plus one outside reviewer from the community.

**Exit gate:** each feature documented with a short demo; security review done and findings fixed; 300 weekly active users; rating 4.5 or higher; five signed packs published; Firefox listing live.

### Phase 3: Growth and community (weeks 4-30, in parallel)

Goal: turn a good product into a visible one. Detail in section 10.

1. Landing page and documentation site on GitHub Pages.
2. Launch sequence: a quiet beta in Phase 1, public launch at the end of Phase 2.
3. Comparison and migration pages; pack gallery pages for search traffic.
4. A single, policy-compliant review prompt after a user’s fiftieth successful expansion.
5. Contributor onboarding: good-first-issue labels, adapter guide, pack guide.

**Exit gate:** 1,000 weekly active users; ten external contributors or pack authors; rating 4.5 or higher.

### Phase 4: Revenue (after the gate, about month 8 to 10)

Goal: charge for hosted services only, without touching the free core.

1. Confirm demand: at least 30 people on a waiting list for sync or team features.
2. Resolve the payment route and legal entity (section 9).
3. Offline-verifiable license keys; managed end-to-end-encrypted sync with version history.
4. Team libraries with roles, approval flow and an audit log.
5. Managed AI credits.
6. Pricing page, terms, support process.

**Exit gate:** first paying customers; paid-plan support load manageable; no shipped free feature moved behind a paywall.

## Open source and monetization model

The model is open core: an Apache-2.0 extension that stays fully functional and free, with revenue from hosted services that cost money to run. Decide the license and contribution terms before the first outside contribution, because changing a license later requires every contributor’s consent.

### License choice

| Option | Strengths | Weaknesses | Fit |
| --- | --- | --- | --- |
| MIT | Simplest; maximum adoption | No patent grant; anyone may fork and sell a closed version | Acceptable |
| Apache-2.0 | Permissive with an explicit patent grant; familiar to companies | Forks and closed derivatives are allowed | Recommended |
| AGPL-3.0 | Strong protection against closed hosted forks | Many companies avoid it; complicates later dual licensing | Possible if fork risk worries you |
| Source-available (BSL, FSL) | Protects revenue | Not open source; undermines the trust story | Not recommended |

**Recommendation.** Apache-2.0 for the extension, a Developer Certificate of Origin sign-off on every contribution, a short trademark policy that reserves the name and logo, and the paid server components kept in a separate repository.

### What stays free and what becomes paid

| Free forever | Paid later (hosted services with running costs) |
| --- | --- |
| Unlimited snippets and every local feature: HTML, forms, logic, developer pack, vault, privacy ledger | Managed end-to-end-encrypted sync with version history and restore |
| Import and export, open library format, Espanso export | Team libraries with roles, approval requests, default folders and an audit log |
| Self-managed sync through Drive, Gist and WebDAV | Managed AI credits, so no API key is needed |
| AI with the user’s own key or a local model | Priority support; single sign-on for larger teams (later) |
| Signed snippet packs and the compatibility matrix |  |

The rule: a shipped free feature never moves behind a paywall. Paid plans add convenience and hosting, not access to features people already have.

### Pricing hypothesis

| Plan | Price | Audience | Reference point |
| --- | --- | --- | --- |
| Free | $0 | Everyone | Text Blaze Free: 20 active snippets |
| Plus | $2 a month or $20 a year | Individuals who want managed sync and history | Text Blaze Pro is $2.99 a month billed yearly |
| Team | $4 per user a month, billed yearly | Teams of 3 to 50 | Text Blaze Business $6.99; TextExpander Business $10 |
| Regional pricing | To be tested, for example half price in lower-income markets | Users outside high-income markets |  |
| Sponsorship | GitHub Sponsors and Open Collective | Users and companies who rely on it |  |

### Illustrative revenue model

The 2 percent conversion rate is a planning assumption, not a benchmark.

| Scenario | Weekly active users | Paying individuals at 2% | Individual revenue a year at $20 |
| --- | --- | --- | --- |
| Modest | 5,000 | 100 | $2,000 |
| Good | 20,000 | 400 | $8,000 |
| Strong | 50,000 | 1,000 | $20,000 |

Twenty teams of eight seats at $48 a seat a year would add $7,680. Individual subscriptions alone will not replace a salary; team plans and sponsorships are the larger upside. Treat early revenue as a way to cover costs and fund time.

### Payments, legal and name

- **Payment route.** Check which processors accept a Pakistan-based seller before Phase 4. Merchant-of-record platforms such as Paddle or Lemon Squeezy handle sales tax and VAT and pay out to supported countries; confirm current availability, fees and payout method. Another option is forming a company in a supported country; take local tax advice.
- **Employment terms.** If you are employed, read the outside-work and intellectual-property clauses in your contract before launching a commercial product, and get written permission if needed.
- **Name.** “TextForge” is already used by a PyPI package, another GitHub project and a code editor called Text Forge. Decide in Phase 0 whether to rename, before investing in branding and search ranking.
- **Policies.** Terms of service and a privacy policy that cover paid sync; end-to-end encryption keeps the data you hold to a minimum.

## Go-to-market and growth plan

Distribution, not features, is the current bottleneck. The plan builds a small base of real users and reviews first, then launches publicly once the product is reliable and has distinct features to show.

### Channels

| Channel | Action | Cost | When |
| --- | --- | --- | --- |
| Store listings (Chrome, Edge, Firefox) | Keywords in the title and description such as “text expander”, “snippets” and “canned replies”; real screenshots; a demo video. Do not use competitor names in listing metadata, which store policies treat as keyword stuffing | Free | Phase 0 |
| Landing page and docs (HTML, GitHub Pages) | Home, features, privacy, migration guide, comparison pages, pack gallery. Target searches such as “free text expander for Chrome” and “Text Blaze alternative” | Free | Phases 0-2 |
| Directories | AlternativeTo, awesome-lists, extension directories, GitHub topics | Free | Phase 2 |
| Launch posts | Show HN, Product Hunt, Reddit communities for extensions, productivity and open source, dev.to; follow each community’s rules | Free | End of Phase 2 |
| Demos | Three short videos: import in 60 seconds, the privacy ledger, an HTML signature | Free | Phase 2 |
| Segment communities | Developer groups, support and recruiting communities, Urdu and Arabic tech communities, after the interviews show where users are | Free | Phases 1-3 |
| Pack gallery pages | One page per snippet pack, each with an install link | Free | Phase 2 |
| Sharing loop | A pack share link opens a page that explains the pack and links to install | Free | Phase 2 |
| Store feature programs | Apply for Edge and Firefox recommended or featured programs | Free | After the gate |

### Launch checklist

1. Reviews: at least 10 genuine reviews from beta users, with permission asked once and never rewarded.
2. Listing and landing page match the product exactly.
3. Migration guide and importers tested with real exports.
4. Compatibility matrix published.
5. Privacy policy, `SECURITY.md` and checksums published.
6. A fix-and-reply routine: answer every issue and review within 48 hours during launch week.
7. Changelog and fortnightly release rhythm in place.
8. One-line pitch and three demo videos ready.

### Reviews and trust

Real reviews are the strongest answer to the install warning and to cautious users. Ask once, after a user’s fiftieth successful expansion, with a single prompt and a link; never offer rewards, and never write or buy reviews, which violates store policy and risks removal. Reply publicly to every review and fix reported bugs visibly.

## Success metrics, risks and mitigations

The north-star metric is weekly active users. Until opt-in telemetry exists, it is measured with the weekly-user figures in the Chrome, Edge and Firefox dashboards. Targets are planning assumptions to be revised after Phase 0.

### Metrics

| Metric | Definition | Target | Source |
| --- | --- | --- | --- |
| Weekly active users | Weekly users in the store dashboards | 300 at the Phase 2 gate; 1,000 at the Phase 3 gate | Store dashboards |
| Activation | Share of new beta users who complete a first expansion within a day | 60% | Beta survey, then opt-in counters |
| Four-week retention | Share of installs still active after four weeks | 35% | Store dashboards; opt-in counters |
| Store rating | Average rating, with review count | 4.5 or higher with at least 10 reviews by the Phase 1 gate | Store listings |
| Import success | Snippets imported intact from fixture exports | 95% or higher | Automated tests |
| Compatibility | Scenarios passing on the target sites | 100% in CI | Compatibility matrix |
| Responsiveness | First reply to an issue or review | Within 48 hours | GitHub, store consoles |
| Uninstall rate | Uninstalls against active installs | Falling month on month | Store dashboards |

**Decision trigger.** If weekly users are below 100 at week 20, stop adding features and spend four weeks on distribution experiments and interviews before building more.

### Risks

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Installs stay low despite a better listing | Medium | High | Teardown and interviews narrow the wedge; launch plan; the week-20 decision trigger |
| A competitor loosens its paywall or adds privacy features | Low to medium | Medium | Open source and a verifiable ledger are slow to copy; compete on trust and reliability |
| One developer runs out of time or energy | High | High | Phase gates; cut stretch items (B16, B18) first; welcome contributors; say no to scope |
| Store rejection or removal | Low to medium | High | Minimal permissions, no remote code, no competitor keywords, accurate listing, three stores |
| Browser platform changes | Medium | Medium | Cross-browser tooling; avoid deprecated APIs; fallback chain for rich insertion, tested in CI |
| Sites change and break expansion | High | Medium | Compatibility matrix in CI; fast patch routine; community-maintained adapters |
| Security incident in the vault, HTML pipeline or data commands | Low | Very high | Section 6 controls, review before release, incident plan, bug bounty after revenue |
| Payment or legal path blocked | Medium | High | Resolve the route and employment terms before Phase 4, not during it |
| Name or trademark conflict | Medium | Medium | Decide on a rename in Phase 0 |
| AI cost or abuse | Medium | Medium | Bring-your-own-key first; managed credits capped and added later |
| Scope creep | High | Medium | Gates; a visible “later” list; every feature must pass the principles in section 2 |

## Assumptions, open questions and sources

Competitor and market facts were gathered on 20 December 2026. Feature gaps and the “typically” claims in section 5 are hypotheses until the Phase 0 teardown confirms them.

### Assumptions

- One developer working 10 to 15 hours a week; scale the week numbers if that changes.
- The repository’s own roadmap file and source code were not reviewed for this document; the review used the public README and rebrand notes.
- Current install numbers are unknown.
- Comparison pages from Text Blaze and TextExpander are written by competitors and may favor their authors.
- Chrome built-in AI availability, Firefox for Android extension support, storage sync quotas and payment-provider availability must be verified before the phases that rely on them.

### Decisions needed from you

1. Launch persona: developers, support agents, regional users, or a mix.
2. License: Apache-2.0 as recommended, or another option.
3. Whether to rename the product.
4. Weekly hours available, which sets the real timeline.
5. Payment route and employer terms, to be settled before Phase 4.
6. Whether the HTML landing and documentation site should come earlier than Phase 3.

### Sources

- [Text Blaze plans and pricing](https://blaze.today/plans/)
- [TextExpander: Text Blaze vs TextExpander](https://textexpander.com/vs/text-blaze)
- [TextExpander: best free text expanders](https://textexpander.com/blog/free-text-expander)
- [TextExpander: best Espanso alternatives](https://textexpander.com/blog/best-espanso-alternatives)
- [Text Blaze: Text Blaze vs Magical](https://blaze.today/blog/text-blaze-vs-magical/)
- [Text Blaze: best free text expanders](https://blaze.today/blog/text_expander_alternatives/)
- [Text Blaze community: free plan limits](https://community.blaze.today/t/limitations-of-the-free-plan/39448)
- [G2: Text Blaze reviews](https://g2.com/products/text-blaze/reviews?page=3)
- [ExtensionBooster: extension not trusted by Enhanced Safe Browsing](https://extensionbooster.net/blog/extension-not-trusted-by-enhanced-safe-browsing/)
- [Chromium Extensions group: new publishers and the warning](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/t1Fbn5bTp8o)
- [Chromium Extensions group: how the trust check works](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/J-cVHYc2FKA)
- [TextForge repository](https://github.com/farman20ali/textforge)
