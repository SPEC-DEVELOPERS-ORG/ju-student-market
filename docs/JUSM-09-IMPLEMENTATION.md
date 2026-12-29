# JUSM-09 · Delivery and buyer acceptance implementation

## Development workflow implemented

The existing `DeliveryRecord`, `DeliveryEvent`, and `OrderStatusHistory` Prisma models are reused. No schema migration is required.

1. A verified seller can advance a `PAID` order to `PREPARING` and provide the delivery method.
2. The seller can advance `PREPARING` to `IN_TRANSIT`.
3. The seller can advance `IN_TRANSIT` to `DELIVERED`.
4. Only the buyer on that order can advance `DELIVERED` to `ACCEPTED`.
5. Each delivery milestone and order status change is recorded in the same database transaction.
6. Repeated or out-of-order transitions return HTTP 409. Non-participants and the wrong participant return HTTP 403.

## API requests

All routes use `/api/v1` and a bearer session token.

### `POST /orders/:id/delivery`

Seller only. Send this body for the first milestone:

```json
{
  "method": "In-person handover",
  "trackingReference": "HANDOVER-001",
  "evidenceStorageKey": "optional-existing-storage-key"
}
```

The `method` is required. `trackingReference` and `evidenceStorageKey` are optional. The API accepts a storage key reference only; it does not upload files. A real evidence upload/storage provider must be agreed before production.

Each successful call advances exactly one milestone based on the current order status. The seller should submit the same method on later updates; the original method is retained.

### `POST /orders/:id/acceptance`

Buyer only. Send an empty JSON object after the seller has recorded `DELIVERED`:

```json
{}
```

The order becomes `ACCEPTED`; this implementation does not initiate a payout or automatically complete the order.

## Explicit development assumptions / unresolved policy

- `In-person handover` is a UI default, not an approved exclusive delivery option.
- No inspection countdown, automatic acceptance, dispute timeout, or payout is triggered.
- The project delivery policy, supported delivery arrangements, inspection deadline, non-response behavior and dispute outcomes remain decisions for Abdisa, Tehdi and Anwar as stated in `05-delivery-plan.md`.
- JUSM-08 must provide the real verified payment transition to `PAID`; the integration test uses the existing shared transition helper with a synthetic payment event.

## Verification

The order integration test now covers seller authorization, buyer acceptance too early, all three seller milestones, buyer acceptance, event history, and duplicate acceptance. Run it against an isolated PostgreSQL database whose name ends in `_test`.

```powershell
npm run db:validate --prefix backend
npm run test:orders --prefix backend
npm run build --prefix backend
npm run build --prefix frontend
npm run build --prefix admin-dashboard
```
