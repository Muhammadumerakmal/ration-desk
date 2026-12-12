# Spec: UI/UX Rework

- Feature: 05 UI/UX Rework
- Status: Draft

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal

The app works but looks like a rough prototype: browser-default buttons, flat
layout, no visual hierarchy, and one shared message banner that appears under the
wrong heading. Volunteers at the welfare desk need a clear, trustworthy interface
where every action shows its result in the right place and data is easy to scan.

## 2. User stories

- As a volunteer, I want each section to show its own success or error message,
  so that I know which action failed without guessing.
- As a volunteer, I want the registered families shown as a table with status
  badges, so that I can scan many families quickly.
- As a volunteer, I want an empty-state message when no families are registered,
  so that I know the list is empty instead of the section silently disappearing.
- As a volunteer, I want clear primary buttons and visible focus rings, so that
  I can complete forms quickly and navigate by keyboard.
- As a volunteer, I want a sticky header with links to each feature, so that I
  can jump between Families, Stock, Distribution, and Reports without scrolling.
- As a user with low vision, I want a high-contrast, readable design with a
  proper font and spacing scale, so that the interface is comfortable to read.

## 3. Rules

- R-UX1: Every form section (Families, Stock, Distribution Day, Monthly
  Reports) shows its own message banner inside that section. No message may
  appear under a different section's heading.
- R-UX2: Error messages use `role="alert"`; success messages use
  `role="status"` with `aria-live="polite"`.
- R-UX3: Every input has a label associated with it, and invalid required fields
  are marked with `aria-invalid` and an inline hint after a failed submit.
- R-UX4: Registered families render as a real table with a caption and column
  headers; status values render as visible badges (Eligible, Supervisor review,
  Not eligible).
- R-UX5: When zero families are registered, the families section stays visible
  and shows an empty-state message instead of hiding.
- R-UX6: Buttons have visible hover and active states, a distinct primary style
  for main actions, and a disabled state while a report is loading.
- R-UX7: The page has a sticky header with the app title and in-page links to
  each feature section, plus a skip link to the main content.
- R-UX8: Styling uses design tokens (colors, spacing, radius) defined once; no
  browser-default button or Arial body font remains.
- R-UX9: No full CNIC is ever displayed; CNICs stay masked as `42101-*******-1`.
- R-UX10: All existing business rules and their tests keep passing; no change to
  the business-rule file.

## 4. Acceptance criteria

- R-UX1-a: Given an error while adding stock, when the stock form fails, then
  the error banner appears inside the Stock section and not under Families.
- R-UX2-a: Given any failed operation, when the banner renders, then it has
  `role="alert"`; given a successful operation, when it renders, then it has
  `role="status"`.
- R-UX3-a: Given the register form with an empty CNIC, when the volunteer
  submits, then the CNIC field has `aria-invalid="true"` and a visible inline
  hint, and nothing is saved.
- R-UX4-a: Given at least one registered family, when the families section
  renders, then a `<table>` with a caption and one row per family is shown and
  each status has a badge with the correct label.
- R-UX5-a: Given zero registered families, when the page loads, then the
  families section is visible and shows an empty-state message.
- R-UX6-a: Given the primary "Register family" button, when it is hovered, then
  its background changes; given report generation in progress, then the button
  is disabled.
- R-UX7-a: Given any page, when the volunteer presses Tab first, then a skip
  link appears; the header stays visible while scrolling.
- R-UX8-a: Given the stylesheet, when it is inspected, then colors and spacing
  come from CSS custom properties and buttons use a project class, not the
  browser default.
- R-UX9-a: Given a family list and a report, when they render, then every CNIC
  shown on screen matches `maskCnic` output.
- R-UX10-a: Given the rework, when `npm test` runs, then all existing tests
  still pass; when `npm run build` runs, then it succeeds.

## 5. Edge cases

- Very long family names must not break the table layout (truncate/wrap).
- Many families (50+) must remain readable; table rows keep consistent columns.
- A report with no data still renders its tables with zero values.
- Screen-reader users hear messages announced once, without duplicate live
  regions.

## 6. Not included

- Tailwind, component libraries, or any new npm dependency
- Dark mode
- Sorting, filtering, search, or pagination of tables
- Changes to business rules, validation rules, or the storage layer
- API/database integration in the UI

## 7. Questions and client answers

| Question | Client's answer |
|---|---|
| Should we install Tailwind or a component library? | No; vanilla CSS with design tokens. |
| How deep should the rework go? | Full rework: components, tables, empty states, per-section messages. |

## 8. Change log

- v1 (2026-12-12): first version
