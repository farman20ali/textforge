# Security Policy

## Supported Versions

Only the latest released version of TextForge and the `main` / `master` branch receive security updates.

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, report vulnerabilities privately through GitHub Security Advisories on the repository:
`https://github.com/farman20ali/textforge/security/advisories/new`

Please include:
- A clear description of the vulnerability and affected files or extension contexts (background, content script, popup, manager, options).
- Steps to reproduce or a minimal proof of concept.
- Potential impact (e.g., XSS, sensitive field leakage, privilege escalation).

## Response Targets

- **Acknowledgement:** within 7 days
- **Critical issue fix target:** within 30 days
- **Coordinated disclosure:** once a fix is released and verified

## Security Principles

- Local-first storage (`chrome.storage.local`) with zero outbound network requests in the default build.
- Sensitive fields (`password`, payment fields, one-time-code fields) are excluded from automatic text expansion.
- Extension UI pages never execute untrusted HTML or remote code.
