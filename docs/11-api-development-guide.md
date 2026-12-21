# 11 · API development and AI prompt guide

Every developer follows the same Express, TypeScript, Prisma and PostgreSQL conventions. The [REST API contracts](03-contracts.md) define endpoint paths, access and response formats. The [team assignments](08-team-assignments.md) and [task backlog](09-task-backlog.md) define each developer's file scope.

## 1. Feature structure

Use the starter directory already assigned to your feature under `backend/src/modules/<feature>/`.

| File | Responsibility |
|---|---|
| `routes.ts` | Register the HTTP method, relative path, access guards and controller on the exported feature router. |
| `validation.ts` | Parse and validate external body, route parameters and query parameters. Produce typed validated inputs or field errors. |
| `controller.ts` | Read validated request input and the authenticated identity, invoke a service, and send the agreed HTTP response. |
| `service.ts` | Implement business rules, object ownership, database reads/writes and transactions. Return explicitly selected response data. |

Keep routes and controllers small. Build independent, named service functions around the actual feature behavior. Add feature-specific types or tests within the assigned module when needed. Coordinate shared dependencies, Prisma schema and migration changes, root routing, shared middleware, and cross-module interface changes with Abdisa.

## 2. Shared helpers and coding conventions

| Existing file | Use |
|---|---|
| `backend/src/shared/db.ts` | `getDb()` provides the shared Prisma Client. |
| `backend/src/shared/auth.ts` | `requireAuth`, `requireVerifiedStudent`, `requireRole(...)` and `getIdentity(res)` provide server-side identity and access checks. |
| `backend/src/shared/http.ts` | `sendData(res, data, status)` produces the success envelope. Throw `ApiError` for known errors; the central handler formats the error envelope. |
| `backend/src/modules/administration/service.ts` | `recordAudit(entry, transaction?)` records sensitive administrative and financial actions. |

- Use clear camelCase variables and function names, PascalCase types, and the existing kebab-case module folders. Backend TypeScript uses ESM imports with `.js` extensions.
- Use explicit input and public response types. Treat request JSON as untrusted and validate it before using it. Avoid `any`, unnecessary type assertions, implicit conversions, and duplicated validation or business rules.
- Register paths relative to `/api/v1`. The existing application already mounts feature routers. The dedicated payment webhook router receives raw bytes.
- Use the generated Prisma models and enums inside services. Return public DTOs with explicit field selection so passwords, private contact details, verification evidence and provider credentials stay restricted.
- Use the existing session model. Obtain the user ID and role from the authenticated identity. Check record ownership and linked business membership inside the service.
- Use the established validation and pagination formats. Add validation libraries or other dependencies through a shared change approved by Abdisa.

## 3. Request and response patterns

Use resource-oriented nouns and the exact endpoint paths in the contract.

| Operation | Typical method | Success |
|---|---|---|
| List or retrieve | GET | 200 |
| Create | POST | 201 |
| Update or change state | PATCH | 200 |
| Remove own eligible record | DELETE | 204 |

A valid successful creation uses the shared envelope, for example a product draft.

```json
{
  "data": {
    "id": "product-id",
    "title": "Scientific Calculator",
    "priceMinor": "120000",
    "currency": "ETB",
    "status": "DRAFT"
  }
}
```

Validation failures use stable error codes and safe field-level messages.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please correct the highlighted fields.",
    "fields": {
      "title": "Title is required."
    }
  }
}
```

Use `sendData(res, data, 201)` for creation, `sendData(res, data)` for regular success, and `res.status(204).end()` for a no-content response. For a paginated list, pass `{ items, page, limit, total }` to `sendData`. Keep status codes consistent with section 03.

For a known error, use a meaningful code and safe message.

```ts
throw new ApiError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', {
  title: 'Title is required.',
})
```

Allow unexpected asynchronous errors to reach the centralized Express error handler. Log operational information according to the shared logging policy and avoid returning internal exception details to the caller.

## 4. Data and business rules

- Check permissions and valid lifecycle states for every mutation. Resolve the actual seller, price, order participants and financial eligibility on the backend.
- Use the existing relational models, exact integer minor units for money, explicit currency and ISO timestamps. Preserve string representations of monetary values in API responses.
- Use database transactions and conditional updates for operations that must succeed together. A purchase reservation, state history, verified provider event or financial movement must remain consistent under retries and concurrent requests.
- Keep provider verification and reconciliation in the payments module, and treat a browser redirect as a request for server-side status checking. Record provider-confirmed transitions idempotently.
- Use existing module handoffs for notifications and audit entries. Preserve the agreed private media and evidence access boundaries.

## 5. Copyable AI prompt for each API task

Fill in the ticket details before using the prompt with a coding assistant. Keep the relevant repository files and contract available to the assistant.

```text
You are implementing a JU Student Market backend feature in our shared repository.

Ticket: [JUSM ticket ID and title]
Owner: [GitHub username]
Feature module: backend/src/modules/[feature]/
Assigned files: [exact paths from docs/08-team-assignments.md]
API endpoints and acceptance criteria: [copy from docs/03-contracts.md and docs/09-task-backlog.md]

Read docs/02-architecture.md, docs/03-contracts.md, docs/04-database.md,
docs/08-team-assignments.md, docs/09-task-backlog.md and
docs/11-api-development-guide.md before making changes.

Use our existing Express, TypeScript, Prisma and PostgreSQL foundation.
Implement the feature through its existing routes.ts, validation.ts,
controller.ts and service.ts files. Use the existing exported router and
relative API paths. Keep controllers thin and business rules in services.

Reuse getDb(), ApiError, sendData(), and the appropriate authentication
and role guards. Validate body, route and query inputs and check resource
ownership and state. Explicitly select response fields and use the agreed
JSON envelope, status codes, pagination and integer minor-unit money strings.
Use transactions and idempotency wherever related writes or retries need
consistent results. Record sensitive actions with the shared audit helper.

Work within the assigned feature files. If a shared schema, dependency,
configuration, route registry or another owner's module needs modification,
describe the required handoff to Abdisa before changing those files.
Preserve existing contracts and unrelated behavior. Use synthetic data.

Implement the actual requested behavior with readable, typed, maintainable
code. Handle valid, invalid, unauthorized, missing and conflicting requests.
Run npm run db:validate --prefix backend and npm run build --prefix backend.
Exercise the endpoint against a local test database when available.
Report the changed files, request/response examples, verification results
and outstanding integration dependencies.
```

## 6. Review checklist

- Endpoint method, path, inputs, outputs and authorization match the contract.
- Code is inside the assigned module and uses shared helpers.
- Validation, ownership, lifecycle states, transaction consistency and duplicate requests are handled.
- Error messages and selected response fields are safe.
- The backend builds and the Prisma schema validates.
- Acceptance checks use synthetic data, and actual test results are included in the PR.
