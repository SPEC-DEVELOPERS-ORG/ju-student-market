# JU Student Market development instructions

Read the project documentation relevant to the assigned task before editing.

- [Feature ownership](docs/08-team-assignments.md) and [ticket backlog](docs/09-task-backlog.md) identify the developer, approved feature folders, exact starter files, dependencies and acceptance criteria.
- For backend work, read the [architecture](docs/02-architecture.md), [API contracts](docs/03-contracts.md), [database design](docs/04-database.md) and [API development guide](docs/11-api-development-guide.md).
- For React work, read the [UI design guide](docs/12-ui-design-guide.md), the [API contracts](docs/03-contracts.md), and inspect the shared styles, router and API helpers in the applicable application.

Keep feature changes inside the assigned module or feature directory. Abdisa owns shared routing, configuration, database schema and migrations, common components and global styling. Coordinate a necessary shared change with the lead and affected feature owner.

Use the existing feature router, validator, controller and service in Express. Use the shared database and authentication helpers, validate inputs and resource ownership, and preserve the agreed API envelopes and exact money representations.

Use the UI design system in both React apps. Use DM Sans, regular 400 and medium 500 weights, with semibold 600 only for a prominent CTA. Use the shared cream, ink black (`#080402`) and burnt orange tokens. Keep feature styles scoped and provide accessible, responsive behavior and meaningful loading, empty and error states.

Run the relevant build, lint and validation commands from the [onboarding guide](docs/06-onboarding.md). Keep verification results and feature handoffs in the pull request. Follow the [Git workflow](docs/10-git-workflow.md).
