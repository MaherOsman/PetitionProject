# Ok so the goals b like:
- **Frontend (Web PWA + mobile later)** — user flows: browse petitions, sign, upload ID, manage profile, petition owner upload & export.
- **Backend (OCaml)** — REST + GraphQL API, business rules, signature processing, verification pipeline.
- **DB** — PostgreSQL (primary relational data).
- **File storage** — S3-compatible (encrypted) for signature images, ID docs.
- **Key management** — Cloud KMS / HSM (AWS KMS, Google KMS, Azure Key Vault) or HashiCorp Vault.
- **Message queue / background workers** — RabbitMQ / Redis Streams / Kafka for processing (exports, verifications).
- **Third-party services** — ID verification (Onfido/Jumio), email (SendGrid/Twilio), captcha (hCaptcha), analytics, SSO/social OAuth providers.
- **Embeddable widget / Share API** — tiny secure widget or widget+deep-link flow for social integration.
- **Security & audit** — encrypted at rest & in transit, tamper-evident audit logs, signed export packages.