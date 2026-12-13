# Spec: Login and roles (Level 3)

- Feature: 06 Login and roles (Neon Auth)
- Status: Draft

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal

Only signed-in people may use Ration Desk. Volunteers sign in with email and
password; a supervisor (an email listed in `SUPERVISOR_EMAILS`) can approve
families that are waiting for review, and the approval records who approved
them. This protects the desk without relying on hidden buttons.

## 2. User stories

- As a volunteer, I want to sign up and sign in with email and password, so
  that only people we know can use the desk.
- As a volunteer, I want to be sent to the sign-in page when I am signed out,
  so that the desk is never open to the public.
- As a volunteer, I want to see who is signed in on the page, so that we know
  whose account is at the desk.
- As a supervisor, I want to approve a family waiting for review, so that the
  family becomes eligible and the app remembers which supervisor approved it.
- As a supervisor, I want the server to refuse a volunteer who tries to
  approve (even by calling the server directly), so that approvals cannot be
  faked by hiding or showing buttons.
- As a lead, I want the role rule in one small tested function, so that every
  approval path uses the same rule.

## 3. Rules

- L1: Sign up, sign in and sign out use email and password (Neon Auth /
  Better Auth).
- L2: Every page except sign-in and sign-up requires a signed-in user;
  a signed-out visitor is sent to the sign-in page.
- L3: Two roles. Emails listed in the environment variable
  `SUPERVISOR_EMAILS` (comma separated) are supervisors; everyone else is a
  volunteer. Role is checked case-insensitively.
- L4: Only a supervisor can approve a family whose status is `review`. The
  approval changes the status to `eligible` and saves the supervisor's own
  name on the family.
- L5: The server refuses a volunteer for supervisor-only actions. Hiding the
  button is not security.
- L6: The page shows who is signed in (name and role).
- L7: Approving only works for a family that exists and is waiting for
  review; anything else is refused with a clear message and saves nothing.

## 4. Acceptance criteria

- L1-a: Given no session, when I open the desk page, then I am sent to
  `/auth/sign-in`.
- L1-b: Given a new email and password, when I sign up, then I am signed in
  and taken to the desk page.
- L1-c: Given a correct email and password, when I sign in, then I see the
  desk page and my name in the header.
- L1-d: Given a signed-in user, when I sign out, then the session ends and
  the desk page sends me to sign-in.
- L3-a: Given `SUPERVISOR_EMAILS=a@x.com, B@y.com`, when the role of
  `b@y.com` is checked, then it is a supervisor (case-insensitive).
- L3-b: Given the same list, when the role of `volunteer@x.com` is checked,
  then it is a volunteer.
- L4-a: Given a family with status `review`, when a supervisor approves it,
  then the status becomes `eligible` and the supervisor's name is saved.
- L4-b: Given a family that is `eligible` or `not_eligible`, when approval is
  attempted, then it is refused with a clear message and nothing changes.
- L4-c: Given an unknown CNIC or an empty approver name, when approval is
  attempted, then it is refused and nothing changes.
- L5-a: Given a signed-in volunteer, when the approve request reaches the
  server, then the server answers with a refusal (403) and no data changes.
- L5-b: Given a signed-in supervisor, when the approve request reaches the
  server, then the family is approved and the saved approver is the
  supervisor's own name.
- L5-c: Given no session, when any desk API is called, then the server
  answers 401 and changes nothing.
- L6-a: Given a signed-in user, when any desk page renders, then the header
  shows the signed-in name and the role (Supervisor or Volunteer).

## 5. Edge cases

- `SUPERVISOR_EMAILS` missing, empty or with spaces/empty entries: nobody is
  a supervisor until a valid email is listed.
- Emails differ only by letter case: still the same supervisor.
- Approving twice: the second attempt is refused (family is no longer
  `review`) and the first approver's name is kept.
- Sign-up with an email that already exists: the auth service refuses with a
  clear message and no session is created.

## 6. Not included

- Password reset, email verification letters, roles editing UI.
- Extra roles beyond supervisor and volunteer (added later by
  specs/07-rbac; rules L1–L7 below stay true and unchanged).
- Changing or deleting families.
- The Vercel production trusted domain (added when a live URL exists).

## 7. Questions and client answers

| Question | Client's answer |
|---|---|
| Which emails are supervisors? | Listed in `SUPERVISOR_EMAILS`; a made-up test email is used locally until the client confirms the real list. |
| What happens to a family after approval? | It becomes `eligible` and the supervisor's name is kept on the family. |

## 8. Change log

- v1 (2026-12-12): first version, from the Level 3 assignment card.
- v2 (2026-12-13): compatibility note only — specs/07-rbac extends the role
  system to three roles (admin/supervisor/volunteer). Rules L1–L7 and their
  acceptance criteria are unchanged and their tests must keep passing.
