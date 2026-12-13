# AGENTS.md: rules for AI in this project

<!-- HOW TO FILL THIS FILE
Write short, clear rules. AI reads this file before every task.
Replace every "Write here" line. Look at the assignment, Part 6, for examples.
Write rules about HOW to work. Do not write features here: features go in specs. -->

## 1. About the project
Ration Desk is a beginner-friendly web app for a Karachi welfare desk.
Volunteers register families, manage ration stock, distribute packages, and
produce monthly reports. The app uses only made-up names and test details.

## 2. Tech and folders
- Next.js (App Router) with TypeScript. Tests with Vitest.
- `app/` contains pages and React UI.
- `lib/ration-desk.ts` contains only business rules and data types.
- `tests/` contains Vitest test files.
- `specs/` contains feature specifications, plans, and ordered tasks.
- Each feature uses `spec.md`, `plan.md`, and `tasks.md` under its feature folder.

## 3. Commands
- Install: `npm install`
- Run the app: `npm run dev`, then open http://localhost:3000
- Run tests: `npm test`
- Watch tests: `npm run test:watch`
- Check the build: `npm run build`

## 4. How we work
- Read `CLIENT-BRIEF.md`, this file, the relevant spec, and `lib/ration-desk.ts`
  before changing code.
- Implement features in order: Families, Stock, Distribution day, Monthly report.
- Follow Spec-Driven Development: spec, plan, tasks, then implementation.
- Work one task at a time and stop after the task is verified.
- Write the failing test before the implementation.
- Ask for clarification when requirements are missing instead of inventing rules.

## 5. Code rules
- Keep business rules in `lib/ration-desk.ts`; no React, localStorage, database,
  or screen output belongs in this file.
- Preserve every exported name, input, output, and lead-defined contract in
  `lib/ration-desk.ts`.
- Use small named functions and clear TypeScript types.
- Do not use `any` or silently ignore validation or operation failures.
- Every action must return `{ ok: true, ... }` or
  `{ ok: false, error: "clear message" }`.
- Validation or distribution failure must save nothing and change no stock.
- Use semantic React components and simple beginner-readable code.
- Before changing Next.js APIs or conventions, read
  `node_modules/next/dist/docs/`.

## 6. Testing rules
- Add Vitest coverage for every client-brief rule R1 through R26.
- Tests cover CNIC, phone, area, family size, income, eligibility, duplicate
  CNIC, stock, packages, low stock, distribution, slips, reports, masking,
  CSV data, and atomic failures.
- A test must fail before the implementation and pass after it.
- Never delete or weaken a failing test to make the suite pass.
- Keep the setup test in `tests/setup.test.ts`.
- Run `npm test` and `npm run build` before every commit.

## 7. Git rules
- Never commit directly to `main`.
- Create a short-lived branch per feature or change.
- Keep pull requests limited to one feature or tightly related change.
- Link the relevant specification in the pull request.
- Use conventional commit messages such as `feat:`, `test:`, `fix:`, and `docs:`.
- Do not commit dependencies, build output, secrets, local environment files,
  or personal data.
- Commit specifications with the implementation they describe.

## 8. Safety and data
- Never use or display real people's names, CNICs, or phone numbers.
- Never show a full CNIC on the screen. Mask it as `42101-*******-1`.
- Never commit `.env`, `.env.local`, credentials, or secrets.
- The default saved-data level is browser storage, outside the business-rule file.
- Optional Neon/Postgres support and login require explicit approval.
- Ask before installing dependencies or changing database or CI configuration.
- Treat distribution as atomic: validate eligibility, monthly duplicate status,
  and all stock quantities before changing records or stock.
- Show clear refusal or validation messages.

## 9. A task is done when
- The relevant specification and acceptance criteria exist.
- The test-first implementation passes.
- `npm test` passes.
- `npm run build` passes.
- No full CNIC or secret appears in the UI or repository.
- Browser UI is keyboard usable, labeled, visible in focus, and readable.
- No excluded feature was added.
- Documentation and Git status are updated.

## 10. Function names (do not change)
The lead's tests use these. They are written in `lib/ration-desk.ts`.
- Keep every name, input and output in `lib/ration-desk.ts`. Build the insides only.
- `lib/ration-desk.ts` holds the rules only. No React, no localStorage, no database code in it.
- If a change card adds a new input, add it to `lib/ration-desk.ts` and to this list.
- `approveFamily(cnic, approvedBy)` — level 3 (06-login): a `review` family
  becomes `eligible` and keeps the supervisor's own name; anything else is
  refused and saves nothing.
- Role rules live in `lib/auth/roles.ts` (no React, no database):
  `parseSupervisorEmails(raw)`, `canApprove(email, supervisors)` and
  `getRole(email, supervisors)`. Supervisor emails come from the
  `SUPERVISOR_EMAILS` environment variable.
- `can(role, permission)` — level 4 (07-rbac): the single permission matrix
  for `admin`, `supervisor` and `volunteer`. admin can do everything
  supervisor can, supervisor everything volunteer can.
- `parseAdminEmails(raw)` and `resolveRole(email, supervisors, admins)` —
  level 4: admin emails come from `ADMIN_EMAILS`; a saved user role always
  wins over both environment lists.
- `prepareDistribution(data, cnic, date, preparedBy)` — level 4: records a
  prepared distribution with a slip and no stock change; refuses ineligible
  families and a second distribution in the same month (rejected attempts do
  not block a retry).
- `approveDistribution(data, cnic, date, reviewedBy)` — level 4: only a
  prepared record becomes approved, after every package item is checked;
  stock is then reduced and the reviewer is kept. Short stock refuses and
  changes nothing.
- `rejectDistribution(data, cnic, date, reviewedBy, reason)` — level 4:
  only a prepared record becomes rejected with a reason; stock is unchanged
  and the family may prepare again that month.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
