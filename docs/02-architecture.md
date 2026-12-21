# 02 · Architecture and shared foundation

## System shape

The team has one Express modular monolith and two independent React applications. All backend business rules run in Express. PostgreSQL stores relational records; approved external file storage will store media and evidence. Both browsers call the same versioned REST API.

```mermaid
flowchart LR
    S[Student and business browser] --> WEB[frontend / React]
    A[Super Administrator browser] --> ADMIN[admin-dashboard / React]
    WEB --> API[Express /api/v1]
    ADMIN --> API
    API --> AUTH[Session, identity and authorization]
    API --> MOD[Marketplace feature modules]
    AUTH --> DB[(PostgreSQL via Prisma)]
    MOD --> DB
    MOD --> FILE[Approved object storage]
    MOD --> PAY[Approved payment provider]
    MOD --> NOTIFY[Notification / delivery integrations]
```

| Layer | Location | Responsibility |
|---|---|---|
| Student and advertiser web app | `frontend/src/features/` | Pages, feature API calls, forms and user feedback. |
| Admin dashboard | `admin-dashboard/src/features/` | Domain-specific administrator interfaces and reports. |
| Express application | `backend/src/app.ts`, `backend/src/server.ts` | Common middleware, router registration, health and server startup. |
| Backend domains | `backend/src/modules/<feature>/` | Route definitions, validation, controller orchestration and business services. |
| Shared backend | `backend/src/shared/` | One Prisma client, session handling, access guards and API error helpers. |
| Database | `backend/prisma/` | Central schema, reviewed migrations and database invariants. |
| Shared web | Each app's `src/shared/`, `src/App.tsx`, `vite.config.ts` | Route composition, request helper, shared UI shell and local API proxy. |

## Feature-first structure

```text
backend/src/modules/catalog/
  routes.ts       # Express route paths and guards
  controller.ts   # HTTP handlers
  validation.ts   # validate external input
  service.ts      # database/business operations
frontend/src/features/catalog/
  routes.tsx      # route entries owned by this feature
  api.ts          # calls this feature's API
  types.ts        # public request/response types
  pages/          # feature pages
admin-dashboard/src/features/catalog/
  routes.tsx
  api.ts
  types.ts
  pages/
```

Every module has ready-to-edit files. New feature-specific components or tests can be added within the owner's feature area. Abdisa owns shared entry points, navigation, global styles, config files, CI, the database schema and migrations. Existing routers and page entries are wired centrally, so a feature can be implemented without editing the root application files.

## Shared contracts

- Backend imports use ESM with `.js` extensions for TypeScript files. Call `getDb()` in a service for Prisma access. Do not instantiate a separate client in a module.
- Express controllers use `sendData` and `ApiError` from `backend/src/shared/http.ts`. Add ownership and role guards to routes.
- The foundation proposes opaque server-managed bearer sessions. `backend/src/shared/auth.ts` hashes issued tokens, resolves valid sessions from PostgreSQL, reads active account and verification status, and exposes access guards. The identity owner implements password registration, login, logout, token handoff, rate limiting and secure UI session handling. Token lifetime and production session policy need lead approval.
- Each app's `src/shared/http.ts` provides `apiRequest<T>(path, options, token)`. The companion `src/shared/session.ts` and `src/shared/SessionProvider.tsx` provide `useSession()` for in-memory session state, with `setSession` after sign-in and `clearSession` after logout or expiry. During development Vite forwards `/api` to port 4000. Production hosting must provide the equivalent same-origin API path or a reviewed cross-origin setup.
- Request fields must be validated before calling a service. Media metadata goes in PostgreSQL, binary objects in approved storage. Do not expose storage credentials or restricted object URLs in public data.
- Modules use explicit service contracts for notifications, video requests, reservation and provider-confirmed state changes. Agree on changes in a small lead-reviewed PR before dependent PRs implement them.

## Technical decisions and remaining integrations

| Decision | Approach |
|---|---|
| Application structure | React + Vite + TypeScript in the two web projects; Express modular monolith in the backend. |
| Database | PostgreSQL, Prisma Client with PostgreSQL adapter, committed migration history. |
| Roles | STUDENT, SUPER_ADMIN and BUSINESS_ADVERTISER. Buyer/seller is determined by the related order. Campus is reference data. |
| API | `/api/v1`, JSON contracts, shared error envelopes, exact money representations, consistent validation and authorization. |
| Media | Object storage provider, file type/size limits and upload processing TBD; preserve the primary and all additional videos. |
| Payments | Provider TBD. Verify server-side and design idempotent callbacks, refunds and settlement with the approved provider before enabling real transactions. Capture raw webhook bytes when required by that provider. |
| Deployment | Three processes or deployments, separate local/staging/production databases and secrets; hosting provider TBD. |

See the [API contracts](03-contracts.md), [database design](04-database.md) and [file ownership](08-team-assignments.md). Follow the [API development guide](11-api-development-guide.md) and the [UI design system](12-ui-design-guide.md) for implementation conventions and copyable AI prompts.
