# Contributing to TextForge

Thank you for contributing to TextForge!

## Repository Structure

```text
packages/
├── shared/        # @textforge/shared — TypeScript types, Zod schemas, constants, helpers
└── extension/     # @textforge/extension — Manifest V3 extension (background, content, popup, manager, options, welcome)
```

## Prerequisites & Setup

- **Node.js 18+** and **npm 8+**

```bash
git clone https://github.com/farman20ali/textforge.git
cd textforge
npm install
npm run build
```

Load `packages/extension/dist` via **Load unpacked** in `chrome://extensions/` (or `edge://extensions/`).

## Development Checks

Before opening a pull request, verify all checks pass locally:

```bash
npm run build
npm test
npm run lint
npm run validate
```

## Coding Guidelines

- Write new code in **TypeScript** (`strict: true`); avoid adding untyped `.js` files under `src/`.
- **Security first**:
  - Never expand snippets inside sensitive fields (`password`, `cc-*`, `one-time-code`).
  - Only act on `event.isTrusted` user events and respect IME composition (`event.isComposing`).
  - Never interpolate untrusted snippet/variable text into `innerHTML`—always use `textContent` or safe DOM construction.
  - Keep the default build 100% offline with zero network calls.
- Keep `packages/shared` built (`npm run build:shared`) when updating shared types or constants.

## Developer Certificate of Origin (DCO)

By submitting a pull request, you certify that you have the right to license your contribution under the [Apache License 2.0](LICENSE) per the [Developer Certificate of Origin](https://developercertificate.org/).

Sign off your commits with:

```bash
git commit -s -m "fix: describe your change"
```

## Reporting Issues

- Bugs and feature requests: use the templates under `.github/ISSUE_TEMPLATE/`.
- Security vulnerabilities: see [SECURITY.md](SECURITY.md).
