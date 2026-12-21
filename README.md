# JU Student Market

**JU Student Market** is a centralized, university-focused online marketplace developed for **Jimma University** students across all five campuses, with a separate, isolated advertising system for approved external local businesses.

Built by **NEJM TEAM (6 Software Engineering Students)** using a **Modular Monolith** architecture. Marketplace participation requires student verification.

## Project structure

| Directory | Stack / purpose |
|---|---|
| `frontend/` | React, TypeScript, Vite and React Router. Student and advertiser web application. |
| `backend/` | Express, TypeScript, Prisma and PostgreSQL. Shared REST API and feature modules. |
| `admin-dashboard/` | React, TypeScript, Vite and React Router. Super Administrator application. |
| `docs/` | Implementation requirements, ownership, API contracts, database design and team workflow. |

Feature modules, pages and routes are scaffolded. The shared schema, initial migration, access helpers, database client and request helpers are in place. Feature owners implement their domain logic according to the backlog.

## Documentation

- [Product requirements](docs/01-requirements.md)
- [Architecture and shared foundation](docs/02-architecture.md)
- [REST API and integration contracts](docs/03-contracts.md)
- [PostgreSQL and Prisma database design](docs/04-database.md)
- [Delivery plan](docs/05-delivery-plan.md)
- [Developer onboarding](docs/06-onboarding.md)
- [Verification and readiness](docs/07-verification.md)
- [Team assignments and exact file ownership](docs/08-team-assignments.md)
- [Implementation backlog](docs/09-task-backlog.md)
- [Git and review workflow](docs/10-git-workflow.md)
- [API development and AI prompt guide](docs/11-api-development-guide.md)
- [UI design system and AI prompt guide](docs/12-ui-design-guide.md)
- [Original system design and architecture PDF](docs/JU%20Student%20Market.pdf)

## Quick start

Follow the [onboarding guide](docs/06-onboarding.md) to set up a local PostgreSQL database, copy the environment example, install the locked dependencies, and apply migrations. The development commands run from the repository root.

```bash
npm run dev --prefix backend
npm run dev --prefix frontend
npm run dev --prefix admin-dashboard
```

Use a separate terminal for each service. The student app runs on port 5173, the admin app on 5174, and the REST API on 4000.

Read the [file ownership map](docs/08-team-assignments.md) before starting a feature branch. Abdisa coordinates shared-file changes and merges PRs into main.
