# 05 · Delivery plan

There are seven collaborators including Abdisa. The six student feature owners work in parallel on separate files after the foundation is merged. Assign dates during kickoff according to availability and the approved scope. The [backlog](09-task-backlog.md) supplies dependency order and acceptance.

| Phase | Work | Exit condition |
|---|---|---|
| 0 · Shared foundation | Confirm scope and ownership; land schema, initial migration, shared Prisma/API/session code, router/page starters, CI and docs. | All seven can install, build and navigate both apps; agreed contracts are available from main, and the initial migration runs on a fresh PostgreSQL database. |
| 1 · Core marketplace | Identity/verification, product catalog and media placeholders, messaging, orders and finance stub/service design. | Verified demo students can create a listing, find it, message and request purchase in a synthetic test environment. |
| 2 · Transaction and trust | Seller response/reservation, delivery, provider sandbox integration, order acceptance, disputes, reviews, admin financial view and audit. | End-to-end purchase including invalid states, repeated webhook, disputes, full/partial refunds and approved settlement behavior passes verification. |
| 3 · Paid visibility | Student listing promotions, approved business advertising, verified campaign payments and metrics. | Active campaigns satisfy approval and payment rules; ads show sponsored labels; business access is isolated. |
| 4 · Release preparation | Cross-feature checks, deployment, approved real reference data/provider settings, accessibility, backup/restore, operational handover. | Technical lead confirms the release checklist and only approved integrations and policies are enabled. |

## Integration dependencies

- Abdisa lands shared foundation first. Identity and catalog owners can begin independently using local PostgreSQL and synthetic reference data. Tehdi builds orders against catalog identifiers and price contracts.
- Yesuf can begin messaging and notifications with agreed participant and notification payload contracts and owns student promotions after catalog and finance interfaces are stable.
- Seid owns business applications and advertisements. He can build the advertiser and admin UI with synthetic data while ibnuwaba provides advertiser identity and Anwar provides verified campaign payment events.
- Anwar defines provider interface, idempotency and settlement contract before real provider integration; Tehdi and Anwar agree on order/financial transitions.
- Each owner builds the admin screens for their feature. Abdisa assembles shared navigation, dashboard reports and audit views.
- Merge each small, completed ticket into main. Feature owners pull the latest main, then continue the next ticket.

## Open project decisions

| Decision | Owner | Needed before |
|---|---|---|
| Approved student verification source and actual university reference data | Abdisa + ibnuwaba | Real student verification |
| Public visibility policy and product media limits/storage | Abdisa + Abdi | Public release and real uploads |
| Payment provider, supported collection/refunds/payouts, settlement permissions and currency conversion | Abdisa + Anwar | Real payments |
| Supported delivery arrangements, inspection deadline, non-response and dispute decisions | Abdisa + Tehdi + Anwar | Real orders |
| Commission base/rate, promotion and advertising package prices and placements | Abdisa + Anwar + Yesuf (promotions) + Seid (business advertising) | Paid features |
| Hosting, retention, backups, security controls, performance targets | Abdisa and team | Production release |

Development can use explicitly synthetic fixtures and provider test doubles until external decisions are approved. Real provider transactions are a release decision.
