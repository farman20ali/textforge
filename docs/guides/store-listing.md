# Store Listings & Phase 0 Release Checklist

Publisher: **alienhub**  
Repository: `https://github.com/farman20ali/textforge`

## 1. Chrome Web Store, Edge Add-ons & Firefox Add-ons Metadata

- **Name:** `TextForge - Local Text Expander`
- **Short Summary (132 chars max):**
  `Free, open-source text expander by alienhub. Unlimited local shortcuts, dynamic dates & variables, per-site permissions, zero tracking.`
- **Category:** Productivity
- **Single Purpose Description:**
  `TextForge provides local-first text expansion and snippet management so users can define shortcuts and expand frequently used text on websites they approve.`
- **Privacy Policy URL:** `https://farman20ali.github.io/textforge/privacy.html`
- **Homepage / Support URL:** `https://farman20ali.github.io/textforge/` / `https://github.com/farman20ali/textforge/issues`
- **Chrome Web Store Listing:** `https://chromewebstore.google.com/detail/textforge-text-expansion/ojajgfhbjflihoecfogeheppmndaimmm`
- **Firefox Add-ons Listing:** `https://addons.mozilla.org/en-US/firefox/addon/textforge-local-text-expander/`

> **Policy rule:** Never include competitor brand names anywhere in the title, summary, or description.

### Store Description Template
> TextForge is the open-source, local-first text expander by **alienhub**.
>
> **Why TextForge?**
> - **Unlimited free snippets:** No 5- or 20-snippet limit. Your local snippet library stays free forever.
> - **100% local & auditable:** Zero outbound network requests (`connect-src 'none'` enforced in CSP). Source code is Apache-2.0 on GitHub.
> - **Per-site permissions:** TextForge does not ask for access to all websites at install. Approve starter sites in one click or enable individual sites from the popup.
> - **Sensitive-field protection:** Automatically skips password, credit-card, and one-time-code fields.
> - **Dynamic placeholders & variables:** Insert `{{date}}`, `{{time}}`, `{{datetime}}`, `{{uuid}}`, `{{cursor}}`, and reusable variables.
> - **Fast access:** Trigger by Space, Tab, Enter, Ctrl+Space, Immediate mode, popup search, or omnibox (`tf <query>`).
>
> **Note on Chrome Enhanced Safe Browsing:** Chrome displays a new-publisher notice for recently published developer accounts regardless of code quality. Keep checking our public GitHub repository, release SHA-256 checksums, and zero-network CSP to verify every build.

## 2. Permission Justifications (for Store Review Forms)
- `storage`: Stores user snippets, variables, and local settings on the device.
- `activeTab` & `scripting`: Inserts a snippet when clicked in the popup or registers automatic expansion only on sites the user grants via `optional_host_permissions`.
- `commands`: Registers keyboard shortcuts (`Ctrl+Shift+E`, `Ctrl+Shift+M`, `Ctrl+Shift+F`).
- `alarms`: Triggers a local monthly reminder to export a JSON backup.
- `optional_host_permissions` (`http://*/*`, `https://*/*`): Requested only when the user enables a site or clicks "Enable Starter Sites".

## 3. Manual Phase 0 Exit Checklist (Owner Actions)
- [x] Enable **GitHub Pages** in repository Settings → Pages → Source: **GitHub Actions** (`pages.yml`) — live at `https://farman20ali.github.io/textforge/`.
- [x] Publish/update the Chrome Web Store listing under `alienhub` (`https://chromewebstore.google.com/detail/textforge-text-expansion/ojajgfhbjflihoecfogeheppmndaimmm`).
- [ ] Submit `packages/extension/releases/textforge-chrome-v1.0.2.zip` to **Microsoft Edge Add-ons**.
- [x] Publish/update the Firefox Add-ons (AMO) listing (`https://addons.mozilla.org/en-US/firefox/addon/textforge-local-text-expander/`).
- [ ] Run the 10-snippet / 10-site competitor teardown and 10 user interviews to lock the Phase 1 launch persona.
