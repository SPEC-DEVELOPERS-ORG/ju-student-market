# 10 · Git, branch and review workflow

The repository uses one default branch, `main`. Abdisa ketema (`@devabdisa`) coordinates integration and performs merges. Every other collaborator works on task branches; each PR has one accountable owner.

## Start one assigned ticket

Read [ownership](08-team-assignments.md), [backlog](09-task-backlog.md) and [contracts](03-contracts.md). Use the [API development guide](11-api-development-guide.md) for backend work and the [UI design guide](12-ui-design-guide.md) for UI work, including their AI prompt templates. Check that the prerequisite work has merged. From your local repository:

```bash
git switch main
git pull --ff-only origin main
git switch -c feat/jusm-02-student-auth
```

Edit your task's files only. Use your feature folder's existing routes, service, controller, validation, pages, types and API helpers. If you need to modify shared configuration, dependency files, Prisma schema/migrations, another person's module, or global route registration, request a small reviewed shared change from Abdisa before editing. Never copy another feature's code or create a second Prisma client.

## Commit and request review

```bash
git status --short
git add -- backend/src/modules/auth frontend/src/features/auth admin-dashboard/src/features/auth
git diff --cached
git commit -m "feat(auth): implement student registration and login"
git push -u origin feat/jusm-02-student-auth
```

Open a PR on GitHub targeting main. Use a title like `JUSM-02 · Student authentication`. The PR template asks for the ticket, changed behavior, file ownership, verification and handoff. Use synthetic information in screenshots and examples. Request Abdisa's review.

## Incorporate main while your branch is open

```bash
git fetch origin
git merge origin/main
```

Resolve conflicts only in the agreed files with the owner. If the conflict involves schema, shared config or another student's work, contact Abdisa and the affected owner, then commit the agreed result. Regenerate Prisma Client after a merged schema change. Run the app checks again and push the updated branch.

## Merge procedure (Abdisa)

1. Review the changed file list against the task scope.
2. Check prerequisites, API contracts, security/business rules, and relevant test results. Request fixes on the feature branch.
3. Once the latest main is incorporated and CI/review pass, squash-merge the PR into main and delete the merged feature branch using GitHub.
4. Notify dependent feature owners to pull main. They should branch from it for the next ticket.

The repository includes a CODEOWNERS file, PR template and CI workflow. On GitHub, configure a main-branch protection rule or ruleset to require pull requests, the relevant CI checks and your review and to restrict direct updates according to the organization's permissions. These repository settings must be enabled separately; the checked-in files alone do not enforce them.
