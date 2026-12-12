# Spec: Distribution Day

- Feature: 03 Distribution
- Status: Done

> A spec says WHAT and WHY. It does not describe implementation code or
> technology choices.

## 1. Goal

Distribution Day lets a desk volunteer give ration to a registered eligible
family, record the ration, reduce the available stock, and provide a slip
number. The feature must refuse families that are ineligible, review status,
not registered, have already received ration in the month, or cannot receive
the complete required package.

The purpose is to prevent duplicate monthly collections and ensure that ration
is given only when both family eligibility and all package stock requirements
are satisfied.

## 2. User stories

- As a volunteer, I want to enter a family's CNIC, so that I can check whether
  it is registered and eligible for ration.
- As a volunteer, I want only eligible families accepted, so that review and
  not-eligible families are not given ration.
- As a volunteer, I want the system to prevent a second monthly distribution,
  so that one family does not collect ration twice in the same month.
- As a volunteer, I want the family size to determine the package, so that small
  and large families receive the correct ration quantities.
- As a volunteer, I want the operation refused when stock is insufficient, so
  that no partial or stock-negative ration is given.
- As a volunteer, I want successful distributions recorded and given a slip
  number, so that the desk has a distribution record.

## 3. Rules

- R16: Only families with eligible status get ration.
- R16: Review-status and not-eligible-status families are refused with a clear
  message.
- R17: A CNIC that is not registered is refused.
- R18: A family gets ration only once in a month.
- R19: The package is selected from the family size:
  - Small package for 1 to 4 members:
    - Flour: 10 kg.
    - Rice: 5 kg.
    - Sugar: 2 kg.
    - Oil: 2 litres.
    - Daal: 2 kg.
  - Large package for 5 or more members:
    - Flour: 20 kg.
    - Rice: 10 kg.
    - Sugar: 4 kg.
    - Oil: 4 litres.
    - Daal: 4 kg.
- R19: If any item in the required package is insufficient, the distribution is
  refused and nothing changes.
- R20: A successful distribution reduces the five stock quantities by the exact
  package quantities.
- R21: Every successful ration distribution receives a slip number.

## 4. Acceptance criteria

- R16-a: Given a registered family with eligible status, when distribution is
  requested and all stock checks pass, then the distribution can proceed.
- R16-b: Given a registered family with review status, when distribution is
  requested, then it is refused with a clear message and no stock or distribution
  record changes.
- R16-c: Given a registered family with not-eligible status, when distribution
  is requested, then it is refused with a clear message and no stock or
  distribution record changes.
- R17-a: Given a valid-format CNIC that is not registered, when distribution is
  requested, then it is refused with a clear message and no stock or distribution
  record changes.
- R18-a: Given a family has not received ration in the selected month, when
  distribution is requested and all other checks pass, then it can receive ration.
- R18-b: Given a family has already received ration in the selected month, when
  distribution is requested again, then it is refused and no stock or distribution
  record changes.
- R19-a: Given an eligible family with 1 to 4 members, when the package is
  calculated, then it requires 10 flour, 5 rice, 2 sugar, 2 oil, and 2 daal.
- R19-b: Given an eligible family with 5 or more members, when the package is
  calculated, then it requires 20 flour, 10 rice, 4 sugar, 4 oil, and 4 daal.
- R19-c: Given enough stock for every item in the selected package, when
  distribution is requested, then distribution can proceed.
- R19-d: Given insufficient stock for one or more items in the selected package,
  when distribution is requested, then it is refused and no stock or distribution
  record changes.
- R20-a: Given a successful small-package distribution, when it is completed,
  then flour decreases by 10, rice by 5, sugar by 2, oil by 2, and daal by 2.
- R20-b: Given a successful large-package distribution, when it is completed,
  then flour decreases by 20, rice by 10, sugar by 4, oil by 4, and daal by 4.
- R20-c: Given a refused distribution, when no stock check or validation passes,
  then every stock quantity remains unchanged.
- R21-a: Given a successful distribution, when it is completed, then a slip
  number is returned.
- R21-b: Given a refused distribution, when no distribution is completed, then
  no slip number is returned.

## 5. Distribution workflow

The volunteer submits a CNIC and distribution date.

Before any saved change, the system must:

1. Check that the CNIC belongs to a registered family.
2. Check that the family status is eligible.
3. Check that the family has not received ration in the month of the distribution
   date.
4. Select the small or large package from the family member count.
5. Check that every item in the selected package is available in sufficient
   quantity.
6. Complete the distribution only when all previous checks pass.

A successful distribution:

- Records the distribution and its family CNIC.
- Records the selected package.
- Records the distribution date.
- Reduces all affected stock quantities by the package quantities.
- Returns a slip number.

Only after every check passes may records or stock change.

## 6. Functional requirements

- The desk can request a distribution using a CNIC and date.
- The system retrieves the registered family and assigned status.
- The system refuses review and not-eligible families.
- The system refuses CNICs that are not registered.
- The system prevents a family from receiving ration more than once in the same
  month.
- The system calculates the small or large package from family size.
- The system checks every package item before changing stock.
- The system changes stock only after all distribution checks pass.
- The system returns a slip number for every successful distribution.
- The system saves no distribution or stock change when it refuses distribution.

## 7. Stock-related rules

- Stock is checked for flour, rice, sugar, oil, and daal.
- Stock can never go below 0.
- The selected package must be fully available before distribution.
- A shortage of any one required item is sufficient to refuse the full
  distribution.
- No partial package is given.
- Stock is reduced only after eligibility, monthly duplicate, and package stock
  checks pass.

## 8. Validation and error handling

- A missing or malformed CNIC must receive a clear error.
- A family that is not registered must receive a clear not-registered message.
- A review-family distribution must receive a clear refusal message.
- A not-eligible-family distribution must receive a clear refusal message.
- A repeated monthly distribution must receive a clear duplicate-month message.
- Insufficient stock must receive a clear insufficiency message.
- Every refused distribution must save no distribution record and change no
  stock quantity.
- A successful distribution must return `{ ok: true, slip, package }` through
  the existing distribution contract.
- A refused distribution must return `{ ok: false, error: "clear message" }`.

## 9. Edge cases

- CNICs must remain masked wherever family or distribution information is shown.
- A family can receive ration in two different months.
- An eligible family with exactly 4 members receives the small package.
- An eligible family with exactly 5 members receives the large package.
- If one package item is insufficient, the entire distribution is refused.
- If distribution is requested with stock already at 0 for a required item,
  the distribution is refused.
- A duplicate monthly attempt must not reduce stock or create a second slip.
- If saved data is malformed or missing, Families and Stock behavior that is
  already restored must remain unaffected as required by the existing data
  contract.

## 10. Privacy requirements

- Use only made-up names, CNICs, and phone numbers.
- Never show a full CNIC on the screen.
- Mask CNIC values in distribution input results or records using
  `42101-*******-1`.
- A refusal message must not expose another family's full details.
- Do not commit real personal details, credentials, or secrets.
- Distribution records must use localStorage under the existing browser-saved
  data approach.
- No Supabase or external database integration is included.

## 11. Interaction with Families and Stock

Distribution depends on the Families feature for registration, family size,
and eligibility status. It does not change or validate Families rules itself.

Distribution depends on the Stock feature for the five stock quantities and
package availability. It does not add stock or replace stock management.

R13 package quantities are used as the package sizes:

| Family size | Flour | Rice | Sugar | Oil | Daal |
|---|---|---|---|---|---|
| 1 to 4 | 10 kg | 5 kg | 2 kg | 2 litres | 2 kg |
| 5 or more | 20 kg | 10 kg | 4 kg | 4 litres | 4 kg |

The result of Distribution is consumed by the later Monthly Report feature,
but report behavior is not included here.

## 12. Not included

- Editing or deleting families.
- Editing or deleting distributions.
- SMS or WhatsApp messages.
- Printing.
- Family registration changes.
- Stock arrival changes.
- Low-stock threshold changes.
- Monthly reporting.
- CSV export.
- Optional database or login support.
- Supabase integration.

## 13. Questions and client answers

| Question | Client's answer |
|---|---|
| What slip-number format should be used? | Not specified in the brief. The exact format must be clarified before implementation. |
| How is a month identified from a distribution date? | R18 and R21 require a month, while R20 examples use dates like `2026-12-14` and monthly reporting uses `2026-12`. Exact timezone behavior is not specified. |
| How should review and not-eligible refusals distinguish their reason? | R16 requires a clear message; exact text is not specified. |
| Are duplicate monthly distributions checked across a date only or across saved data? | R18 requires once per month. Saved distribution records must persist the family and date. |

## 14. Change log

- v1 (2026-12-12): first version based on R16–R21 in the client brief
