# Tasks: Roles and access control (Level 4)

- Plan: specs/07-rbac/plan.md

> Each task takes 30 minutes or less. Write tests before code. Tick [x] only when the check passes.

- [x] 1 (RB1–RB6, RB16): Write the failing permission-matrix and role-seeding tests | Files: `tests/07-rbac.test.ts` | Done when: `npm test` fails on the new file only
- [x] 2 (RB1–RB6, RB16): Implement `Role` (3 values), `Permission`, `can`, `parseAdminEmails`, `resolveRole`; keep 06 exports untouched | Files: `lib/auth/roles.ts` | Done when: task 1 tests pass and 06-login tests still pass
- [x] 3 (RB7–RB9): Write the failing prepare/approve/reject workflow tests | Files: `tests/08-distribution-workflow.test.ts` | Done when: `npm test` fails on the new file only
- [x] 4 (RB7–RB9): Implement `prepareDistribution`, `approveDistribution`, `rejectDistribution`; extend `DistributionRecord`, `readSavedData`, `getMonthlyReport` | Files: `lib/ration-desk.ts` | Done when: task 3 tests pass and 01–04 tests still pass
- [x] 5 (RB2, RB7, RB14): Add DB migrations and wrappers: `app_users`, `audit_logs`, distribution status columns, partial unique index, audit insert | Files: `lib/database.ts` | Done when: `npm run build` passes and dev DB applies cleanly
- [x] 6 (RB2, RB10, RB11): Add `getSessionUser` / permission gate: session → user row (seeded from env) → deactivated check → `can` | Files: `lib/auth/server.ts` | Done when: build passes and helper is covered by review against RB10–RB11
- [x] 7 (RB5, RB9, RB10, RB13, RB14): Gate every ration-desk API action by permission; add `prepare`/`approve`/`reject` actions; write audit rows | Files: `app/api/ration-desk/route.ts`, `lib/database.ts` | Done when: build passes; volunteer gets 403 on approve/stock/report/import; 01–06 behaviour unchanged
- [x] 8 (RB6, RB12): Admin users route: list, create (auth admin API + user row), change role, deactivate/reactivate; block self-change and last-admin demotion | Files: `app/api/admin/users/route.ts` | Done when: build passes and refusals return clear errors with no writes
- [x] 9 (RB6, RB14): Admin audit route: newest-first read, admin only | Files: `app/api/admin/audit/route.ts` | Done when: build passes; non-admin gets 403
- [x] 10 (RB5–RB6): Live probe: seeded admin can create a user end-to-end; document result in plan risks | Files: local `.env.local` (`ADMIN_EMAILS`), browser | Done when: user created and signs in with the given role
- [x] 11 (RB3–RB6): Desk shell + views: navy sidebar, Inter font, Overview/Families/Stock/Distributions/Reports routes, role-aware navigation | Files: `app/(desk)/*`, `components/desk/*`, `app/layout.tsx`, `app/globals.css` | Done when: `npm run build` passes and every view works signed in as each role
- [x] 12 (RB6, RB12, RB14): Users and Audit admin screens (add-user dialog, role select, deactivate, audit table) | Files: `components/desk/users-view.tsx`, `audit-view.tsx`, routes | Done when: build passes and self-change is refused in the UI with a message
- [x] 13 (RB10–RB11): Security pass: server refuses every UI-hidden action; deactivated user refused; no full CNIC anywhere | Files: review of routes + UI | Done when: checklist in spec RB10–RB11 verified manually
- [x] Last: run `npm test` and `npm run build`, add `ADMIN_EMAILS` to `.env.example`, update `specs/06-login/spec.md` compatibility note, set spec status to Done | Done when: both are green and docs match the code
