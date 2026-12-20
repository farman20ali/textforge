# Publishing & Release Guide — TextForge

Publisher: **alienhub** · License: **Apache-2.0**

Use this guide together with [Store Listing Metadata](store-listing.md) when preparing or shipping a TextForge release to Chrome Web Store, Microsoft Edge Add-ons, and Firefox Add-ons (AMO).

---

## 1. Local Verification & Packaging

1. Bump the version across all package files, `manifest.json`, and shared constants:
   ```bash
   npm run version:set -- 1.0.1
   ```
2. Run the full verification and packaging pipeline:
   ```bash
   npm run lint
   npm test
   npm run release
   npm run release:doc
   ```
3. Verify the generated artifacts:
   - `packages/extension/dist/` (load unpacked in `chrome://extensions/` and `edge://extensions/` to smoke-test)
   - `packages/extension/releases/textforge-chrome-v1.0.1.zip` (Chrome Web Store & Edge Add-ons)
   - `packages/extension/releases/textforge-firefox-v1.0.1.zip` (Firefox Add-ons — includes `browser_specific_settings.gecko`)
   - `docs/release/release_doc_v1.0.1.md` (release notes & artifact metadata)

---

## 2. Automated GitHub Release (Recommended)

When you push a semver tag (`v*.*.*`):

```bash
git tag v1.0.1
git push origin v1.0.1
```

GitHub Actions ([`release.yml`](../../.github/workflows/release.yml)) automatically:
1. Runs `npm ci`, `npm run lint`, `npm test`, and `npm run release`.
2. Generates `SHA256SUMS.txt` for all release `.zip` artifacts.
3. Runs `node scripts/generate-release-doc.js <tag>` to create/update `docs/release/release_doc_<tag>.md` with the commit range and real SHA-256 checksums, and commits it back to the default branch.
4. Attests build provenance via `actions/attest-build-provenance`.
5. Publishes the GitHub Release using `docs/release/release_doc_<tag>.md` as the release body and attaches the `.zip` files, `SHA256SUMS.txt`, and the release document.

### Pull CI-Built Zips for Store Uploads (Recommended)

Use the cross-platform release helper so your Chrome, Edge, and Firefox uploads match the exact CI-built & attested GitHub Release artifacts:

```bash
# Windows (PowerShell)
.\scripts\get-release.ps1 -Mode github -Tag v1.0.1 -VerifyAttestation

# Linux / macOS
chmod +x scripts/get-release.sh
./scripts/get-release.sh --mode github --tag v1.0.1 --verify-attestation

# Interactive (any OS)
npm run release:get
```

---

## 3. Store Submissions

### Chrome Web Store (`alienhub` Publisher Account)
> **Important:** Always update your existing item under the `alienhub` publisher account rather than creating a new listing so publisher trust and install age continue to accumulate (which resolves Chrome's Enhanced Safe Browsing new-publisher notice over time).

1. Open the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole/).
2. Upload `packages/extension/releases/textforge-chrome-v1.0.1.zip`.
3. Use the listing copy, permission justifications, and Privacy Policy URL (`https://farman20ali.github.io/textforge/privacy.html`) in [Store Listing Metadata](store-listing.md).
4. Submit for review.

### Microsoft Edge Add-ons
1. Open the Microsoft Partner Center Edge Add-ons portal.
2. Upload `packages/extension/releases/textforge-chrome-v1.0.1.zip`.
3. Reuse the store copy and Privacy Policy URL from [Store Listing Metadata](store-listing.md).

### Firefox Add-ons (AMO)
1. Open [Firefox Add-ons Developer Hub](https://addons.mozilla.org/developers/).
2. Upload `packages/extension/releases/textforge-firefox-v1.0.1.zip`.
3. Select **Apache-2.0** license and link the public GitHub repository (`https://github.com/farman20ali/textforge`) for source verification.

---

## 4. Pre-Release Checklist

- [ ] `npm run lint`, `npm test`, and `npm run release` pass cleanly.
- [ ] `validate-extension.js` confirms zero `<all_urls>` host permissions and `connect-src 'none'` CSP.
- [ ] `PRIVACY.md` and `docs/site/privacy.html` match `manifest.json` permissions.
- [ ] No competitor names appear anywhere in store listing metadata.
- [ ] `CHANGELOG.md` and `docs/release/release_doc_v<version>.md` are updated.
- [ ] GitHub Pages (`docs/site/`) is deployed and live.
