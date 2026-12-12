# Plan: Distribution Day

- Spec: specs/03-distribution/spec.md

> This plan describes HOW the approved Distribution specification will be
> built. It adds no new rules.

## 1. Approach

Implement Distribution Day inside the existing Next.js, TypeScript, and
Vitest project. Keep family lookup, eligibility checks, monthly duplicate
checks, package calculation, stock sufficiency checks, and atomic stock
changes in `lib/ration-desk.ts`. Keep the Distribution form and localStorage
writes in `app/`.

Tests will be written before implementation. Each distribution rule will have
focused Vitest coverage before the matching implementation is added.

Preserve the existing Families and Stock implementation. Distribution must
read their saved data, but may not change Family rules or add stock.

The exact slip format and date timezone behavior are not specified in the
brief. No invented slip format or timezone rule will be added. Date input
format will remain as described by the existing contract:
`2026-12-14`, with monthly duplicate checks based on the supplied YYYY-MM
prefix.

## 2. Files

| File | New or changed | What it does |
|---|---|---|
| `lib/ration-desk.ts` | Changed | Implements eligible-family lookup, monthly duplicate checks, package selection, atomic stock deduction, slip creation, and distribution records |
| `tests/03-distribution.test.ts` | New | Tests R16–R21, atomic failures, package quantities, duplicate months, and saved-data continuation |
| `app/page.tsx` | Changed | Adds the Distribution form and clear success/refusal output |
| `app/globals.css` | Changed | Styles the Distribution section, masked family details, and validation messages |
| `specs/03-distribution/spec.md` | Already exists | Records Distribution goals, rules, acceptance criteria, and exclusions |
| `specs/03-distribution/plan.md` | New | Records the technical approach |
| `specs/03-distribution/tasks.md` | New | Records ordered test-first tasks |

No Monthly Report, CSV export, Family editing, Stock editing, database,
authentication, or Supabase behavior is added.

## 3. Data

The existing `RationDesk` contract provides:

```ts
distribute(cnic: string, date: string): Result<{
  slip: string;
  package: Record<Item, number>;
}>
```

The saved desk data is expected to preserve Families, Stock, and Distribution
records. The conceptual saved shape is:

```ts
{
  families: Family[],
  stock: {
    flour: number,
    rice: number,
    sugar: number,
    oil: number,
    daal: number
  },
  distributions: [
    {
      cnic: "42101-1234567-1",
      date: "2026-12-14",
      slip: "slip-value",
      package: {
        flour: number,
        rice: number,
        sugar: number,
        oil: number,
        daal: number
      }
    }
  ]
}
```

The exact slip string format is not specified. The implementation must return
a string, but will not invent a format until the client provides one.

CNIC values remain internally available for family lookup and duplicate
monthly checks. Screen output uses `maskCnic()`.

## 4. Validation approach

Before `distribute(cnic, date)` changes saved data:

1. Validate the CNIC format or use the existing CNIC lookup contract.
2. Find the family matching the CNIC.
3. Return a clear error if the CNIC is not registered.
4. Return a clear error if the family status is review or not_eligible.
5. Derive the YYYY-MM month from the supplied date.
6. Check for an existing distribution for the same CNIC and month.
7. Select the small or large package by family member count.
8. Check that every package item is available in sufficient stock.
9. Return success only after every check passes.

Atomic behavior requires the distribution record and all five stock quantities
to change together. If any check fails, return `{ ok: false, error }` and leave
saved Families, Stock, and distribution records unchanged.

Small package:

```ts
{ flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 }
```

Large package:

```ts
{ flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 }
```

## 5. Functions

| Function | Input | Output | Rules |
|---|---|---|---|
| `distribute(cnic, date)` | CNIC string and date string | `{ ok: true, slip, package }` or `{ ok: false, error }` | R16–R21 |
| `getFamily(cnic)` | CNIC string | `Family \| undefined` | R16, R17 |
| `getStock()` | None | `Record<Item, number>` | R19, R20 |
| `getData()` | None | `DeskData` | R18, R20, R21 |
| `createRationDesk(saved?)` | Optional saved desk data | `RationDesk` | R16–R21 and preservation |
| `maskCnic(cnic)` | CNIC string | Masked CNIC | R9 privacy |

Existing exported names and result shapes remain unchanged.

## 6. Screens

The Distribution screen includes:

- A CNIC input.
- A date input.
- A Give Ration or Distribute action.
- A clear success message containing the returned slip number.
- A clear refusal message for eligibility, registration, duplicate month,
  malformed input, or insufficient stock.
- Masked family/CNIC output.

Families and Stock sections remain visible and usable. The screen does not add
monthly reporting or CSV download controls.

## 7. Test plan

| Test name | Checks criterion | Test file |
|---|---|---|
| Reject an unregistered valid-format CNIC | R17 | `tests/03-distribution.test.ts` |
| Reject review-family distribution | R16 | `tests/03-distribution.test.ts` |
| Reject not-eligible-family distribution | R16 | `tests/03-distribution.test.ts` |
| Allow eligible-family distribution | R16 | `tests/03-distribution.test.ts` |
| Reject malformed or missing CNIC/date | R17, R10 | `tests/03-distribution.test.ts` |
| Reject same-CNIC distribution twice in one month | R18 | `tests/03-distribution.test.ts` |
| Allow distribution for the same CNIC in a different month | R18 | `tests/03-distribution.test.ts` |
| Calculate and return the small package for 1–4 members | R19 | `tests/03-distribution.test.ts` |
| Calculate and return the large package for 5+ members | R19 | `tests/03-distribution.test.ts` |
| Refuse when any required stock item is insufficient | R19, R15 | `tests/03-distribution.test.ts` |
| Refuse without changing stock or records | R19, R20 | `tests/03-distribution.test.ts` |
| Reduce small-package stock exactly | R20 | `tests/03-distribution.test.ts` |
| Reduce large-package stock exactly | R20 | `tests/03-distribution.test.ts` |
| Return a slip on successful distribution | R21 | `tests/03-distribution.test.ts` |
| Return no slip on refused distribution | R21 | `tests/03-distribution.test.ts` |
| Restore distribution records, stock, and Families from saved data | R18, R20, R21 | `tests/03-distribution.test.ts` |

Manual acceptance:

- Distribute to an eligible small-family and verify exact stock deductions.
- Distribute to an eligible large-family and verify exact stock deductions.
- Attempt a review and not-eligible family and verify clear refusal.
- Attempt an unregistered CNIC and verify clear refusal.
- Attempt twice in the same month and verify no second stock or slip change.
- Attempt in a later month and verify distribution can proceed.
- Attempt distribution with one insufficient stock item and verify all stock
  and distribution records remain unchanged.
- Refresh the browser and verify distribution records and stock persist.
- Verify CNIC display remains masked.

## 8. Risks

- The slip format is unspecified; hidden tests may expect only a non-empty
  string, but the exact format cannot be derived from the brief.
- Month extraction and date validation need a stable interpretation of the
  existing `YYYY-MM-DD` contract.
- Distribution records and stock deductions must be committed together.
- Duplicate monthly checks must use saved distribution records and not Family
  state.
- Different desk instances must remain independent.
- A malformed saved-data shape must not create an unintended distribution or
  negative stock quantity.
- UI CNIC input and success/refusal output must remain masked.

Dependencies:

- Existing Families registration and status implementation.
- Existing Stock quantities and `addStock` behavior.
- Existing `createRationDesk(saved)`, `getData()`, and `RationDesk` contracts.
- A client decision is needed before implementing an exact slip format.
