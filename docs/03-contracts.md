# 03 · REST API and integration contracts

The API prefix is `/api/v1`. Backend route modules are already mounted at that prefix in `backend/src/app.ts`; each owner registers the routes below in their own `routes.ts`. The endpoints are planned contracts. The development scaffold currently serves health and a consistent 404 for unimplemented routes.

## General contract

| Concern | Rule |
|---|---|
| Authentication | `Authorization: Bearer <opaque session token>` issued after sign-in. Import the shared auth helpers from `backend/src/shared/auth.ts`. Unauthenticated is 401, authenticated but unauthorized is 403. |
| Authorization | Use `requireAuth`, `requireRole('SUPER_ADMIN')` or `requireVerifiedStudent` as appropriate. Check record ownership and relationships inside the service. |
| Request | JSON, except approved media upload endpoints and provider-required webhook formats. Validate all fields before database operations. |
| Response | `{"data": ...}` for success; `{"error":{"code":"VALIDATION_ERROR","message":"...","fields":{...}}}` for errors. Health uses `{"status":"ok"}`. |
| Status | 200 successful read/update; 201 creation; 204 no content; 400 invalid request; 401/403 auth; 404 missing or inaccessible resource when appropriate; 409 conflicting state/duplicate; 500 safe unexpected failure. |
| IDs and dates | String identifiers; ISO 8601 timestamp strings. |
| Money | JSON strings containing integer minor units, e.g. `"120000"`, and ISO currency (ETB expected). BigInt serialization is centralized. Derive financial amounts server-side. |
| Pagination | `page` from 1 and `limit` with a bounded maximum; list responses carry `data.items`, `data.page`, `data.limit`, `data.total`. Default 20, max 100 proposed. |
| Private fields | Responses explicitly select safe fields. Password hashes, session token hashes, verification evidence, private contact info and provider secrets are restricted. |
| Idempotency | Financial or retried provider actions include unique idempotency and provider references. |

## Endpoint ownership

**Identity / students — ibnuwaba**

| Method | Path (relative to prefix) | Access and purpose |
|---|---|---|
| POST | /auth/register | Public student account registration. |
| POST | /auth/register-business | Public independent advertiser account registration. |
| POST | /auth/login | Public credential login; issue session only after valid credentials and account status. |
| POST | /auth/logout | Authenticated; revoke own session. |
| GET, PATCH | /me | Authenticated; read permitted profile or update permitted personal fields. |
| GET | /campuses, /colleges, /departments, /academic-years | Public active academic reference options; filter by related campus/college where relevant. |
| POST | /student-verifications | Student submits private evidence. |
| GET | /admin/students, /admin/verifications | SUPER_ADMIN; list accounts and verification requests. |
| PATCH | /admin/verifications/:id | SUPER_ADMIN; approve, reject or suspend with reason and audit. |
| PATCH | /admin/students/:id/status | SUPER_ADMIN; manage account status. |
| POST, PATCH | /admin/campuses, /admin/colleges, /admin/departments, /admin/academic-years (ID for updates) | SUPER_ADMIN; manage reference data, preserve linked history. |

**Catalog — Abdi Abduljebar**

| Method | Path | Access and purpose |
|---|---|---|
| GET | /categories, /products, /products/:id | Public visibility policy pending; only eligible published products and safe fields. |
| POST | /products | Verified student; create own draft. |
| GET | /me/products | Verified student; own listing history. |
| PATCH, DELETE | /products/:id | Verified owner; update or deactivate. |
| POST | /products/:id/media | Verified owner; validated image or primary video upload. |
| POST | /products/:id/publish | Verified owner; publish after required listing data/media validation. |
| POST | /products/:id/video-requests | Verified potential buyer; request additional video. |
| POST | /products/:id/videos | Verified seller; fulfill an extra request with preserved separate video. |
| GET | /me/favorites | Verified student; saved listings. |
| POST, DELETE | /products/:id/favorites | Verified student; add/remove own favorite. |
| GET, PATCH | /admin/products, /admin/products/:id | SUPER_ADMIN; moderation and audit. |
| POST, PATCH | /admin/categories, /admin/categories/:id | SUPER_ADMIN; configure categories. |

Product query parameters: `q`, `campusId`, `categoryId`, `condition`, `minPriceMinor`, `maxPriceMinor`, `sort`, `page`, `limit`. Agree exact sort options and validation before the first catalog PR. A create request contains title, description, categoryId, campusId, priceMinor, currency and condition.

**Messaging and notifications — Yesuf**

| Method | Path | Access and purpose |
|---|---|---|
| GET, POST | /conversations | Verified student, membership/valid product or order context. |
| GET, POST | /conversations/:id/messages | Participant reads/sends, body and attachments validated. |
| PATCH | /conversations/:id/read | Participant updates own read position. |
| GET | /notifications | Authenticated; own notification history. |
| PATCH | /notifications/:id/read | Authenticated; mark own event read. |

**Orders and disputes — Tehdi Seid**

| Method | Path | Access and purpose |
|---|---|---|
| POST | /orders | Verified buyer; product reference only. Derive seller/price, create snapshot. |
| GET | /orders, /orders/:id | Order participant; authorized administrator for admin access. |
| PATCH | /orders/:id/seller-response | Seller accepts/declines request. Conditional reservation transaction. |
| POST | /orders/:id/delivery | Authorized seller/actor; update delivery and history. |
| POST | /orders/:id/acceptance | Buyer accepts delivered product. |
| POST | /orders/:id/disputes | Eligible participant; open dispute and record status. |
| GET | /disputes/:id | Participants, authorized reviewer. |
| POST | /disputes/:id/evidence, /disputes/:id/messages | Participant; restricted access. |
| GET, PATCH | /admin/disputes, /admin/disputes/:id | SUPER_ADMIN; investigate and resolve with audit. |
| POST | /orders/:id/reviews | Eligible completed order participant; one review per reviewer. |
| GET | /admin/orders | SUPER_ADMIN; order oversight. |

**Payments — Anwar Aliyi**

| Method | Path | Access and purpose |
|---|---|---|
| POST | /orders/:id/payment-intent | Buyer; payment initiation only for eligible order state. |
| GET | /orders/:id/payments | Order participant or authorized administrator. |
| GET | /me/payments, /me/payouts | Authenticated verified student; own financial history. |
| POST | /payments/webhook | Provider only; Anwar registers `POST /` on `paymentWebhookRouter` in payments/routes.ts. Express delivers raw bytes on this dedicated router; verify the signature/reference and amount before financial changes. |
| GET | /admin/payments, /admin/refunds, /admin/payouts, /admin/commissions | SUPER_ADMIN; financial records and reconciliation. |
| POST | /admin/payments/:id/refunds, /admin/orders/:id/payouts | SUPER_ADMIN; approved provider operations and audit, with idempotency. |

**Student promotions — Yesuf**

| Method | Path | Access and purpose |
|---|---|---|
| GET | /promotion-packages | Permitted student/public visibility. |
| POST | /products/:id/promotions | Verified owner; select promotion package. |
| GET | /me/promotions | Verified student; own campaigns. |
| GET, POST, PATCH | /admin/promotion-packages, /admin/promotion-packages/:id | SUPER_ADMIN; configure packages. |
| GET, PATCH | /admin/promotions, /admin/promotions/:id | SUPER_ADMIN; review/approve/pause. |

**Business applications and advertising — Seid Shafi**

| Method | Path | Access and purpose |
|---|---|---|
| GET, POST | /business/applications | Authenticated BUSINESS_ADVERTISER; view or submit own application. |
| GET | /business/advertisement-packages | Business advertiser; active packages. |
| GET, POST | /business/advertisements | Approved business; own ads and submissions. |
| PATCH | /business/advertisements/:id | Approved business; own draft edits. |
| GET | /business/advertisements/:id/metrics | Business member, own campaign. |
| GET | /advertisements | Published paid placements; approved and valid dates, labeled. |
| GET, PATCH | /admin/businesses, /admin/businesses/:id | SUPER_ADMIN; verification decision. |
| GET, POST, PATCH | /admin/advertisement-packages, /admin/advertisement-packages/:id | SUPER_ADMIN; package configuration. |
| GET, PATCH | /admin/advertisements, /admin/advertisements/:id | SUPER_ADMIN; approval and moderation. |

**Central administration — Abdisa ketema**

| Method | Path | Access and purpose |
|---|---|---|
| GET | /admin/dashboard, /admin/reports, /admin/audit-logs | SUPER_ADMIN; aggregate and audit. |
| GET, PATCH | /admin/settings | SUPER_ADMIN; approved platform configuration and audit. |
| GET | /health | Public process health. |

Administration reporting uses inclusive UTC calendar date parameters `from` and `to` (YYYY-MM-DD). The default period is the most recent 30 calendar days, with a maximum of 366 days. Dashboard marketplace metrics and moderation queues are current counts, while revenue and recent audit activity use the selected dates. Reports include revenue and counts grouped by current order, listing, verification submission, promotion and advertisement status for records created in the selected period.

Revenue is grouped by currency and returned as exact minor-unit strings: `commissionMinor` (recorded commissions excluding cancelled, declined or fully refunded orders), `promotionMinor` and `advertisementMinor` (successful campaign payment records), and their sum `platformRevenueMinor`. `grossSalesMinor` and `refundsMinor` are separately displayed successful order payment and refund amounts. These reports reflect the recorded financial data and its creation dates. Settlement and reconciliation decisions remain in the payments module.

Audit logs accept `from`, `to`, `q`, `action`, `targetType`, `page` and `limit`. The response returns actor identifier and display name, action, target identifier/type and timestamp, with internal metadata omitted. Audit entries are ordered newest first.

The initial operational settings response is `{ values: { platformName, supportEmail, supportNotice }, updatedAt }`. PATCH accepts a partial object of those three string keys. Platform name is required when submitted (2–80 characters), support email is optional and validated if present, and support notice is limited to 500 characters. Each actual change is committed with a `PLATFORM_SETTING_UPDATED` audit event in the same transaction. Unknown keys and malformed values are rejected.

## Cross-module service handoffs

| Contract | Provider | Consumers |
|---|---|---|
| Shared `getIdentity(res)`, `requireVerifiedStudent`, `requireRole` and `getDb()` | Abdisa (already scaffolded) | Every backend feature |
| Authentication `POST /auth/login` response containing session token, expiry, and safe `user: { id, role, verificationStatus }` matching each app's Session type. Use `useSession()` to store it temporarily. | ibnuwaba | Both React applications and all guarded modules |
| Product lookup / publish state; order reads product and locks/conditionally updates reservation in a transaction. | Abdi + Tehdi | Orders, messages, promotions |
| Agreed order state transition helper in `orders/service.ts` accepting transaction client, order ID, expected status, new status and actor/reason. | Tehdi | Payments and disputes |
| `createNotification` service in `notifications/service.ts` accepting user ID, type and safe payload; allow transaction context when appropriate. | Yesuf | All business domains |
| Verified payment event service in `payments/service.ts` identifies exactly one order or campaign payment, verifies provider result and writes idempotently. | Anwar | Orders and paid campaigns |
| `recordAudit(entry, transaction?)` in `administration/service.ts` accepts actor ID, action, target and safe metadata; participates in sensitive transaction writes. This helper is scaffolded. | Abdisa | All admin and financial actions |

Service contracts other than common foundation helpers are planned handoffs. Agree on their typed signatures and merge the owning service before linking dependent feature branches. Payment-provider raw body verification and storage adapters need a lead-reviewed shared integration PR when providers are selected.
