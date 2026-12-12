# Plan: Families Management

- Spec: specs/01-families/spec.md

> This plan describes HOW the approved Families specification will be built.
> It adds no new requirements.

## 1. Approach

Implement Families Management in the existing Next.js and TypeScript project.
Keep all family registration and validation rules in `lib/ration-desk.ts`, while
`app/` provides the volunteer-facing form and screen output. Browser storage
remains outside the business-rule file and will pass saved data back through
`createRationDesk(saved)`.

Tests will be written before implementation. Each family rule will be covered
by focused Vitest cases before its matching implementation is added. The
existing exported names, inputs, outputs, and result shapes will remain unchanged.

## 2. Files

| File | New or changed | What it does |
|---|---|---|
| `lib/ration-desk.ts` | Changed | Implements mask, desk creation, validation, registration, family lookup, and saved data contracts for Families |
| `tests/01-families.test.ts` | New | Tests R1–R10, masking, duplicate CNIC, status calculation, and atomic validation |
| `app/page.tsx` | Changed | Adds the Families screen and registration form |
| `app/globals.css` | Changed | Styles the Families form and result messages with accessible labels and focus states |
| `specs/01-families/spec.md` | Already exists | Records feature goals, rules, acceptance criteria, and exclusions |
| `specs/01-families/plan.md` | New | Records the proposed implementation approach |
| `specs/01-families/tasks.md` | New | Records ordered test-first implementation tasks |

No database, authentication, stock, distribution, report, SMS, printing, or
editing/deleting behavior is added in this feature.

## 3. Data

The existing `FamilyInput` shape is the registration input:

```ts
{
  name: "Test Volunteer",
  cnic: "42101-1234567-1",
  phone: "03001234567",
  area: "Lyari",
  members: 4,
  income: 24000
}
```

The existing `Family` shape adds the status:

```ts
{
  name: "Test Volunteer",
  cnic: "42101-1234567-1",
  phone: "03001234567",
  area: "Lyari",
  members: 4,
  income: 24000,
  status: "eligible"
}
```

Status values are `"eligible"`, `"review"`, or `"not_eligible"`.
Saved desk data is intentionally opaque through `DeskData`; it must preserve
registered families and must restore them through `createRationDesk(saved)`.
The current Families implementation will not define a database schema.

CNIC values are retained internally for duplicate checks and family lookup.
CNIC display in the UI and family result output must use the existing
`maskCnic()` contract.

## 4. Validation approach

Before registration, validate:

- Name: present and not blank after whitespace trimming.
- CNIC: exactly `42101-1234567-1` pattern, meaning 5 digits, dash,
  7 digits, dash, 1 digit.
- Phone: exactly 11 digits and beginning with `03`.
- Area: exactly one of `AREAS`.
- Members: a number, whole, and in the range 1 to 20.
- Income: a number and whole; the brief does not specify a maximum or a
  minimum, so zero or positive whole numbers are not rejected by R6 alone.
- Duplicate: no existing family may have the same CNIC.

Validation and duplicate checks run before any saved family is added.
Each action returns the existing result shape:

```ts
{ ok: true, status: "eligible" }
// or
{ ok: false, error: "clear message" }
```

Status is calculated from `income / members`:

| Income per person | Status |
|---|---|
| Up to Rs 8,000 | `"eligible"` |
| More than Rs 8,000 and up to Rs 12,000 | `"review"` |
| More than Rs 12,000 | `"not_eligible"` |

## 5. Functions

| Function | Input | Output | Rules |
|---|---|---|---|
| `maskCnic(cnic)` | CNIC string | Masked CNIC or clear safe behavior | R9 |
| `createRationDesk(saved?)` | Optional saved desk data | `RationDesk` instance | R7, R10 |
| `registerFamily(input)` | `FamilyInput` | `Result<{ status: Status }>` | R1–R8, R10 |
| `getFamily(cnic)` | CNIC string | `Family \| undefined` | R7, R9 |
| `getData()` | None | `DeskData` | R10 and saved-data continuation |

UI code may call these methods but may not duplicate business validation rules.

## 6. Screens

The Families screen includes:

- A registration form for name, CNIC, phone, area, members, and monthly income.
- Clear labels and visible validation/failure messages.
- A successful registration message showing the status.
- Masked CNIC display only.
- Keyboard and visible-focus support for form controls and actions.

The screen does not include editing, deletion, stock, distribution, or reports.

## 7. Test plan

| Test name | Checks criterion | Test file |
|---|---|---|
| Setup test remains | Vitest and contract discovery still work | `tests/setup.test.ts` |
| Mask valid and malformed CNIC inputs | R9 | `tests/01-families.test.ts` |
| Reject blank head-of-family names | R1, R10 | `tests/01-families.test.ts` |
| Accept and reject CNIC formats | R2, R10 | `tests/01-families.test.ts` |
| Accept and reject phone formats | R3, R10 | `tests/01-families.test.ts` |
| Accept only the five areas | R4, R10 | `tests/01-families.test.ts` |
| Enforce whole-member range | R5, R10 | `tests/01-families.test.ts` |
| Enforce whole monthly income | R6, R10 | `tests/01-families.test.ts` |
| Reject duplicate CNICs and preserve existing family | R7, R10 | `tests/01-families.test.ts` |
| Return eligible status at the Rs 8,000 boundary | R8 | `tests/01-families.test.ts` |
| Return review status through the Rs 12,000 boundary | R8 | `tests/01-families.test.ts` |
| Return not-eligible status above Rs 12,000 | R8 | `tests/01-families.test.ts` |
| Failed registration saves no family | R10 | `tests/01-families.test.ts` |
| Saved desk data restores registered families | R7, R10 | `tests/01-families.test.ts` |

Manual acceptance:

- Submit a valid made-up family and confirm the status is shown and CNIC is masked.
- Submit the same CNIC again and confirm a clear duplicate refusal.
- Submit one invalid field at a time and confirm the family is not saved.
- Reload the app and confirm the saved family remains where browser storage is
  available.
- Use Tab and keyboard submission and confirm controls and errors are readable.

## 8. Risks

- `DeskData` is currently `unknown`; browser storage mapping must preserve the
  lead-defined contract without exposing real data.
- CNIC matching must use the exact string format; whitespace or alternate
  formatting should not create an unintended duplicate match.
- Fractional or non-number values must be handled without silently coercing
  invalid input.
- Floating-point division can complicate exact boundaries; use direct
  arithmetic or a safe whole-number comparison at Rs 8,000 and Rs 12,000.
- The UI must not receive or display full CNIC values accidentally.
- Hidden tests may depend on exact exported names and return shapes.

Dependencies:

- Existing `FamilyInput`, `Family`, `Status`, `Result`, `RationDesk`, and
  `DeskData` contracts must remain unchanged.
- Vitest must stay available.
- Families implementation should stop before stock, distribution, or reports.
