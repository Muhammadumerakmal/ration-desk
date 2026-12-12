# Plan: Monthly Reports

- Spec: specs/04-monthly-reports/spec.md

> This plan describes HOW the approved Monthly Reports specification will be
> built. It adds no new requirements.

## 1. Approach

Implement Monthly Reports inside the existing Next.js, TypeScript, and Vitest
project. Keep report calculations in `lib/ration-desk.ts`, where saved
Families, Stock, and Distribution data can be filtered and summarized. Keep
month selection, report display, and CSV download in `app/`.

Tests will be written before implementation. Test unit calculations, the
existing `getMonthlyReport(month)` result shape, CSV behavior that can be
determined from R26, and regression coverage for Families, Stock, and
Distribution.

The report is read-only. It must not change Families, Stock, or Distribution
saved data. The CSV columns and exact layout remain unresolved by the brief,
so implementation will use the report contract values and will not invent
additional CSV sections or fields.

## 2. Files

| File | New or changed | What it does |
|---|---|---|
| `lib/ration-desk.ts` | Changed | Implements `getMonthlyReport(month)` and validates the selected `YYYY-MM` month |
| `tests/04-monthly-reports.test.ts` | New | Tests R22–R26, empty reports, masked CNIC output, CSV behavior, and saved-data preservation |
| `app/page.tsx` | Changed | Adds month selection and Monthly Report display/download controls |
| `app/globals.css` | Changed | Styles report totals, area/item lists, empty/error states, and responsive layout |
| `specs/04-monthly-reports/spec.md` | Already exists | Records Monthly Report goals, rules, acceptance criteria, and exclusions |
| `specs/04-monthly-reports/plan.md` | New | Records the technical approach |
| `specs/04-monthly-reports/tasks.md` | New | Records ordered test-first tasks |

No Supabase, login, printing, SMS, WhatsApp, database, or report editing
behavior is added.

## 3. Data

The existing `MonthlyReport` contract must remain unchanged:

```ts
{
  familiesServed: number;
  byArea: Record<Area, number>;
  stockUsed: Record<Item, number>;
  notServed: string[];
}
```

The report reads:

- Saved family records: CNIC, area, status, and registration order.
- Saved successful distribution records: CNIC, date, and package quantities.
- The five approved areas from `AREAS`.
- The five items from `ITEMS`.

The report does not add or persist report records. Browser localStorage remains
the existing saved-data mechanism, and report generation must not call
Family, Stock, or Distribution mutating methods.

## 4. Validation and calculations

Validate `month` with the existing contract value format:

- A report month must match `YYYY-MM`, for example `2026-12`.
- Invalid month values return or display a clear error.

Calculation rules:

- `familiesServed`: count unique distributions with a saved date whose first
  seven characters equal the selected month.
- `byArea`: initialize every `AREAS` value to 0, then count unique served family
  CNICs by the matching saved Family area.
- `stockUsed`: initialize every `ITEMS` value to 0, then sum package quantities
  in selected-month distribution records.
- `notServed`: iterate Families in saved registration order, include only
  `status === "eligible"`, and exclude CNICs that are served in the month.
  Mask CNIC values before user-facing report output.

The report must not infer stock usage from the current stock balance.

## 5. Functions

| Function | Input | Output | Rules |
|---|---|---|---|
| `getMonthlyReport(month)` | Month string like `2026-12` | `MonthlyReport` | R22–R25 |
| `maskCnic(cnic)` | CNIC string | Masked CNIC | R9 |
| `getData()` | None | `DeskData` | localStorage read and report source |
| `createRationDesk(saved?)` | Optional saved desk data | `RationDesk` | report reads existing saved data without mutation |

CSV behavior is UI-layer functionality around the returned `MonthlyReport`;
no new exported business function is required unless implementation needs one.

## 6. Screens

The Monthly Report section includes:

- A month input using `YYYY-MM`.
- A Generate Report action.
- Families served total.
- All five area totals, including zero values.
- All five stock-usage totals.
- Eligible families not served, with masked CNIC values.
- A CSV download action for an available report.
- Clear loading, empty, and error states.
- Keyboard and visible-focus support.

The page retains the Families, Stock, and Distribution sections.

## 7. Test plan

| Test name | Checks criterion | Test file |
|---|---|---|
| Reject invalid or missing report month | R10 | `tests/04-monthly-reports.test.ts` |
| Return 0 served for no distributions | R22 | `tests/04-monthly-reports.test.ts` |
| Count unique served families for a month | R22, R18 | `tests/04-monthly-reports.test.ts` |
| Include all five areas with 0 values | R23 | `tests/04-monthly-reports.test.ts` |
| Count served families by family area | R23 | `tests/04-monthly-reports.test.ts` |
| Sum stock usage for small package | R24 | `tests/04-monthly-reports.test.ts` |
| Sum stock usage for large package | R24 | `tests/04-monthly-reports.test.ts` |
| Sum mixed package quantities | R24 | `tests/04-monthly-reports.test.ts` |
| Return all zero stock usage for no distributions | R24 | `tests/04-monthly-reports.test.ts` |
| Return eligible not-served CNICs in registration order | R25 | `tests/04-monthly-reports.test.ts` |
| Exclude review/not-eligible families from notServed | R25 | `tests/04-monthly-reports.test.ts` |
| Mask not-served CNIC values for report output | R9 | `tests/04-monthly-reports.test.ts` |
| Generate CSV for an available report | R26 | `tests/04-monthly-reports.test.ts` |
| Download CSV for an empty report with zeros | R26 | `tests/04-monthly-reports.test.ts` |
| Confirm report generation does not mutate saved data | R10 | `tests/04-monthly-reports.test.ts` |
| Preserve Families, Stock, and Distribution regressions | R1–R21 | Existing tests plus complete suite |

Manual acceptance:

- Generate a report for a month with distributions and verify all totals.
- Generate a report for a month with no distributions and verify all zeros.
- Verify every approved area is visible.
- Verify eligible but not-served CNICs are masked and in registration order.
- Verify CSV download contains the selected month's report data without full CNICs.
- Refresh and confirm existing saved data and report behavior remain.
- Verify month, report, and CSV controls work by keyboard and at mobile width.

## 8. Risks

- Distribution data currently includes package quantities and dates, so report
  calculations depend on both fields remaining in saved data.
- The exact CSV layout is unspecified and must not be invented.
- A month string must be validated without assuming a timezone or date range.
- CNIC masking must occur in report output and CSV while internal matching
  continues to use the full saved CNIC.
- Counted families must be unique even if malformed duplicate saved distribution
  records exist.
- Existing Families, Stock, and Distribution behavior must remain unchanged.

Dependencies:

- Existing `MonthlyReport`, `AREAS`, `ITEMS`, `Family`, `Status`, and
  `RationDesk` contracts.
- Existing successful Distribution records and package quantities.
- Existing browser localStorage data shape.
- CSV layout decisions remain dependent on client clarification.
