# Plan: Roles and access control (Level 4)

- Spec: specs/07-rbac/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach

Pure rules first, then storage, then the server, then screens.
`lib/auth/roles.ts` grows the three-role permission matrix (`can`) and the
env-based seeding helpers, keeping the existing 06-login exports untouched.
`lib/ration-desk.ts` grows the prepare/approve/reject distribution functions
as pure data transformations (test-first, no stock change on failure).
`lib/database.ts` adds three additive migrations (`app_users`,
`audit_logs`, distribution status columns + partial unique index) and maps
the new functions to SQL. The single desk API route resolves the caller's
role from the session plus `app_users` (seeding from `ADMIN_EMAILS` /
`SUPERVISOR_EMAILS` on first sight) and checks `can(role, permission)` before
every action; two new admin routes manage users and read the audit log
(creating auth accounts by forwarding the admin's session to the auth admin
API). The UI is split into a shared desk shell (navy sidebar, Inter) with a
view per route, and each view hides what the server would refuse anyway.

## 2. Files

| File | New or changed | What it does |
|---|---|---|
| `specs/07-rbac/spec.md`, `plan.md`, `tasks.md` | new | This feature's spec, plan and ordered tasks |
| `specs/06-login/spec.md` | changed | Compatibility note: L1–L7 kept, roles extended by 07 |
| `AGENTS.md` | changed | §10 adds the new contract function names |
| `tests/07-rbac.test.ts` | new | Permission matrix, role seeding, self-protection rules |
| `tests/08-distribution-workflow.test.ts` | new | Prepare/approve/reject, atomicity, duplicates, stock |
| `lib/auth/roles.ts` | changed | `Role` gains `admin`, `Permission` type, `can`, `parseAdminEmails`, `resolveRole`; old exports unchanged |
| `lib/ration-desk.ts` | changed | `DistributionRecord` gains workflow fields; `prepareDistribution`, `approveDistribution`, `rejectDistribution`; `readSavedData` keeps new fields; `getMonthlyReport` ignores rejected |
| `lib/database.ts` | changed | Migrations for `app_users`/`audit_logs`/status columns; DB wrappers for the new functions; audit insert helper |
| `lib/auth/server.ts` | changed | `getSessionUser()` (session + user row + seeding) and `requirePermission()` helpers |
| `app/api/ration-desk/route.ts` | changed | Per-action permission checks via `can`; approve/reject actions; audit writes |
| `app/api/admin/users/route.ts` | new | Admin list/create/change-role/deactivate (auth account via admin API) |
| `app/api/admin/audit/route.ts` | new | Admin-only audit log read |
| `app/layout.tsx` | changed | Inter via `next/font/google`, page shell metadata |
| `app/(desk)/layout.tsx` | new | Signed-in shell: navy sidebar nav + header (name, role, sign out) |
| `app/(desk)/page.tsx` … `report`, `admin/users`, `admin/audit` | new | One route per view |
| `components/desk/*` | new | Desk context (data loading) + overview/families/stock/distribute/report/users/audit views, split out of the old monolith |
| `app/page.tsx`, `app/desk.tsx` | changed/removed | Replaced by the `(desk)` routes; redirect kept for the root path |
| `app/globals.css` | changed | Sidebar/nav tokens (navy), badge and table styles for the new shell |
| `.env.example` | changed | Documents `ADMIN_EMAILS` |

## 3. Data

`app_users` (one row per auth user, seeded lazily):

```json
{ "email": "sana@example.com", "name": "Sana",
  "role": "supervisor", "status": "active",
  "created_at": "2026-12-13T10:00:00Z", "updated_at": "2026-12-13T10:00:00Z" }
```

`audit_logs` (append only):

```json
{ "id": 12, "at": "2026-12-13T11:00:00Z", "actor": "sana@example.com",
  "action": "distribution.approve", "target": "42101-1234567-8", "detail": "slip R-0042" }
```

`distributions` gains: `status` (`prepared` | `approved` | `rejected`,
existing rows default to `approved`), `prepared_by`, `reviewed_by`,
`reject_reason`. Partial unique index on `(cnic, month)` where
`status <> 'rejected'`.

In-memory `DistributionRecord` (lib) mirrors that:
`{ cnic, date, slip, package, status, preparedBy?, reviewedBy?, rejectReason? }`.

## 4. Functions

| Function | Input | Output | Rules |
|---|---|---|---|
| `can(role, permission)` | `Role`, `Permission` | `boolean` | Pure matrix; admin ⊇ supervisor ⊇ volunteer (RB1, RB3–RB6) |
| `parseAdminEmails(raw)` | `string \| undefined \| null` | `string[]` | Same cleaning as `parseSupervisorEmails` (RB2) |
| `resolveRole(email, supervisors, admins)` | emails + two lists | `Role` | admin > supervisor > volunteer, case-insensitive (RB2, RB16) |
| `prepareDistribution(data, cnic, date, preparedBy)` | `DeskData` + inputs | `{ ok: true, distribution, data } \| { ok: false, error }` | Eligibility (R16/R17), monthly duplicate on prepared+approved (RB8), slip assigned, stock untouched (RB4/RB7) |
| `approveDistribution(data, cnic, date, reviewedBy)` | `DeskData` + inputs | same union | Only `prepared`; stock checked for all items then deducted (RB7/RB9); keeps slip/package; records reviewer |
| `rejectDistribution(data, cnic, date, reviewedBy, reason)` | `DeskData` + inputs | same union | Only `prepared`; no stock change; reason required; frees the month slot (RB7/RB8) |
| `distribute(...)` (existing) | unchanged | unchanged | Immediate approved path for supervisor/admin (RB5) |
| `getMonthlyReport(data, month)` | unchanged shape | counts skip `rejected` | RB7 + R22–R26 |
| `getSessionUser()` (server) | request cookies | `{ email, name, role } \| null` | Session required (401), user row loaded or seeded, deactivated → refused (RB10/RB11) |
| `can(role, permission)` used by `requirePermission()` | server | 403 + message | Single gate for every route (RB10) |

## 5. Screens

- **Sign-in / sign-up** unchanged (06-login).
- **Shell**: navy sidebar with Overview, Families, Stock, Distributions,
  Reports, and (admin only) Users, Audit log; header shows name + role badge
  and sign out; active item highlighted; keyboard focus visible.
- **Overview**: low-stock warnings, pending prepared distributions
  (approve/reject for supervisors), quick counts.
- **Families**: register form + table with status badges; approve button for
  supervisors on `review` rows.
- **Stock**: item grid + add-stock form (supervisor/admin).
- **Distributions**: prepare form (volunteer+); prepared queue with
  approve/reject (supervisor/admin); immediate distribute kept for
  supervisor/admin; slips shown masked CNIC style.
- **Reports**: month picker + tables + CSV download (supervisor/admin;
  volunteer sees a refusal message, server also refuses).
- **Users (admin)**: table of users, add-user dialog (name, email,
  password, role), role select, deactivate/reactivate; self-changes refused
  with a message.
- **Audit log (admin)**: newest-first table, actor/action/target/time.

## 6. Test plan

| Test name | Checks criterion | Test file |
|---|---|---|
| Permission matrix covers all roles and permissions | RB1-a, RB4–RB6 | `tests/07-rbac.test.ts` |
| Admin env seeding and saved-role-wins | RB2-a/b/c, RB15-a, RB16 | `tests/07-rbac.test.ts` |
| Self role-change / self-deactivation refused | RB12-a | `tests/07-rbac.test.ts` |
| Prepare keeps stock, assigns slip, refuses ineligible/duplicate | RB4-a, RB8-a/b | `tests/08-distribution-workflow.test.ts` |
| Approve deducts stock, keeps slip/package, records reviewer | RB5-a, RB7-a | `tests/08-distribution-workflow.test.ts` |
| Approve with short stock changes nothing | RB9-a | `tests/08-distribution-workflow.test.ts` |
| Reject frees the month, no stock change | RB5-b, RB7-c | `tests/08-distribution-workflow.test.ts` |
| Approve/reject wrong state refused, idempotence | RB7-b, edge cases | `tests/08-distribution-workflow.test.ts` |
| Report skips rejected rows | RB7 (R22–R26) | `tests/08-distribution-workflow.test.ts` |
| Existing 01–06 suites stay green | RB16 + all prior rules | all `tests/*.test.ts` |
| Server refusals (401/403/deactivated) verified by review + build | RB10–RB11 | manual + `npm run build` |

## 7. Risks

- **Auth admin API** may refuse account creation if the caller's Better Auth
  role is not `admin`; mitigated by seeding `neon_auth.user.role = 'admin'`
  for `ADMIN_EMAILS` inside `ensureDatabase()` and forwarding the caller's
  cookies; if it still fails the route returns a clear error and saves
  nothing (checked live during implementation). **Outcome: it works** —
  `admin.createUser` needs the caller's `cookie` plus an `origin` header
  (CSRF) and the fields at the top level of the options object; a created
  user signs in with the chosen app role.
- **Role resolution cost**: one extra query per request; acceptable at desk
  volume, cached in the same helper.
- **Splitting the monolith page** could regress UI behaviour; mitigated by
  moving code without rewriting logic and re-checking every view.
- **Partial unique index** must ignore `rejected` or retries break; covered
  by RB8-b test.
- **Last-admin lockout** prevented only by RB12; enforced in the route
  before any user update.
