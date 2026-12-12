# Tasks: Login and roles (Level 3)

- Plan: specs/06-login/plan.md

> Each task takes 30 minutes or less. Write tests before code. Tick [x] only when the check passes.

- [ ] 1 (L3): Add failing tests for `parseSupervisorEmails`, `canApprove` and `getRole` | Files: `tests/06-login.test.ts` | Done when: listed supervisor passes (case/space variants), others fail, empty list fails.
- [ ] 2 (L3): Implement the role rules module | Files: `lib/auth/roles.ts` | Done when: task 1 tests pass.
- [ ] 3 (L4): Add failing tests for `approveFamily` (review → eligible + approver kept; wrong status, unknown CNIC, empty approver refused; save/load round trip) | Files: `tests/06-login.test.ts` | Done when: the new tests fail against the current rules file.
- [ ] 4 (L4): Implement `approveFamily` and `approvedBy` in the rules file | Files: `lib/ration-desk.ts` | Done when: task 3 tests pass and the whole suite is green.
- [ ] 5 (L4): Persist the approval | Files: `lib/database.ts` | Done when: `approved_by` is created, loaded, imported and written by `approveFamilyDatabase`.
- [ ] 6 (L1): Install `@neon/auth`, add `lib/auth/server.ts`, `lib/auth/client.ts` and the auth API route | Files: `package.json`, `lib/auth/*`, `app/api/auth/[...path]/route.ts` | Done when: `npm run build` passes with `NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET` set.
- [ ] 7 (L1, L2): Add `proxy.ts` that sends signed-out visitors to sign-in on every page except sign-in and sign-up | Files: `proxy.ts` | Done when: signed out, `/` and desk URLs redirect; `/auth/sign-in` and `/auth/sign-up` load.
- [ ] 8 (L1): Build the sign-up and sign-in pages with server actions | Files: `app/auth/**` | Done when: sign-up then sign-in lands on the desk page with a session cookie.
- [ ] 9 (L5): Require a session in the desk API and gate supervisor-only actions with `canApprove` (401 / 403, clear messages) | Files: `app/api/ration-desk/route.ts` | Done when: no session → 401, volunteer → 403 on `approve`, supervisor → approval saved with their own name.
- [ ] 10 (L6, L4, L5): Move the desk UI to API-backed data, show the signed-in name and role, add Sign out and the Approve button | Files: `app/page.tsx`, `app/desk.tsx` | Done when: header shows who is signed in; supervisor sees Approve on `review` rows and the row updates; volunteer sees no button.
- [ ] 11: Update `.env.example` and the AGENTS.md function list | Files: `.env.example`, `AGENTS.md` | Done when: `SUPERVISOR_EMAILS` is documented and `approveFamily` is listed.
- [ ] Last: run `npm test` and `npm run build`, smoke-test sign-up/sign-in/approve/volunteer refusal locally, set the spec status to Done | Done when: both are green and the smoke test matches the acceptance criteria.
