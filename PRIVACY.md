# TextForge Privacy Policy

Last updated: 2026-12-20

## Summary
TextForge (by **alienhub**) is a free, open-source, local-first text expansion browser extension. All snippets, variables, and settings stay on your device.

## Data Collection
TextForge does **not** collect, transmit, sell, or share personal data or typed text.

## Data Storage
- Snippets, variables, and settings are stored locally using browser extension storage (`chrome.storage.local`).
- Data leaves your device only if you manually export a JSON file.
- You can export or delete all local data at any time from Settings.

## Network Requests
TextForge makes **zero** outbound network requests for telemetry, analytics, advertising, or remote code. Extension pages enforce `connect-src 'none'` in Content Security Policy.

## Permissions
- `storage`: store snippets, variables, and settings locally.
- `activeTab` and `scripting`: insert a snippet on demand or expand shortcuts only on websites you explicitly approve.
- `commands`: register keyboard shortcuts (`Ctrl+Shift+E`, `Ctrl+Shift+M`, `Ctrl+Shift+F`).
- `alarms`: remind you locally to back up your snippet library.
- Optional site access (`optional_host_permissions`): requested only when you click "Enable on this site" or enable starter sites.
- Optional `clipboardRead`: requested only if you later use clipboard placeholders.

## Contact
Questions or privacy requests can be opened via [GitHub Issues](https://github.com/farman20ali/textforge/issues).
