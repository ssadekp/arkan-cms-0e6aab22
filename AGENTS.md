# Project architecture rules

- Public homepage identity and banner data must be loaded by the route loader so SSR and hydration render the saved settings without placeholder flashes.
- Documents use an optional image_url cover stored through the existing image uploader and a shared PDF.js reader loaded after hydration, keeping public/admin previews consistent and supporting mobile browsers without native PDF embeds.
- Document rows are public only when published; staff retain access to drafts, and newly uploaded documents default to unpublished.
- Homepage AI advice uses an administrator-authorized streaming server route with server-only Gateway helpers; recommendations remain advisory and never mutate homepage settings or execute generated code.
- Initial super-admin access is provisioned through an idempotent private CLI bootstrap; public first-run setup never creates privileged accounts.
- Keep shared server authorization, request-field allowlists, and public-row filtering in `security-authorization.ts` so sensitive actions use testable guards.
- Partner records and translations are public only when the partner is published; enforce this in both database policies and server responses because server-side admin reads bypass row policies.