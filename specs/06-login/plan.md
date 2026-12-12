# Plan: Login and roles (Level 3)

- Spec: specs/06-login/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach

Use Neon Auth (Managed Better Auth) through `@neon/auth`: a server auth
instance, an auth API route, and `proxy.ts` (Next.js 16) that sends signed-out
visitors to `/auth/sign-in` on every page except sign-in and sign-up. Roles
live in one pure module (`canApprove(email, supervisors)`) fed by
`SUPERVISOR_EMAILS`. The desk API reads the session itself and refuses
volunteers for supervisor-only actions with a 403 — the button is only a
convenience. Family approval is a business rule in the rules file
(`approveFamily`) recorded in the database with the supervisor's own name.
The desk page becomes a server component that shows who is signed in and
passes the role to the client desk UI, which was moved to API-backed data
(level 2).

## 2. Files

| File | New or changed | What it does |
|---|---|---|
| `lib/auth/roles.ts` | New | Pure role rules: parse `SUPERVISOR_EMAILS`, `canApprove`, `getRole`. |
| `lib/auth/server.ts` | New | `createNeonAuth` instance (base URL + cookie secret). |
| `lib/auth/client.ts` | New | Browser auth client for sign-out. |
| `app/api/auth/[...path]/route.ts` | New | Proxies all Better Auth API requests. |
| `proxy.ts` | New | Redirects signed-out visitors to sign-in (except auth pages). |
| `lib/ration-desk.ts` | Changed | `approveFamily(cnic, approvedBy)` rule; `Family.approvedBy`. |
| `lib/database.ts` | Changed | `approved_by` column, load/save it, `approveFamilyDatabase`. |
| `app/api/ration-desk/route.ts` | Changed | Requires a session (401), gates supervisor actions (403), handles `approve`. |
| `app/auth/sign-in/page.tsx` + `actions.ts` | New | Sign-in form and server action. |
| `app/auth/sign-up/page.tsx` + `actions.ts` | New | Sign-up form and server action. |
| `app/page.tsx` | Changed | Server component: session, role, sign-out, renders the desk. |
| `app/desk.tsx` | New (moved) | Former client page: API-backed desk with signed-in header and Approve button. |
| `tests/06-login.test.ts` | New | Role rules and family approval rules. |
| `.env.example`, `AGENTS.md` | Changed | `SUPERVISOR_EMAILS`; new function names list. |

## 3. Data

One new column on `families` (everything else is unchanged):

```json
{
  "cnic": "42101-1234567-1",
  "name": "Test Head",
  "status": "eligible",
  "approvedBy": "Test Supervisor"
}
```

`approved_by` is NULL until a supervisor approves a `review` family.
Supervisor emails are read from `SUPERVISOR_EMAILS` (comma separated), never
stored in the database.

## 4. Functions

| Function | Input | Output | Rules |
|---|---|---|---|
| `parseSupervisorEmails(raw)` | `string \| undefined` | `string[]` | Split on commas, trim, lowercase, drop empties, dedupe. |
| `canApprove(email, supervisors)` | email, supervisor list | `boolean` | True only for a non-empty email that matches a supervisor (case-insensitive). |
| `getRole(email, supervisors)` | email, supervisor list | `"supervisor" \| "volunteer"` | Built on `canApprove`. |
| `desk.approveFamily(cnic, approvedBy)` | CNIC, approver name | `{ ok: true, status }` or `{ ok: false, error }` | Family must exist and be `review`; approver must be a non-empty name; saves `approvedBy`, sets `eligible`; nothing changes on failure. |
| API `POST { action: "approve", cnic }` | session cookie + CNIC | family data or error | 401 without session, 403 for volunteers, approver name = signed-in user's name. |

## 5. Screens

- `/auth/sign-up` and `/auth/sign-in`: plain forms (name/email/password),
  error line, link to the other page.
- Desk header: "Signed in as {name} ({Supervisor|Volunteer})" and a Sign out
  button.
- Registered families: rows with status `review` show an Approve button only
  for supervisors; after approval the row shows Eligible and "Approved by
  …". Volunteers never see the button, and the server refuses them anyway.

## 6. Test plan

| Test name | Checks criterion | Test file |
|---|---|---|
| supervisor listed in `SUPERVISOR_EMAILS` can approve (incl. case/space variants) | L3-a | `tests/06-login.test.ts` |
| non-listed or empty email cannot approve | L3-b | `tests/06-login.test.ts` |
| missing/empty `SUPERVISOR_EMAILS` means no supervisors | L3-a edge | `tests/06-login.test.ts` |
| approving a `review` family makes it `eligible` and keeps the approver | L4-a | `tests/06-login.test.ts` |
| approving eligible / not-eligible / unknown family is refused, nothing changes | L4-b, L4-c | `tests/06-login.test.ts` |
| empty approver name is refused | L4-c | `tests/06-login.test.ts` |
| approver survives save/load round trip | L4-a | `tests/06-login.test.ts` |
| existing families/stock/distribution suites still pass | regression | all test files |

Server refusal (L5) and redirect (L1) are verified by running the app and
calling the API with and without a session, because they need Neon Auth.

## 7. Risks

- Neon Auth base URL or cookie secret missing: auth routes fail loudly at
  first use; values live in `.env.local` (never committed).
- Sign-up may demand email verification depending on the managed defaults:
  noticed immediately in the local smoke test; then configure the auth
  settings for development sign-in.
- `proxy.ts` matcher mistakes could block the auth pages or leave a page
  open; covered by manual checks of both auth pages and the desk page.
- Parallel branches touched `app/page.tsx`; this branch keeps plain markup
  and only changes data flow + auth, to stay mergeable.
