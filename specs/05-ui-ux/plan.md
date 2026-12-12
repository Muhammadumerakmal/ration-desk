# Plan: UI/UX Rework

- Spec: specs/05-ui-ux/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach

Restyle the app with a hand-written design system in the global stylesheet
(CSS custom properties for color, spacing, radius, shadows, and a system font
stack), then split the single 517-line page into small presentational
components. Replace the one shared message state with per-section message
states so each banner renders under its own heading. Convert family and report
lists to real tables, keep an empty state for zero families, and add a sticky
header with in-page navigation. No new dependencies and no changes to the
business-rule file.

## 2. Files

| File | New or changed | What it does |
|---|---|---|
| specs/05-ui-ux/spec.md | New | Rules and acceptance criteria |
| specs/05-ui-ux/plan.md | New | This plan |
| specs/05-ui-ux/tasks.md | New | Ordered task list |
| app/globals.css | Changed | Design tokens and all component classes |
| app/layout.tsx | Changed | Skip link, main landmark id |
| app/page.tsx | Changed | Per-section messages, tables, empty state, uses components |
| components/SiteHeader.tsx | New | Sticky header with title and section links |
| components/SectionCard.tsx | New | Card wrapper with heading and aria-labelledby |
| components/MessageBanner.tsx | New | role=alert / role=status banner |
| components/FormField.tsx | New | Label + control + invalid hint with aria wiring |
| components/Button.tsx | New | Primary/secondary button with disabled state |
| components/StatusBadge.tsx | New | Eligible / review / not eligible badge |
| components/FamilyTable.tsx | New | Families table with caption and status badges |
| components/StockGrid.tsx | New | Stock item cards with units |
| components/ReportPanel.tsx | New | Monthly report tables and CSV button |
| components/EmptyState.tsx | New | Empty list placeholder |

## 3. Data

No new stored data. UI-only state added to the page component:

- `familiesMessage`, `stockMessage`, `distributionMessage`:
  `{ text: string; kind: "success" | "error" } | null`
- `invalidFields: Set<string>` (field names empty at last submit, display only)

Example: `{ text: "Select a stock item.", kind: "error" }` renders only inside
the Stock card.

## 4. Functions

| Function | Input | Output | Rules |
|---|---|---|---|
| `statusLabel(status)` | `Status` | display string | unchanged behavior, used by badge |
| `handleSubmit` (families) | form event | sets `familiesMessage` + `invalidFields` | business errors from `desk.registerFamily`; empty fields marked invalid; saves nothing on failure (R-UX1, R-UX3, R-UX10) |
| `handleAddStock` | form event | sets `stockMessage` | banner stays in Stock section (R-UX1) |
| `handleDistribute` | form event | sets `distributionMessage` | masked CNIC in success text (R-UX9) |
| `handleGenerateReport` | form event | `monthlyReport` / `reportError` | disabled button while loading (R-UX6) |
| `handleDownloadReport` | none | CSV blob download | unchanged data, already-masked CNICs |

## 5. Screens

Single page, top to bottom: sticky header (title + Families / Stock /
Distribution / Reports links) → skip link target `#main` → Families card
(form + message + empty state or table) → Stock card (form + message + stock
grid) → Distribution card (form + message) → Monthly Reports card (form +
error + report tables + Download CSV) → footer note. Cards use consistent
padding, radius, and shadow; primary actions use the filled brand button.

## 6. Test plan

| Test name | Checks criterion | Test file |
|---|---|---|
| All existing tests (R1–R26) | R-UX10-a: business rules unchanged | tests/*.test.ts |
| `npm run build` | R-UX10-a: app compiles | build output |

UI criteria (R-UX1–R-UX9) are verified by manual checks during the task:
inspect message placement, `aria-invalid`, table markup, empty state, focus
ring, skip link, and masked CNICs in the rendered page.

## 7. Risks

- Extracting components could accidentally change form behavior — mitigated by
  keeping all handlers and state in the page component and running the full
  test suite before committing.
- Working tree contains unrelated uncommitted `06-login` changes — only stage
  files listed in this plan.
