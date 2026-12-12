# Plan: Stock Management

- Spec: specs/02-stock/spec.md

> This plan describes HOW the approved Stock specification will be built.
> It adds no new requirements.

## 1. Approach

Implement Stock Management in the existing Next.js, TypeScript, and Vitest
project. Keep stock validation and stock quantities in `lib/ration-desk.ts`
and keep localStorage persistence and stock controls in `app/`.

Preserve the existing Families implementation and every lead-defined export.
The stock data must be restored together with registered families through
`createRationDesk(saved)`, and UI writes must use the existing browser-storage
approach.

Testing is test-first: add Stock tests for R11–R15, confirm they fail against
the current unimplemented stock methods, then implement the smallest business
and UI changes that make them pass.

The client did not provide a numeric low-stock threshold. R14 will remain
explicitly unresolved until that value is specified; no invented threshold will
be added to this plan.

## 2. Files

| File | New or changed | What it does |
|---|---|---|
| `lib/ration-desk.ts` | Changed | Stores and validates the five stock quantities, implements `addStock`, `getStock`, and `getLowStockItems`, and restores stock with saved data |
| `app/page.tsx` | Changed | Adds Stock controls and stock display while retaining the Families registration UI |
| `app/globals.css` | Changed | Styles the Stock section, low-stock indication, validation messages, and responsive layout |
| `tests/02-stock.test.ts` | New | Tests R11–R15 and stock/Families data preservation |
| `specs/02-stock/spec.md` | Already exists | Records Stock goals, rules, acceptance criteria, and exclusions |
| `specs/02-stock/plan.md` | New | Records the technical approach |
| `specs/02-stock/tasks.md` | New | Records ordered test-first tasks |

No Distribution, Monthly Report, database, login, or Supabase code is part of
this feature.

## 3. Data

Stock is a record keyed by the existing `Item` values:

```ts
{
  flour: 0,
  rice: 0,
  sugar: 0,
  oil: 0,
  daal: 0
}
```

The saved desk data must preserve both families and stock. It will remain
opaque through `DeskData`, but future implementation data should have a shape
equivalent to:

```ts
{
  families: [
    {
      name: "Test Family",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Lyari",
      members: 4,
      income: 24000,
      status: "eligible"
    }
  ],
  stock: {
    flour: 0,
    rice: 0,
    sugar: 0,
    oil: 0,
    daal: 0
  }
}
```

The full CNIC remains internally available for family lookup and duplicate
checks. No Families record or CNIC display behavior changes in this feature.

## 4. Validation approach

Before `addStock(item, quantity)` changes saved data:

- Validate that `item` is one of `ITEMS`: flour, rice, sugar, oil, or daal.
- Validate that `quantity` is a finite number.
- Validate that `quantity` is a whole number.
- Validate that `quantity` is greater than 0.
- Ensure the resulting item quantity cannot become below 0.
- Return a clear failure result before changing stock for every invalid case.

The existing action result shape is:

```ts
{ ok: true }
// or
{ ok: false, error: "clear message" }
```

`getStock()` returns all five items with current quantities.
`getLowStockItems()` returns items that meet an already-approved R14 rule.
Because R14's threshold is missing, implementation must not invent or test a
numeric threshold.

R13 package quantities are retained for later Distribution logic:

| Package | Family size | Flour | Rice | Sugar | Oil | Daal |
|---|---|---|---|---|---|---|
| Small | 1 to 4 | 10 kg | 5 kg | 2 kg | 2 litres | 2 kg |
| Large | 5 or more | 20 kg | 10 kg | 4 kg | 4 litres | 4 kg |

The Stock feature does not subtract these package quantities or distribute
anything.

## 5. Functions

| Function | Input | Output | Rules |
|---|---|---|---|
| `addStock(item, quantity)` | Stock item string and quantity number | `Result` | R11, R12, R15 |
| `getStock()` | None | `Record<Item, number>` | R11 |
| `getLowStockItems()` | None | `Item[]` | R14 |
| `createRationDesk(saved?)` | Optional saved desk data | `RationDesk` | R11, R12, R15 and Families preservation |
| `getData()` | None | `DeskData` | localStorage restoration and Families preservation |

The existing `ITEMS`, `AREAS`, `Family`, `FamilyInput`, `Status`, `RationDesk`,
`Result`, and `DeskData` contracts remain unchanged.

## 6. Screens

The Stock screen section includes:

- A stock item selector limited to flour, rice, sugar, oil, and daal.
- A quantity input for positive whole-number arrived stock.
- An add-stock action.
- Current quantities for all five items.
- A clear warning message for invalid additions.
- Unit labels: flour, rice, sugar, and daal in kg; oil in litres.
- Visible low-stock indication only after R14 threshold clarification.

The Families registration section remains visible and usable. The screen does
not add Distribution or Monthly Report controls.

## 7. Test plan

| Test name | Checks criterion | Test file |
|---|---|---|
| New desk starts all stock at zero | R11 | `tests/02-stock.test.ts` |
| Stock shape contains all five items | R11 | `tests/02-stock.test.ts` |
| Positive whole-number stock is added | R12 | `tests/02-stock.test.ts` |
| Zero stock quantity is refused atomically | R12, R15 | `tests/02-stock.test.ts` |
| Negative stock quantity is refused atomically | R12, R15 | `tests/02-stock.test.ts` |
| Fractional stock quantity is refused atomically | R12, R15 | `tests/02-stock.test.ts` |
| Non-number stock quantity is refused atomically | R12, R15 | `tests/02-stock.test.ts` |
| Unknown stock item is refused atomically | R11, R12 | `tests/02-stock.test.ts` |
| Stock cannot become negative | R15 | `tests/02-stock.test.ts` |
| Small package quantities are preserved as constants in implementation data | R13 | `tests/02-stock.test.ts` |
| Large package quantities are preserved as constants in implementation data | R13 | `tests/02-stock.test.ts` |
| Saved stock restores with Families records | R11, R12, R15 | `tests/02-stock.test.ts` |
| Invalid stock operations preserve all existing desk data | R12, R15 | `tests/02-stock.test.ts` |
| Low-stock behavior is not invented before threshold approval | R14 | No numeric test until threshold is provided |

Manual acceptance:

- Start a new desk and confirm all five quantities show 0.
- Add a positive whole number to each item and confirm the quantity increases.
- Attempt 0, negative, fractional, and non-number quantities and confirm clear
  refusal with unchanged stock.
- Attempt an unknown item and confirm clear refusal.
- Refresh the browser and confirm stock and Families remain available.
- Confirm no full CNIC appears in the Families or Stock area.
- Confirm low-stock display is not presented with an invented threshold.

## 8. Risks

- The saved-data shape previously contains Families but now must also restore
  stock without losing Families records.
- Hidden tests may call `addStock`, `getStock`, or `getLowStockItems`; these
  exports must keep their exact signatures and result shape.
- Invalid stock additions must not mutate saved data, including family data.
- Separate desk instances must not share stock quantities.
- R14 has no approved threshold and cannot be safely automated yet.
- Browser localStorage must serialize and restore stock reliably.
- UI validation must not replace business validation in `lib/ration-desk.ts`.

Dependencies:

- Existing Families implementation and tests must remain green.
- `ITEMS` and `Record<Item, number>` must remain the stock item source.
- Browser storage must preserve the combined saved desk shape.
- R14 threshold approval is required before implementation of low-stock tests
  or numeric warning behavior.
