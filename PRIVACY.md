# TextForge Privacy Policy

Last updated: 2026-12-20

## Summary
TextForge is a free, open-source, local-first text expansion browser extension. By default, all snippets, variables, and settings stay on your device.

## Data Collection
TextForge does **not** collect, transmit, sell, or share personal data or typed text.

## Data Storage
- Snippets, variables, and settings are stored locally using browser extension storage (`chrome.storage.local`).
- Data leaves your device only if you manually export a JSON file.

## Network Requests
TextForge makes **no** outbound network requests for telemetry, analytics, advertising, or remote code.

## Permissions
- `storage`: store snippets, variables, and settings locally.
- `activeTab`: insert a snippet into the active tab when triggered from the popup or omnibox.
- `clipboardWrite`: copy resolved snippet text to your clipboard when you click Copy.
- Site access (`<all_urls>` in the current MVP; moving to optional per-site permissions in Phase 0): required to detect shortcuts and expand text in fields where you type.

## Contact
Questions or privacy requests can be opened via [GitHub Issues](https://github.com/farman20ali/textforge/issues).
