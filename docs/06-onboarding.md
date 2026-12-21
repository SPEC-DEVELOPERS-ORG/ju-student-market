# 06 · Developer onboarding

## Prerequisites

Install Git, Node.js 24 with npm and PostgreSQL (the CI baseline is PostgreSQL 16). Use a private local PostgreSQL database for development. Docker can be used if already available, or install PostgreSQL locally. Check your versions with `git --version`, `node --version` and `npm --version`.

## Clone and install

From a directory outside the repository:

```bash
git clone https://github.com/SPEC-DEVELOPERS-ORG/ju-student-market.git
cd ju-student-market
git switch main
git pull --ff-only origin main
```

Install the three apps from the root:

```bash
npm ci --prefix backend
npm ci --prefix frontend
npm ci --prefix admin-dashboard
```

Create a local PostgreSQL database named `ju_student_market` (or choose your own local database name). Copy `backend/.env.example` to `backend/.env` and replace the example connection URL with your actual local PostgreSQL credentials. In PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
```

The env file is ignored by Git. Create the database through your PostgreSQL tool; Prisma migrations create the application tables inside it.

```bash
cd backend
npm run db:validate
npm run db:deploy
npm run db:generate
```

To populate a fresh local database with two fictional campuses, academic options and categories for feature development, run `npm run db:seed-demo` in the backend. This seed intentionally creates no real student accounts or official university data. Run it only on a local or isolated test database.

## Run locally

Open one terminal per project from the repository root.

| Terminal | Command | URL |
|---|---|---|
| Backend | `npm run dev --prefix backend` | http://localhost:4000/api/v1/health |
| Marketplace | `npm run dev --prefix frontend` | http://localhost:5173 |
| Admin dashboard | `npm run dev --prefix admin-dashboard` | http://localhost:5174 |

The health endpoint returns `{"status":"ok"}` when Express is running. It is a process health signal. Prisma validation and migrated database checks are separate. Feature pages initially show implementation placeholders, and feature APIs are ready to register in their own routers.

## Before opening a PR

Follow the [API development and AI prompt guide](11-api-development-guide.md) for Express features and the [UI design system and AI prompt guide](12-ui-design-guide.md) for both React applications. These guides contain the common coding and visual standards and a reusable prompt for your assigned ticket. The shared global styles already provide the typography, colors and spacing tokens.

Run the checks appropriate for your changed applications.

```bash
npm run build --prefix backend
npm run db:validate --prefix backend
npm run build --prefix frontend
npm run lint --prefix frontend
npm run build --prefix admin-dashboard
npm run lint --prefix admin-dashboard
```

Use the exact files in [team assignments](08-team-assignments.md) and [backlog](09-task-backlog.md). Do not commit `.env`, generated Prisma output, node_modules, build output, actual student data, real verification documents or provider secrets.

Start feature work from current main after the shared foundation is merged. Read the [Git workflow](10-git-workflow.md). Use synthetic local data; the project currently has no real university reference data, student accounts or configured storage/payment provider.
