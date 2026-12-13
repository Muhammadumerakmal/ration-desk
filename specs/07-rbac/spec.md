# Spec: Roles and access control (Level 4)

- Feature: 07 RBAC (3 roles, approval workflow, audit)
- Status: Done

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal

Ration Desk needs three clear roles so that the right people can do the right
jobs: a volunteer runs the desk day to day, a supervisor reviews and approves,
and an administrator manages accounts and keeps the whole system trustworthy.
Every rule is enforced on the server, so hiding a button is never the
security. Distributions go through a prepare/approve step so a supervisor
decides before stock leaves the shelf, and important actions are written to an
audit log.

## 2. User stories

- As a volunteer, I want to register families and prepare a distribution,
  so that the desk keeps moving while the supervisor checks the risky steps.
- As a supervisor, I want to approve or reject a prepared distribution,
  so that stock only drops when someone responsible has checked it.
- As a supervisor, I want to see the monthly report, so that I can check what
  the desk has done.
- As an administrator, I want to add users, change their role and deactivate
  them, so that only the right people have access.
- As an administrator, I want an audit log of approvals and account changes,
  so that I can see who did what and when.
- As a lead, I want one tested permission matrix, so that every screen and
  every server action agrees about who may do what.
- As anyone, I want my own account protected (I cannot deactivate myself or
  promote myself), so that the desk can never lock itself out.

## 3. Rules

- RB1: Three roles: `admin`, `supervisor`, `volunteer`. Every signed-in user
  has exactly one role.
- RB2: The role is stored in the app's own user table. Emails listed in
  `ADMIN_EMAILS` become admins, emails in `SUPERVISOR_EMAILS` become
  supervisors, everyone else is a volunteer. A saved role always wins over
  the environment lists (the environment only seeds the first lookup).
- RB3: One pure permission matrix decides what each role may do. The same
  matrix is used by the server and by the screens.
- RB4: A volunteer may: register and edit nothing beyond registering
  families, view families and stock, prepare a distribution (no stock
  change), and see their own prepared distributions.
- RB5: A supervisor may do everything a volunteer may do, plus: approve or
  reject prepared distributions, approve families, add stock, distribute
  immediately, and view and download the monthly report.
- RB6: An admin may do everything a supervisor may do, plus: create users,
  change roles, deactivate and reactivate users, view the audit log, and
  import data.
- RB7: A distribution is prepared first (recorded, slip assigned, nothing
  deducted), then approved (stock deducted) or rejected (nothing deducted).
  Approval and rejection are only possible for a prepared distribution.
- RB8: A family may have only one prepared-or-approved distribution per
  month (rejected attempts do not block a retry).
- RB9: Stock is checked at approval time; if any item is short, the approval
  is refused with a clear message and nothing changes (R19/R20 stay true).
- RB10: The server refuses every action the caller's role does not allow,
  with 401 (no session) or 403 (role or deactivated). Hiding UI is not
  security (extends L5).
- RB11: Deactivated users are refused by the server for every action, even
  with a still-valid session.
- RB12: Nobody may change their own role or deactivate their own account.
- RB13: Admins and supervisors record who approved or rejected each
  distribution and which supervisor approved a family (extends L4).
- RB14: Important actions are appended to an audit log: family approval,
  stock add, import, distribution approve/reject, user create, role change,
  deactivate/reactivate. Each entry stores actor, action, target and time.
- RB15: Existing sign-up stays open (L1 unchanged); a new account starts as
  a volunteer unless its email is listed in the environment lists.
- RB16: The old rule stays true: an email in `SUPERVISOR_EMAILS` is at least
  a supervisor even if no user row exists yet (back-compat with 06-login).

## 4. Acceptance criteria

- RB1-a: Given the three roles, when the permission matrix is checked, then
  admin ⊇ supervisor ⊇ volunteer for every permission (an admin can do
  anything a supervisor can, a supervisor anything a volunteer can).
- RB2-a: Given `ADMIN_EMAILS=a@x.com` and a first request from `a@x.com`,
  when the role is resolved, then it is `admin` and a user row is saved.
- RB2-b: Given a user row with role `volunteer` and an email later added to
  `SUPERVISOR_EMAILS`, when the role is resolved, then it stays `volunteer`
  (saved role wins).
- RB2-c: Given no user row and no environment match, when the role is
  resolved, then it is `volunteer`.
- RB4-a: Given a signed-in volunteer, when they call prepare-distribution
  for an eligible family with stock untouched, then a prepared record with a
  slip exists and stock is unchanged.
- RB5-a: Given a signed-in supervisor, when they approve a prepared
  distribution, then the record becomes approved and stock is reduced by the
  package.
- RB5-b: Given a signed-in supervisor, when they reject a prepared
  distribution with a reason, then the record becomes rejected and stock is
  unchanged.
- RB5-c: Given a signed-in volunteer, when they call approve or reject on
  the server, then the server answers 403 and nothing changes.
- RB5-d: Given a signed-in supervisor, when they request the monthly report,
  then it is returned; given a volunteer, then the server answers 403.
- RB6-a: Given a signed-in admin, when they create a user with a role, then
  the auth account is created and the user row is saved with that role.
- RB6-b: Given a signed-in supervisor, when they call the user-management
  server actions, then the server answers 403 and no user changes.
- RB6-c: Given a signed-in admin, when they list the audit log, then entries
  appear newest first with actor, action, target and time.
- RB7-a: Given a family with a prepared distribution, when the supervisor
  approves it, then the slip and package are kept and stock drops.
- RB7-b: Given a family with no prepared distribution, when approval is
  attempted, then it is refused with a clear message and nothing changes.
- RB7-c: Given a prepared distribution, when it is rejected, then a new
  prepare for the same family and month is allowed.
- RB8-a: Given a family with an approved distribution in March, when a new
  distribution for March is prepared, then it is refused and nothing changes.
- RB8-b: Given a family with a rejected distribution in March, when a new
  distribution for March is prepared, then it is allowed.
- RB9-a: Given prepared stock short by 1 kg of flour, when approval is
  attempted, then it is refused with a clear message, stock and records are
  unchanged.
- RB10-a: Given a volunteer calling any supervisor-only server action, then
  the answer is 403 and no data changed.
- RB10-b: Given no session calling any desk server action, then the answer
  is 401 and no data changed.
- RB11-a: Given a deactivated user with a valid session, when they call any
  desk server action, then the answer is 403 with a clear message and no
  data changed.
- RB12-a: Given an admin, when they try to set their own role or deactivate
  themselves, then it is refused with a clear message and nothing changes.
- RB14-a: Given a supervisor approves a distribution, when the audit log is
  read, then one entry exists with the supervisor as actor, action
  `distribution.approve` and the family CNIC as target.
- RB15-a: Given a brand-new sign-up not in any environment list, when the
  role is resolved, then it is `volunteer`.

## 5. Edge cases

- `ADMIN_EMAILS` missing or empty: no admin is seeded from the environment;
  existing admin rows still work. The desk must not break.
- The last admin tries to demote themselves: refused (RB12), so at least one
  admin always remains.
- A user row exists but the person was deactivated: every server action is
  refused with a clear message.
- Approving twice: the second attempt is refused (record is no longer
  prepared) and the first result stands.
- Rejecting twice: refused with a clear message.
- Role changed while signed in: the next server call uses the saved role
  (server reads the user row per request).
- An email in both `ADMIN_EMAILS` and `SUPERVISOR_EMAILS`: admin wins.
- Prepared distribution whose family became ineligible before approval:
  approval is refused and nothing changes.
- Import is attempted by a non-admin: refused, nothing imported.

## 6. Not included

- Password reset, email verification, invitation emails.
- Editing or deleting families, editing or deleting past distributions.
- Custom roles or per-action permissions beyond the matrix above.
- Blocking sign-up (stays open per L1).
- Using Better Auth's ban flag (deactivation is the app's own user status).
- Changing or deleting audit log entries (append only).

## 7. Questions and client answers

| Question | Client's answer |
|---|---|
| How many roles? | Three: admin, supervisor, volunteer (Level 4 assignment). |
| Where does a role live? | In the app's own user table; environment lists only seed it. |
| Who becomes admin initially? | Emails in `ADMIN_EMAILS`, same pattern as `SUPERVISOR_EMAILS`. |
| When does stock drop? | At approval, not at prepare (atomic approve: check all, then change). |
| Can volunteers still hand out ration directly? | Supervisors and admins can (immediate path kept); volunteers only prepare. |
| Who can see reports? | Supervisor and admin only. |
| What if requirements conflict with 06-login? | 06 rules L1–L7 stay true; 07 extends the role system to three roles. |

## 8. Change log

- v1 (2026-12-13): first version, from the Level 4 assignment card and the
  approved design decisions.
