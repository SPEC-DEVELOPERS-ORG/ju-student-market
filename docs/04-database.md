# 04 · PostgreSQL and Prisma database design

## Shared schema

Abdisa maintains `backend/prisma/schema.prisma`, `backend/prisma.config.ts` and `backend/prisma/migrations/`. The initial schema and SQL migration cover the specification's relational model. The generated client is in `backend/src/generated/prisma/` and is ignored by Git. Use the shared `backend/src/shared/db.ts` client from feature services.

| Domain | Prisma models | Feature owner |
|---|---|---|
| Identity and academics | User, Session, StudentProfile, StudentVerification, Campus, College, Department, AcademicYear | ibnuwaba |
| Catalog | Category, Product, ProductImage, ProductVideo, ProductVideoRequest, Favorite | Abdi Abduljebar |
| Messaging and notifications | Conversation, ConversationParticipant, Message, MessageAttachment, Notification | Yesuf |
| Orders and delivery | Order, OrderItem, OrderStatusHistory, DeliveryRecord, DeliveryEvent | Tehdi Seid |
| Disputes and reviews | Dispute, DisputeEvidence, DisputeMessage, DisputeResolution, TransactionReview | Tehdi Seid |
| Payments | Payment, PaymentEvent, Commission, Refund, Payout, FinancialLedgerEntry | Anwar Aliyi |
| Student promotions | PromotionPackage, StudentPromotion, PromotionPayment | Yesuf, with Anwar owning provider verification |
| Business applications and advertising | Business, BusinessMember, BusinessVerification, AdvertisementPackage, Advertisement, AdvertisementPayment, AdvertisementEvent | Seid Shafi, with Anwar owning provider verification |
| Platform records | AuditLog, PlatformSetting | Abdisa ketema |

## Initial invariants

- UUID-string identifiers, foreign keys and explicit relationship names. Email and student university ID are unique. Normalize emails before storing or querying. Validate campus/college/department alignment against the academic configuration.
- Monetary values use PostgreSQL BIGINT integer minor units and an explicit three-letter currency. In API JSON, return monetary values as digit strings (for example `"120000"`) so clients retain exact precision. Confirm ETB provider conversion before financial integration.
- An order contains the canonical product reference and an immutable OrderItem snapshot of its title, agreed price and condition. Create order and snapshot in a transaction.
- The migration uses a partial unique index to permit only one reserving or completed order for a product. Requests may coexist before seller acceptance. Update order and product status together using a transaction and conditional update; decline competing requests on reservation.
- The migration restricts one primary video per product and a maximum primary duration of 60 seconds. Services validate actual uploaded media and publication policy. Additional videos use independent records.
- Payment attempts use idempotency keys and provider references. PaymentEvent has one source (order payment, promotion payment or advertisement payment) and a globally unique provider event reference per provider. Only verified events reach financial writes.
- Keep financial records append-oriented, including ledger events and status history. Refund totals, eligible payout totals and commission calculations must be validated transactionally against their sources. The partial unique index prevents more than one successful purchase payment per order.
- Conversation messages have a participant foreign key. API services still verify that the requester may access the conversation and linked product/order. Dispute evidence is restricted; one open or reviewed dispute per order is enforced.
- Review ratings are 1–5, self-review is disallowed and one review per order/reviewer is enforced. Completed-order and counterparty eligibility must be checked by the service.

## Transaction workflow

```mermaid
stateDiagram-v2
    [*] --> REQUESTED
    REQUESTED --> DECLINED
    REQUESTED --> AWAITING_PAYMENT
    AWAITING_PAYMENT --> PAID
    AWAITING_PAYMENT --> CANCELLED
    PAID --> PREPARING
    PREPARING --> IN_TRANSIT
    IN_TRANSIT --> DELIVERED
    DELIVERED --> ACCEPTED
    DELIVERED --> DISPUTED
    ACCEPTED --> COMPLETED
    DISPUTED --> ACCEPTED
    DISPUTED --> REFUNDED
    ACCEPTED --> REFUNDED
```

This is the proposed initial transition map. Tehdi and Anwar must agree on authorized cancellation, partial-refund and dispute outcomes before implementing financial transitions. Record every transition. A refund result or payout outcome may be asynchronous; preserve pending status until confirmed. A disputed order must not become payout eligible while the dispute is open.

## Migration workflow

1. Everyone applies reviewed migrations with `npm run db:deploy` in the backend and regenerates the client with `npm run db:generate`.
2. A developer needing a new field or relationship describes the model change, affected features and acceptance criteria in the issue/PR.
3. Abdisa updates the shared schema and creates a named migration against an isolated development database with `npm run db:migrate -- --name descriptive_name`. Review the SQL, preserve custom constraints and run migration/build checks.
4. Merge the schema PR first. Every dependent feature branch incorporates updated main and regenerates its client. Never edit an applied migration to change its behavior; add a new migration.
5. Keep developer databases separate and use only synthetic test data. The official campus/college/department inventory, verification evidence policy, provider credentials, retention policy and media storage settings are still to be confirmed.

The initial migration is created for a new PostgreSQL database. CI includes an isolated PostgreSQL service and applies the committed migrations. See [onboarding](06-onboarding.md) for local setup.
