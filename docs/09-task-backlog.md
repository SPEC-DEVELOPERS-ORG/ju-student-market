# 09 · Task backlog and acceptance

The foundation scaffold is present. All feature implementations are planned. Each ticket has one owner, its own branch, explicitly bounded file areas, prerequisites, and observable acceptance criteria. For exact page file names and route ownership see [team assignments](08-team-assignments.md).

## Tickets

| ID / title | Owner | Branch | Dependencies | Acceptance |
|---|---|---|---|---|
| **JUSM-01** · Shared foundation | Abdisa ketema | `chore/jusm-01-foundation` | — | All three apps build; initial migration is executable on fresh PostgreSQL; starter routes and owner files exist. |
| **JUSM-02** · Registration and session entry points | ibnuwaba | `feat/jusm-02-student-auth` | JUSM-01 | Register student and advertiser with safe password hashing, validate role/profile, login invokes shared createSession, logout revokes current session; both login pages and student registration work. Duplicate credentials and suspended accounts are handled. |
| **JUSM-03** · Student verification and academic setup | ibnuwaba | `feat/jusm-03-verification` | JUSM-02 (can design forms after foundation) | Student profile and submission use approved/synthetic academic options. Admin reviews verification and account state with audit; protected operations reject pending/rejected/suspended users. |
| **JUSM-04** · Catalog, discovery and favorites | Abdi Abduljebar | `feat/jusm-04-catalog` | JUSM-01 for UI; JUSM-03 for live verified writes | Listing create/edit/deactivate and browse/details are wired with filters, price sorting and favorites. Admin categories and product moderation work. Draft listings cannot be exposed as published. |
| **JUSM-05** · Product media and extra video requests | Abdi Abduljebar | `feat/jusm-05-media` | JUSM-04; storage interface decision | Validate media and ownership; preserve primary and extra evidence; one primary video <=60s subject to policy. Publication verifies required data and media. Notify seller/buyer via agreed service. |
| **JUSM-06** · Private messaging and notifications | Yesuf | `feat/jusm-06-messaging` | JUSM-01 for UI; JUSM-03–04 for real data | Only conversation participants read/write. Message handling supports product/order context and permitted attachments/read state. Shared notification service and notification list/read states are implemented. |
| **JUSM-07** · Order requests and reservation | Tehdi Seid | `feat/jusm-07-orders` | JUSM-03–04 | Buyer submits product reference; service snapshots seller/price and records history. Seller accepts/declines; concurrent reservation is blocked, conflicting pending requests handled. Provide state-transition helper to Anwar. |
| **JUSM-08** · Payment provider abstraction and verified events | Anwar Aliyi | `feat/jusm-08-payments` | JUSM-07 for integration; provider sandbox decision | Test payment intent with approved sandbox or explicit test double. Verify signature/reference/amount, deduplicate provider events, record verified ledger entries, and call the order transition helper. Browser redirects cannot mark payment paid. |
| **JUSM-09** · Delivery and buyer acceptance | Tehdi Seid | `feat/jusm-09-delivery` | JUSM-07–08; delivery policy decision | Authorized seller records delivery status and evidence; buyer acceptance follows delivered state. Reject unauthorized and invalid transitions and retain history. |
| **JUSM-10** · Disputes and completed-order reviews | Tehdi Seid | `feat/jusm-10-disputes` | JUSM-09; shared finance/dispute contract | Participants submit private dispute evidence; admin records decision and audit; unresolved dispute holds eligibility. Eligible participants review completed orders with unique constraint and rating validation. |
| **JUSM-11** · Commission, refunds, payouts and reconciliation | Anwar Aliyi | `feat/jusm-11-settlement` | JUSM-08–10; approved provider settlement model | Exact commission and seller net amount; partial/full refund and payout status reconciliation; unresolved dispute holds eligible payout. Financial records are auditable and retries idempotent. |
| **JUSM-12** · Student promotions | Yesuf | `feat/jusm-12-promotions` | JUSM-04, JUSM-08; packages decision | Verified owner purchases configured package; review and verified payment gate active dates; paid listings labeled Sponsored; expiry or pause removes paid placement. |
| **JUSM-13** · Business applications and advertising | Seid Shafi | `feat/jusm-13-business-ads` | JUSM-02, JUSM-08; ad packages decision | Separate advertiser membership and approval. Admin reviews businesses and ads; own campaign access, verified payment and labeled active placements. Isolated financial records and metrics. |
| **JUSM-14** · Central admin reporting and audit | Abdisa ketema | `feat/jusm-14-administration` | JUSM-01; domain admin data ready | Implement audit helper early; dashboard, reports, settings and audit views use authorized centralized queries. Revenue separates commission, promotions and business ads. |
| **JUSM-15** · End-to-end integration and release checks | Abdisa ketema | `chore/jusm-15-integration` | JUSM-02–14 | Complete synthetic buyer/seller journey and campaign flows; validate access, repeated provider events and migration; gather approved release decisions. |

## Ticket file scopes

The following are paths from the repository root. Within each listed backend folder, edit the existing `routes.ts`, `controller.ts`, `service.ts`, and `validation.ts` as appropriate. Within each web feature folder, edit the existing `routes.tsx`, `api.ts`, `types.ts` and named page files in section 08. New feature-specific files remain inside those folders.

| Ticket | Backend scope | Marketplace scope | Admin dashboard scope |
|---|---|---|---|
| JUSM-01 | Lead-owned schema, config, shared and app files | Lead-owned shared and app files | Lead-owned shared and app files |
| JUSM-02 | `backend/src/modules/auth/` | `frontend/src/features/auth/` | `admin-dashboard/src/features/auth/` |
| JUSM-03 | `backend/src/modules/students/` | `frontend/src/features/students/` | `admin-dashboard/src/features/students/` |
| JUSM-04 | `backend/src/modules/catalog/` | `frontend/src/features/catalog/` | `admin-dashboard/src/features/catalog/` |
| JUSM-05 | `backend/src/modules/catalog/` | `frontend/src/features/catalog/` | `admin-dashboard/src/features/catalog/` |
| JUSM-06 | `backend/src/modules/messaging/`<br>`backend/src/modules/notifications/` | `frontend/src/features/messaging/`<br>`frontend/src/features/notifications/` | — |
| JUSM-07 | `backend/src/modules/orders/` | `frontend/src/features/orders/` | `admin-dashboard/src/features/orders/` |
| JUSM-08 | `backend/src/modules/payments/` | `frontend/src/features/payments/` | `admin-dashboard/src/features/payments/` |
| JUSM-09 | `backend/src/modules/orders/` | `frontend/src/features/orders/` | `admin-dashboard/src/features/orders/` |
| JUSM-10 | `backend/src/modules/disputes/` | `frontend/src/features/disputes/` | `admin-dashboard/src/features/disputes/` |
| JUSM-11 | `backend/src/modules/payments/` | `frontend/src/features/payments/` | `admin-dashboard/src/features/payments/` |
| JUSM-12 | `backend/src/modules/promotions/` | `frontend/src/features/promotions/` | `admin-dashboard/src/features/promotions/` |
| JUSM-13 | `backend/src/modules/business-ads/` | `frontend/src/features/business-ads/` | `admin-dashboard/src/features/business-ads/` |
| JUSM-14 | `backend/src/modules/administration/` | — | `admin-dashboard/src/features/administration/` |
| JUSM-15 | Lead-owned schema, config, shared and app files | Lead-owned shared and app files | Lead-owned shared and app files |

## Recommended parallel start

After JUSM-01, assign JUSM-02 (ibnuwaba), JUSM-04 (Abdi), JUSM-06 (Yesuf), JUSM-07 (Tehdi), JUSM-08 (Anwar) and JUSM-13 (Seid Shafi). Abdi, Yesuf, Tehdi, Anwar and Seid can build their own UI, request validation and service interfaces against synthetic inputs while foundational contracts land. Live guarded writes require their dependencies. Anwar's real payment integration must wait for order state and provider agreements. Seid can build advertiser application, approval and campaign UI independently, then connect identity and verified advertising payments after JUSM-02 and JUSM-08. Merge foundational contracts, identity and catalog first, then business flows as each ticket's dependencies are satisfied.

For each completed task, open a PR, link the ticket, list acceptance results and ask Abdisa to review. Do not start a second branch modifying the same feature files until the previous ticket is merged or its changes have been explicitly coordinated.
