# Tasks: Stock Management

- Plan: specs/02-stock/plan.md

> Each task is small and testable. Tests come before implementation. Tick [x]
> only when the documented check passes.

- [x] 1 (R11): Add failing tests that a new desk starts with flour, rice, sugar, oil, and daal at 0 | Files: `tests/02-stock.test.ts` | Done when: `getStock()` is expected to return all five zero quantities and fails before implementation.
- [x] 2 (R11): Add failing tests that stock item units and names cover the five approved ITEMS | Files: `tests/02-stock.test.ts` | Done when: flour/rice/sugar/daal kg and oil litres are represented in the test plan and no other item is accepted.
- [x] 3 (R12): Add failing tests for positive whole-number stock additions | Files: `tests/02-stock.test.ts` | Done when: adding 10 flour and another positive quantity increments the existing item quantity.
- [x] 4 (R12): Add failing tests for zero, negative, fractional, and non-number quantities | Files: `tests/02-stock.test.ts` | Done when: each invalid quantity returns a clear failure and leaves stock unchanged.
- [x] 5 (R11, R12): Add failing tests that unknown or missing stock items are refused | Files: `tests/02-stock.test.ts` | Done when: only flour/rice/sugar/oil/daal are accepted and existing stock is unchanged.
- [x] 6 (R15): Add failing tests that stock operations cannot reduce an item below 0 | Files: `tests/02-stock.test.ts` | Done when: negative-result operations are refused and no stock or family data changes.
- [x] 7 (R13): Add failing tests for small and large package quantity constants | Files: `tests/02-stock.test.ts` | Done when: 1–4-member and 5+-member package quantities match R13 exactly.
- [x] 8 (R14): Record the missing low-stock threshold as a blocked test condition | Files: `tests/02-stock.test.ts`, `specs/02-stock/spec.md` | Done when: no invented numeric threshold is tested and the missing threshold is documented.
- [x] 9 (R11, R12, R15): Add failing saved-data tests that preserve Families and stock together | Files: `tests/02-stock.test.ts` | Done when: saved data restores both registered families and stock, and invalid stock changes preserve both.
- [x] 10 (R11, R15): Implement stock data initialization and `getStock()` | Files: `lib/ration-desk.ts` | Done when: all five quantities start at 0 and all Stock tests for R11 pass.
- [x] 11 (R12): Implement item and positive whole-number quantity validation | Files: `lib/ration-desk.ts` | Done when: R12 tests pass and invalid quantities return clear failures.
- [x] 12 (R12, R15): Implement atomic `addStock(item, quantity)` | Files: `lib/ration-desk.ts` | Done when: valid additions increase stock; invalid or negative-result operations change no stock or Families data.
- [x] 13 (R13): Store the R13 package quantity rules for future Distribution use | Files: `lib/ration-desk.ts` | Done when: small/large package quantities match R13 and no stock is deducted.
- [x] 14 (R14): Leave low-stock behavior unimplemented until the threshold is provided | Files: `lib/ration-desk.ts` | Done when: no invented threshold or warning rule is added.
- [x] 15 (R11, R12, R15): Extend saved-data parsing and `getData()` for combined Families and stock data | Files: `lib/ration-desk.ts` | Done when: saved stock restores with existing Families and data remains independent by desk instance.
- [x] 16 (R11, R12, R14): Implement the Stock section in the existing page | Files: `app/page.tsx`, `app/globals.css` | Done when: all five quantities and units are visible, positive whole-number additions work, and clear validation messages appear.
- [ ] 17 (R11–R15): Run manual Stock acceptance checks | Files: no source required | Done when: initial zeros, valid additions, invalid quantities, refresh persistence, unchanged Families, masking, and responsive keyboard use are verified.
- [x] Last: run `npm test` and `npm run build`, update the Stock spec status to Done | Done when: all existing and Stock tests pass, build passes, and no new feature outside R11–R15 is added
