# 01 · Product requirements

## Project context

JU Student Market is a responsive marketplace for verified Jimma University students across five campuses. One student account can buy and sell. Approved local businesses can purchase advertisements through their own restricted account. A centralized Super Administrator manages the platform.

The original [system design and architecture specification](JU%20Student%20Market.pdf) is retained for business context. The current implementation uses React, TypeScript, Vite, Express, Prisma and PostgreSQL. This documentation defines the implementation work and the initial shared contracts.

## Actors and scope

| Actor | Main work |
|---|---|
| Visitor | View permitted public pages and published products, register or sign in. |
| Student | Submit verification and manage their own profile. Verified students can list, browse, message, buy, sell and review. |
| Super Administrator | Verify students and businesses, moderate products, manage all campuses, review disputes and financial records, and access reports and audit records. |
| Business advertiser | Apply for approval and manage its own advertisements, packages and campaign payments. |
| External providers | Provide approved payment, delivery, media storage and notification capabilities. |

Product sales, internal messages, product videos, orders, delivery, refunds, payouts, reviews, promotions and business ads are in scope. Rentals, exchanges, campus-level administrators and native mobile apps are outside the initial scope.

## Functional requirements

The IDs match the source specification. Acceptance tests may be developed in slices.

| IDs | Requirement | Acceptance criteria | Owner |
|---|---|---|---|
| FR-01–05 | Identity, academic information, student verification | Registration validates required identity and campus/department/year data. A pending, rejected or suspended student cannot perform protected marketplace actions. Verification decisions are recorded with an administrator identity. | ibnuwaba |
| FR-06–10 | Product catalog and evidence | A verified student creates, edits and deactivates their own sale listing. A published physical product has valid images and one primary video of at most 60 seconds under the proposed policy. Extra requested videos are stored separately with uploader and timestamp. | Abdi Abduljebar |
| FR-11–12 | Discovery | Published products support search, campus/category/condition/price filters, sorting, pagination and verified-user favorites. Empty results and invalid parameters are handled. | Abdi Abduljebar |
| FR-13–14 | Private messaging | A conversation belongs to its participants and a product or order context. Users cannot read private conversations or expose student contact details in public product responses. Exceptional dispute evidence access is authorized and audited. | Yesuf |
| FR-15 | Purchase request | A verified buyer creates an order using the backend's product and price data. Seller response reserves the product atomically. Conflicting reservations are rejected. | Tehdi Seid |
| FR-16–18 | Payments | A provider-verified response establishes payment success. A browser redirect alone is insufficient. Duplicate callbacks produce one verified ledger movement. | Anwar Aliyi |
| FR-19–20 | Delivery and buyer acceptance | Authorized seller and buyer actions advance allowed order/delivery states and history. Buyer acceptance or a dispute follows recorded delivery. | Tehdi Seid |
| FR-21–24 | Financial settlement | Payout eligibility respects unresolved disputes and the approved provider model. Commission is calculated with exact money arithmetic. Full and partial refunds and payout failures are recorded, reconciled and audited. | Anwar Aliyi |
| FR-25–27 | Disputes and reviews | Participants submit dispute evidence; administrators resolve it with a recorded decision. A completed transaction supports one review per participant. | Tehdi Seid |
| FR-28–32, FR-36 | Promotions and business ads | Approved paid campaigns activate only after the required approval and provider-confirmed payment. Sponsored placements are labeled. Business accounts access only their own records. Student sales, student promotions and advertising payments are distinguishable. | Yesuf (student promotions), Seid Shafi (business ads); Anwar provides payment verification |
| FR-33 | Notifications | Users see important verification, message, order, delivery, dispute, payment and campaign events; notification failure does not change business states. | Yesuf |
| FR-34–35 | Central administration and audit | The Super Administrator sees platform-wide administrative operations. Sensitive actions are recorded with actor, target and timestamp. Gross sales are distinguishable from platform revenue. | Abdisa ketema; each feature owner delivers its domain admin pages |

## Quality requirements

- All protected operations require server-side authorization and resource ownership checks. Restrict uploads, identity records, messages and financial evidence; keep secrets server-side.
- Use exact integer minor units for money, database transactions and idempotent provider actions. Retain relevant audit, order and evidence history.
- Provide keyboard navigation, labeled controls, accessible status feedback, mobile and desktop layouts, and visible loading, error and empty states.
- Use a modular monolith with focused feature modules, object storage for media and appropriate indexed PostgreSQL queries.
- Confirm expected load, response targets, availability, recovery objectives, retention policy and applicable approvals before production.

See [verification](07-verification.md) for the test plan and [delivery](05-delivery-plan.md) for decisions that remain open.
