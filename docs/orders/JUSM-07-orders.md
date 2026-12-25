# JUSM-07 · Order requests and reservation

**Owner:** Tehdi Seid (`@tehdi-seid`)  
**Branch:** `feat/jusm-07-orders`  
**Scope:** order requests, buyer/seller order views, seller response, reservation and the payment transition handoff.

This implementation follows the existing shared schema and API conventions. It does not add or edit Prisma models or migrations. The `Order`, `OrderItem`, `OrderStatusHistory` and `Product` models and the PostgreSQL partial unique index are already part of the initial schema.

## API

All endpoints use `/api/v1` and the shared `Authorization: Bearer <session-token>` authentication.

| Method | Endpoint | Access | Behavior |
|---|---|---|---|
| `POST` | `/orders` | Verified student | Accepts only `{ "productId": "<uuid>" }`; derives seller, price, currency, title and condition from the published product; creates order, immutable item snapshot and initial history entry in one serializable transaction. |
| `GET` | `/orders?page=1&limit=20` | Authenticated order participant | Returns only orders where the current user is buyer or seller. |
| `GET` | `/orders/:id` | Buyer or seller | Returns an order only to its participants. Other users receive 404. |
| `PATCH` | `/orders/:id/seller-response` | Verified seller | Accept body `{ "decision": "ACCEPT" }` or `{ "decision": "DECLINE", "reason": "..." }`. |
| `GET` | `/admin/orders?page=1&limit=25` | Super Administrator | Returns paginated order oversight data. |

Success responses use `{ "data": ... }`. Monetary amounts are decimal-free integer minor-unit strings, not JavaScript floating-point values. List responses use `{ items, page, limit, total }`.

## Reservation rules

1. A buyer cannot request their own product.
2. Only a currently `PUBLISHED` product can receive a new request.
3. Requests can coexist while the product is published and all orders are `REQUESTED`.
4. Seller acceptance conditionally changes the product from `PUBLISHED` to `RESERVED` and the selected order from `REQUESTED` to `AWAITING_PAYMENT` in the same serializable transaction.
5. The transaction declines every other `REQUESTED` order for that product and records a history entry for each one.
6. The PostgreSQL partial unique index `one_reserved_or_sold_order_per_product` remains the final database-level guard against multiple reserving/completed orders.
7. A decline only changes the selected order and records the seller's reason. It does not change product availability.
8. All state changes use a conditional expected-status update. Repeated or stale actions return a conflict instead of overwriting a newer state.

## Payment handoff

`backend/src/modules/orders/service.ts` exports:

```ts
transitionOrderStatus(tx, {
  orderId,
  expectedStatus: 'AWAITING_PAYMENT',
  newStatus: 'PAID',
  actorId,
  reason,
})
```

The caller must supply its current `Prisma.TransactionClient`. The helper returns `true` only when the expected status was changed and the history row was written; it returns `false` when the order is missing or its status has already changed. The helper rejects transitions outside the documented lifecycle map. It also releases a reserved product back to `PUBLISHED` on `CANCELLED`, and marks it `SOLD` on `COMPLETED`, in the same transaction. Anwar's payment service must call it inside the same transaction as verified payment writes; a browser redirect must never call it.

## Frontend behavior

- `/orders` lists the signed-in user's purchases and sales and includes a product-ID request form for the initial integration stage.
- `/orders/:orderId` shows the immutable product snapshot, participant names, status and history. Only the seller sees accept/decline controls for a `REQUESTED` order.
- The admin `/orders` page shows paginated all-order oversight data and requires a Super Administrator session.
- `/orders/:orderId/delivery` remains the existing delivery placeholder; delivery belongs to JUSM-09 and is intentionally not implemented in this ticket.

When JUSM-04 is merged, its product details page should call the exported `createOrder(productId, token)` API helper from its product purchase action. No catalog-owned file is changed in this ticket.

## Setup

From the repository root, install dependencies:

```powershell
npm ci --prefix backend
npm ci --prefix frontend
npm ci --prefix admin-dashboard
```

Configure `backend/.env` from `backend/.env.example` with a local PostgreSQL `DATABASE_URL`, then apply the existing migration and generate the Prisma client:

```powershell
npm run db:validate --prefix backend
npm run db:deploy --prefix backend
npm run db:generate --prefix backend
```

Run the applications in separate terminals:

```powershell
npm run dev --prefix backend
npm run dev --prefix frontend
npm run dev --prefix admin-dashboard
```

## Tests and verification

The order integration test uses synthetic records and requires a dedicated database whose database name ends in `_test`. Never point it at a shared, staging or production database.

```powershell
# DATABASE_URL must point to an isolated PostgreSQL database ending in _test
Set-Location backend
npx tsx --test src/modules/orders/orders.test.ts
Set-Location ..

npm run build --prefix backend
npm run db:validate --prefix backend
npm run build --prefix frontend
npm run lint --prefix frontend
npm run build --prefix admin-dashboard
npm run lint --prefix admin-dashboard
```

The integration test covers request validation, server-derived price and seller, order snapshot/history, participant-only reads, concurrent seller acceptance, automatic decline of competing requests, seller decline, state-transition handoff (including reservation release on cancellation), and admin authorization.

## Dependencies and integration notes

JUSM-03 (registration/session/verification) and JUSM-04 (catalog publication) are prerequisites in the backlog. In the uploaded repository snapshot, their backend routes and services are still scaffold placeholders. JUSM-07 therefore implements against the shared auth and Prisma contracts but cannot provide a fully working live buyer journey until those prerequisite tickets are merged and test users/products can be created through their APIs.

The notification service is owned by Yesuf (JUSM-06) and is not implemented in the uploaded snapshot. Seller/buyer notification delivery is intentionally left for the agreed `createNotification` handoff rather than creating a competing notification implementation.

No database schema or migration change is required for this ticket. If later integration demonstrates a missing invariant, coordinate a separate schema change with Abdisa, the database owner.
