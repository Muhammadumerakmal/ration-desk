# Tasks: Distribution Day

- Plan: specs/03-distribution/plan.md

> Each task is small and testable. Tests come before implementation. Tick [x]
> only when the documented check passes.

- [x] 1 (R17): Add failing tests for missing, malformed, and unregistered CNIC distribution requests | Files: `tests/03-distribution.test.ts` | Done when: clear refusal results are tested and no stock or distribution record changes.
- [x] 2 (R16): Add failing tests that review and not-eligible families are refused | Files: `tests/03-distribution.test.ts` | Done when: both statuses return clear failures and leave stock and records unchanged.
- [x] 3 (R16): Add failing tests that eligible families may proceed only after all distribution checks pass | Files: `tests/03-distribution.test.ts` | Done when: eligible status is tested with successful and refused stock scenarios.
- [x] 4 (R18): Add failing tests that reject the same family twice in one month | Files: `tests/03-distribution.test.ts` | Done when: second same-month distribution leaves stock and distribution data unchanged.
- [x] 5 (R18): Add failing tests that allow the same family in a later month | Files: `tests/03-distribution.test.ts` | Done when: a later YYYY-MM distribution succeeds independently of the earlier record.
- [x] 6 (R19): Add failing tests for small-package selection and exact quantities | Files: `tests/03-distribution.test.ts` | Done when: 1–4-member families return 10 flour, 5 rice, 2 sugar, 2 oil, and 2 daal.
- [x] 7 (R19): Add failing tests for large-package selection and exact quantities | Files: `tests/03-distribution.test.ts` | Done when: 5+-member families return 20 flour, 10 rice, 4 sugar, 4 oil, and 4 daal.
- [x] 8 (R19, R15): Add failing tests that refuse insufficient stock for every stock item | Files: `tests/03-distribution.test.ts` | Done when: shortage in each of flour/rice/sugar/oil/daal refuses the whole distribution atomically.
- [x] 9 (R20): Add failing tests for exact small-package stock deductions | Files: `tests/03-distribution.test.ts` | Done when: successful small distribution reduces all five quantities by R13/R19 values.
- [x] 10 (R20): Add failing tests for exact large-package stock deductions | Files: `tests/03-distribution.test.ts` | Done when: successful large distribution reduces all five quantities by R13/R19 values.
- [x] 11 (R20): Add failing atomic-failure tests for stock, distribution records, and Families preservation | Files: `tests/03-distribution.test.ts` | Done when: every refused distribution leaves stock, Families, and distribution state unchanged.
- [x] 12 (R21): Add failing tests that successful distributions return a slip and refused distributions return none | Files: `tests/03-distribution.test.ts` | Done when: success has a string slip and failure has no slip field.
- [x] 13 (R18, R20, R21): Add failing saved-data tests for distribution records, stock, and Families continuity | Files: `tests/03-distribution.test.ts` | Done when: createRationDesk(saved) restores successful distribution history and stock changes.
- [x] 14 (R16, R17, R18, R19, R20): Implement distribution eligibility and package validation helpers | Files: `lib/ration-desk.ts` | Done when: R16–R20 validation tests pass and no changes occur before every check succeeds.
- [x] 15 (R18): Implement saved monthly duplicate detection | Files: `lib/ration-desk.ts` | Done when: same-month requests are refused and later-month requests are allowed.
- [x] 16 (R19, R20): Implement package selection and atomic stock sufficiency/deduction | Files: `lib/ration-desk.ts` | Done when: small/large package checks and exact deductions pass.
- [x] 17 (R21): Implement successful slip return and distribution record creation | Files: `lib/ration-desk.ts` | Done when: success returns `{ ok: true, slip, package }` and records it with saved data.
- [x] 18 (R18, R20, R21): Extend saved-data parsing and getData() for distribution records | Files: `lib/ration-desk.ts` | Done when: distribution records restore across createRationDesk(saved) and remain isolated by desk.
- [x] 19 (R16–R21): Implement the Distribution screen with CNIC/date inputs and masked output | Files: `app/page.tsx`, `app/globals.css` | Done when: success and refusal messages are clear, CNIC stays masked, and no full CNIC is displayed.
- [ ] 20 (R16–R21): Run manual Distribution acceptance checks | Files: no source required | Done when: eligibility, duplicate month, package stock, stock deduction, slip, localStorage refresh, and keyboard use are verified.
- [x] Last: run `npm test` and `npm run build`, update the Distribution spec status to Done | Done when: Families, Stock, and Distribution tests pass, build passes, and no Monthly Report code is added
