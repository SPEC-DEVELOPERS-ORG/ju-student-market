# 07 · Verification and readiness

Each feature owner documents the test commands and relevant acceptance results in their PR. Abdisa reviews the real entry points before merging. CI builds all three apps, lints both React apps, validates the Prisma schema and applies migrations against an isolated PostgreSQL database.

| Requirement | Feature verification | Primary owner |
|---|---|---|
| FR-01–05 | Register with valid/invalid academic data; test duplicate email/ID; verify role/profile consistency; pending/rejected/suspended users cannot use verified endpoints; only Super Administrator can review. | ibnuwaba |
| FR-06–12 | Validate supported product fields, owner-only writes, primary video duration and publication, preserved extra evidence, filters, pagination and favorites. | Abdi Abduljebar |
| FR-13–14, FR-33 | Test participant-only messages, wrong-user requests, attachments, read state, notification events and delivery failure handling. | Yesuf |
| FR-15, FR-19–20 | Test buyer/seller permissions, order snapshot, concurrent reservation, invalid transitions, delivery evidence and buyer acceptance. | Tehdi Seid |
| FR-16–18, FR-21–24 | Test provider sandbox callbacks, invalid signatures, duplicate events, unknown provider result, exact commission arithmetic, full/partial refund, held/released payout and reconciliation. | Anwar Aliyi |
| FR-25–27 | Open a dispute only as eligible participant, preserve evidence and financial hold, audit resolution, review only completed transaction and reject duplicate reviews. | Tehdi Seid |
| FR-28, FR-32 | Test student promotion eligibility, approval, provider-confirmed payment, campaign dates and sponsored labels. | Yesuf + Anwar Aliyi |
| FR-29–32, FR-36 | Test business application and ad approval, provider-confirmed payment, campaign dates, ad labels, and isolation between business accounts and student data. | Seid Shafi + Anwar Aliyi |
| FR-34–35 | Verify administrator-only pages and API access, all-campus reports, separate revenue streams, sensitive admin actions and audit records. | Abdisa ketema |

## Cross-feature integration

Run `npm run test:sessions --prefix backend` after migration and build with `DATABASE_URL` pointing to an isolated PostgreSQL database whose name ends in `_test`. The suite calls `GET /api/v1/admin/settings` with synthetic sessions. It checks that revoking one session preserves another, expired and suspended sessions receive 401, and a demoted administrator receives 403 on the next request. CI runs this suite before the administration checks.

Test a synthetic verified buyer and seller through listing publication, search, private messaging, purchase request, seller reservation, sandbox payment confirmation, delivery and acceptance. Confirm the commission record, supported payout result and one review per participant. Repeat with a dispute, refund or failed provider operation. Verify repeated callbacks and concurrent reservations do not duplicate records.

Check mobile and desktop layouts, keyboard navigation, readable error/empty/loading states, URL reloads, route permissions and a fresh PostgreSQL migration. Test rejected and unauthorized requests, missing files, duplicate identifiers and unavailable providers. Inspect actual public API responses for exposure of restricted fields.

## Release checks

- Resolve the open decisions in the [delivery plan](05-delivery-plan.md), including university verification authority and provider eligibility/settlement capabilities.
- Run the complete acceptance suite in staging with synthetic data and approved provider sandboxes. Test migration and rollback/recovery procedures against an isolated database.
- Verify production secrets, HTTPS, admin access, upload controls, privacy and retention, provider reconciliation, backups, monitoring and incident ownership.
- Agree measurable performance, availability and recovery targets and record staging results.
- Abdisa approves the integrated release.

No production outcomes are claimed from the starter scaffold. Feature implementations, live data, provider configuration and full end-to-end acceptance remain future tickets.
