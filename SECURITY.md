# Security policy

## Reporting

Please do not publish credentials, exploitable endpoints, or personal data in public issues. Report security concerns privately to the repository maintainer through GitHub's private vulnerability reporting feature when available.

## Rules

- Store provider credentials only in server environment variables or a secret manager.
- Do not add VITE_-prefixed variables for private keys; Vite exposes those to the browser.
- Do not commit .env files, tokens, private portfolio exports, or personal financial data.
- Restrict configured property-feed endpoints to trusted sources. In production, deploy with outbound network controls to reduce SSRF risk.
- Keep dependencies updated and review provider terms before redistributing data.
