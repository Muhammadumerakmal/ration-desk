# Spec: Stock Management

- Feature: 02 Stock
- Status: Done

> A spec says WHAT and WHY. It does not describe implementation code or
> technology choices.

## 1. Goal

Stock Management lets desk volunteers record ration supplies that arrive and
see the quantities currently available. The feature covers the five ration
items, stock quantities, package consumption sizes, low-stock warnings, and
the rule that stock can never become negative.

This feature builds on Families Management by preparing the stock quantities
needed when eligible families receive ration. It must preserve registered
families and existing saved Families data.

## 2. User stories

- As a volunteer, I want to record incoming flour, rice, sugar, oil, or daal,
  so that the desk knows what stock is available.
- As a volunteer, I want to see the current quantity of each ration item,
  so that I can understand available stock.
- As a volunteer, I want a warning when an item is running low, so that I can
  notice a supply problem.
- As a volunteer, I want invalid stock additions refused, so that stock data
  remains accurate and cannot become negative.

## 3. Rules

- R11: The desk keeps five items:
  - Flour in kilograms.
  - Rice in kilograms.
  - Sugar in kilograms.
  - Oil in litres.
  - Daal in kilograms.
- R11: Every stock quantity starts at 0.
- R12: When stock arrives, volunteers add it to one of the five items.
- R12: Added quantity must be a whole number greater than 0.
- R13: A small package is for families with 1 to 4 members and contains:
  - Flour: 10 kg.
  - Rice: 5 kg.
  - Sugar: 2 kg.
  - Oil: 2 litres.
  - Daal: 2 kg.
- R13: A large package is for families with 5 or more members and contains:
  - Flour: 20 kg.
  - Rice: 10 kg.
  - Sugar: 4 kg.
  - Oil: 4 litres.
  - Daal: 4 kg.
- R14: The system shows a warning when an item is running low.
- R15: Stock can never go below 0.

## 4. Acceptance criteria

- R11-a: Given a new desk, when stock is first accessed, then flour, rice,
  sugar, oil, and daal each have a quantity of 0.
- R11-b: Given the five stock items, when they are displayed, then flour and
  daal are identified as kg, rice and sugar are identified as kg, and oil is
  identified as litres.
- R12-a: Given an item and a whole-number quantity above 0, when stock arrives,
  then that quantity is added to the item's existing stock.
- R12-b: Given a quantity of 0, when stock is added, then it is refused and
  stock does not change.
- R12-c: Given a negative quantity, when stock is added, then it is refused and
  stock does not change.
- R12-d: Given a fractional quantity, when stock is added, then it is refused
  and stock does not change.
- R12-e: Given a non-number quantity, when stock is added, then it is refused
  and stock does not change.
- R13-a: Given a family with 1, 2, 3, or 4 members, when the small-package
  quantity is determined, then the package uses 10 flour, 5 rice, 2 sugar,
  2 oil, and 2 daal.
- R13-b: Given a family with 5 or more members, when the large-package quantity
  is determined, then the package uses 20 flour, 10 rice, 4 sugar, 4 oil, and
  4 daal.
- R14-a: Given an item is running low under the approved low-stock threshold,
  when stock is viewed or updated, then a clear warning is shown for that item.
- R14-b: Given no approved threshold is provided, the threshold is not defined
  by this spec and no invented numeric warning level is added.
- R15-a: Given all stock operations are valid, when stock is checked, then none
  of the five quantities is below 0.
- R15-b: Given an attempted operation that would reduce an item below 0, when
  it is requested, then it is refused and stock does not change.

## 5. Functional requirements

- The system keeps separate quantities for flour, rice, sugar, oil, and daal.
- The system initializes stock quantities to 0.
- The volunteer can add a positive whole-number quantity to an existing stock
  item.
- The system displays current stock quantities for all five items.
- The system shows low-stock warnings according to R14.
- The system refuses invalid stock additions and stock reductions that would
  make an item negative.
- The stock package quantities in R13 remain available for the later Distribution
  feature and do not create a distribution or ration action in this feature.

## 6. Stock validation rules

| Data | Requirement |
|---|---|
| Item | One of flour, rice, sugar, oil, or daal |
| Quantity | A whole number above 0 when stock is added |
| Flour | Kilograms; stored quantity cannot be below 0 |
| Rice | Kilograms; stored quantity cannot be below 0 |
| Sugar | Kilograms; stored quantity cannot be below 0 |
| Oil | Litres; stored quantity cannot be below 0 |
| Daal | Kilograms; stored quantity cannot be below 0 |

Package quantities:

| Package | Family size | Flour | Rice | Sugar | Oil | Daal |
|---|---|---|---|---|---|---|
| Small | 1 to 4 members | 10 kg | 5 kg | 2 kg | 2 litres | 2 kg |
| Large | 5 or more members | 20 kg | 10 kg | 4 kg | 4 litres | 4 kg |

## 7. Error and edge cases

- An unrecognized stock item must be refused.
- A missing or non-number stock quantity must be refused.
- Zero, negative, and fractional quantities must be refused when adding stock.
- A stock operation that would produce a quantity below 0 must be refused.
- Invalid stock actions must save nothing and change no stock quantity.
- Clearing or replacing stock must not erase registered family records.
- Stock quantities must remain independent for every desk instance.
- Low-stock warning behavior depends on an unresolved threshold in R14.
- No family CNIC should be masked or otherwise changed because stock is
  viewed or updated.

## 8. Data handling and privacy

- Saved data must use the existing localStorage approach and preserve Families
  records already stored by the app.
- Stock data belongs in the same saved desk data returned by `getData()` and
  restored by `createRationDesk(saved)`, so it continues across browser refresh.
- Only stock quantities and item names are required for this feature.
- No family personal information is required to add or view stock.
- Existing Family CNIC privacy remains in force: full CNIC values must not be
  shown on the screen.
- No real personal details, credentials, database configuration, or secrets
  should be added to localStorage or the repository.
- Supabase and other database integrations are not included.

## 9. Relationship to Families Management

- Families remain separate from stock quantities.
- The Family member count determines whether a small or large package is used
  later during Distribution.
- Stock Management does not distribute ration or change stock as a result of
  family eligibility.
- A family remains saved independently of stock validation or stock changes.
- No Families validation rules are changed by this feature.

## 10. Not included

- Distribution to families.
- Eligibility checks during distribution.
- Monthly duplicate-distribution checks.
- Slip numbers.
- Monthly reporting.
- Editing or deleting family records.
- SMS or WhatsApp messages.
- Printing.
- Database or login support.
- Supabase integration.

## 11. Questions and client answers

| Question | Client's answer |
|---|---|
| What numeric threshold means that an item is running low in R14? | Not specified by the brief. It must be clarified before implementation rather than invented. |
| Should package quantities themselves deduct stock in this feature? | The brief does not say. R13 is present under Stock, but ration reduction is assigned to R20 during Distribution. No deduction is included here. |
| Can stock be replaced, edited, or deleted? | Only adding arrived stock is specified in R12. Editing or deleting stock is not included. |
| Are stock quantities in whole numbers only? | R12 specifies a whole-number quantity above 0 when stock arrives. R15 prevents stock from going below 0. |

## 12. Change log

- v1 (2026-12-12): first version based on R11–R15 in the client brief
