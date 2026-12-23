# 08 · Team assignments and exact file ownership

These are the seven owner assignments for JU Student Market, using the GitHub collaborators supplied by Abdisa. Six student feature owners build their assigned modules, while Abdisa controls shared integration and merges. Each feature has an independent backend folder, web feature folder, and admin feature folder where applicable.

| Team member | GitHub | Responsibility | First ticket |
|---|---|---|---|
| **Abdi Abduljebar** | @abdiabduljebar16-ship-it | Catalog, product media, discovery and favorites | JUSM-04 |
| **Anwar Aliyi** | @Anwar-Aliyi | Payments, commission, refunds, payouts and ledger | JUSM-08 |
| **Abdisa ketema** | @devabdisa | Shared foundation, database, merge review, admin reporting and integration | JUSM-01 |
| **ibnuwaba** | @ibnuwaba | Account/session entry points, student verification and academic configuration | JUSM-02 |
| **Tehdi Seid** | @tehdi-seid | Orders, delivery, disputes and transaction reviews | JUSM-07 |
| **Yesuf** | @yesuf-star | Messaging, notifications and student promotions | JUSM-06 |
| **Seid Shafi** | @seid-shafi | Business applications, advertiser verification and business advertising | JUSM-13 |

## File ownership rule

Every selected module below already has the following files in the repository:

- Backend: `routes.ts`, `controller.ts`, `service.ts`, `validation.ts` inside the exact module directory.
- Each web application: `routes.tsx`, `api.ts`, `types.ts` and the named files inside the feature's `pages/` directory.
- Add feature-only components, styles and tests under your feature's own directory. Ask Abdisa to review necessary shared changes before editing them.

The named path owners are responsible for implementation and maintenance. Abdisa reviews all changes. Use the [task backlog](09-task-backlog.md) for the order of work.

## Abdi Abduljebar · @abdiabduljebar16-ship-it

Catalog, product media, discovery and favorites.

### catalog

- Backend folder: `backend/src/modules/catalog/`
  - `routes.ts`, `controller.ts`, `service.ts`, `validation.ts`.
- frontend folder: `frontend/src/features/catalog/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/ProductsPage.tsx` — `/products`.
  - `pages/ProductDetailsPage.tsx` — `/products/:productId`.
  - `pages/SellPage.tsx` — `/sell`.
  - `pages/MyListingsPage.tsx` — `/my-listings`.
  - `pages/FavoritesPage.tsx` — `/favorites`.
- admin-dashboard folder: `admin-dashboard/src/features/catalog/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/ProductsPage.tsx` — `/products`.
  - `pages/CategoriesPage.tsx` — `/categories`.

## Anwar Aliyi · @Anwar-Aliyi

Payments, commission, refunds, payouts and ledger.

### payments

- Backend folder: `backend/src/modules/payments/`
  - `routes.ts`, `controller.ts`, `service.ts`, `validation.ts`.
- frontend folder: `frontend/src/features/payments/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/CheckoutPage.tsx` — `/orders/:orderId/payment`.
  - `pages/PaymentHistoryPage.tsx` — `/payments`.
- admin-dashboard folder: `admin-dashboard/src/features/payments/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/PaymentsPage.tsx` — `/payments`.
  - `pages/RefundsPage.tsx` — `/refunds`.
  - `pages/PayoutsPage.tsx` — `/payouts`.
  - `pages/CommissionPage.tsx` — `/commission`.

## Abdisa ketema · @devabdisa

Lead / sole integration merger. Owns the following shared files and directories:

| Area | Files |
|---|---|
| Database | `backend/prisma/schema.prisma`, `backend/prisma/migrations/`, `backend/prisma/seed-demo.ts`, `backend/prisma.config.ts`, `backend/src/shared/db.ts` |
| Backend integration | `backend/src/app.ts`, `backend/src/server.ts`, `backend/src/shared/auth.ts`, `backend/src/shared/http.ts`, `backend/.env.example` |
| Web integration | `frontend/src/App.tsx`, `frontend/src/main.tsx`, `frontend/src/index.css`, `frontend/src/shared/`, `frontend/vite.config.ts` and matching paths under `admin-dashboard/` |
| Build and CI | Each app's `package.json`, `package-lock.json`, TypeScript/tool config, `.gitignore`, `.github/`, `README.md`, `docs/` |

Feature-owned files for central administration:

### administration

- Backend folder: `backend/src/modules/administration/`
  - `routes.ts`, `controller.ts`, `service.ts`, `validation.ts`.
- admin-dashboard folder: `admin-dashboard/src/features/administration/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/DashboardPage.tsx` — `/`.
  - `pages/ReportsPage.tsx` — `/reports`.
  - `pages/AuditLogsPage.tsx` — `/audit-logs`.
  - `pages/SettingsPage.tsx` — `/settings`.

## ibnuwaba · @ibnuwaba

Account/session entry points, student verification and academic configuration.

### auth

- Backend folder: `backend/src/modules/auth/`
  - `routes.ts`, `controller.ts`, `service.ts`, `validation.ts`.
- frontend folder: `frontend/src/features/auth/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/LoginPage.tsx` — `/login`.
  - `pages/RegisterPage.tsx` — `/register`.
- admin-dashboard folder: `admin-dashboard/src/features/auth/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/LoginPage.tsx` — `/login`.

### students

- Backend folder: `backend/src/modules/students/`
  - `routes.ts`, `controller.ts`, `service.ts`, `validation.ts`.
- frontend folder: `frontend/src/features/students/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/ProfilePage.tsx` — `/profile`.
  - `pages/VerificationPage.tsx` — `/verification`.
- admin-dashboard folder: `admin-dashboard/src/features/students/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/StudentsPage.tsx` — `/students`.
  - `pages/VerificationsPage.tsx` — `/verifications`.
  - `pages/AcademicConfigPage.tsx` — `/academic-config`.

## Tehdi Seid · @tehdi-seid

Orders, delivery, disputes and transaction reviews.

### orders

- Backend folder: `backend/src/modules/orders/`
  - `routes.ts`, `controller.ts`, `service.ts`, `validation.ts`.
- frontend folder: `frontend/src/features/orders/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/OrdersPage.tsx` — `/orders`.
  - `pages/OrderDetailsPage.tsx` — `/orders/:orderId`.
  - `pages/DeliveryPage.tsx` — `/orders/:orderId/delivery`.
- admin-dashboard folder: `admin-dashboard/src/features/orders/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/OrdersPage.tsx` — `/orders`.

### disputes

- Backend folder: `backend/src/modules/disputes/`
  - `routes.ts`, `controller.ts`, `service.ts`, `validation.ts`.
- frontend folder: `frontend/src/features/disputes/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/DisputePage.tsx` — `/disputes/:disputeId`.
  - `pages/OpenDisputePage.tsx` — `/orders/:orderId/dispute`.
  - `pages/ReviewPage.tsx` — `/orders/:orderId/review`.
- admin-dashboard folder: `admin-dashboard/src/features/disputes/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/DisputesPage.tsx` — `/disputes`.

## Yesuf · @yesuf-star

Messaging, notifications and student promotions.

### messaging

- Backend folder: `backend/src/modules/messaging/`
  - `routes.ts`, `controller.ts`, `service.ts`, `validation.ts`.
- frontend folder: `frontend/src/features/messaging/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/MessagesPage.tsx` — `/messages`.
  - `pages/ConversationPage.tsx` — `/messages/:conversationId`.

### notifications

- Backend folder: `backend/src/modules/notifications/`
  - `routes.ts`, `controller.ts`, `service.ts`, `validation.ts`.
- frontend folder: `frontend/src/features/notifications/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/NotificationsPage.tsx` — `/notifications`.

### promotions

- Backend folder: `backend/src/modules/promotions/`
  - `routes.ts`, `controller.ts`, `service.ts`, `validation.ts`.
- frontend folder: `frontend/src/features/promotions/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/PromotionsPage.tsx` — `/promotions`.
- admin-dashboard folder: `admin-dashboard/src/features/promotions/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/PromotionsPage.tsx` — `/promotions`.

## Seid Shafi · @seid-shafi

Business applications, advertiser verification, business advertising packages and campaigns. Seid owns JUSM-13 and coordinates advertiser registration with ibnuwaba, verified advertising payments with Anwar, and notifications with Yesuf.

### business-ads

- Backend folder: `backend/src/modules/business-ads/`
  - `routes.ts`, `controller.ts`, `service.ts`, `validation.ts`.
- frontend folder: `frontend/src/features/business-ads/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/BusinessPage.tsx` — `/business`.
  - `pages/BusinessApplicationPage.tsx` — `/business/apply`.
  - `pages/AdvertisementsPage.tsx` — `/business/ads`.
- admin-dashboard folder: `admin-dashboard/src/features/business-ads/`
  - `routes.tsx`, `api.ts`, `types.ts`.
  - `pages/BusinessesPage.tsx` — `/businesses`.
  - `pages/AdvertisementsPage.tsx` — `/advertisements`.

## Handoffs between owners

1. Abdisa lands shared schema, sessions, transport and route composition. Changes to database models are a central PR so other developers can regenerate and continue.
2. ibnuwaba implements identity and academic configuration. Abdi and Tehdi use the verification guard and its identity fields; they do not reimplement authentication.
3. Abdi supplies product data and listing/media behavior. Tehdi consumes the agreed product/price and reservation contract; Yesuf uses safe product details for conversations and promotion pages.
4. Tehdi owns order transitions and dispute decisions. Anwar consumes the reviewed transition helper when payment or settlement outcomes need to advance an order.
5. Yesuf implements notification delivery and student promotion workflows. Seid owns the separate business application and advertising workflows. Other modules call Yesuf's agreed notification service; Anwar implements provider-verified payment events for all three revenue streams.
6. Abdisa implements common audit helpers, central summaries and integrated review. Every domain owner provides their own admin pages and API routes.

If a change requires a shared file, the affected owner opens or updates a task and tells Abdisa which contract needs to change. Abdisa lands it first or reviews a dedicated shared PR before the dependent ticket continues.

No two students have been assigned the same feature directory. Shared dependencies still require communication, review, and regular sync with main.
