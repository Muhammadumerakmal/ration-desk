# Tasks: Monthly Reports

- Plan: specs/04-monthly-reports/plan.md

> Each task is small and testable. Tests come before implementation. Tick [x]
> only when the documented check passes.

- [x] 1 (R22, R10): Add failing tests for missing and invalid `YYYY-MM` report months | Files: `tests/04-monthly-reports.test.ts` | Done when: invalid values are refused clearly and valid months proceed.
- [x] 2 (R22): Add failing tests for zero served families and unique served-family counts | Files: `tests/04-monthly-reports.test.ts` | Done when: empty months return 0 and repeated CNIC records cannot increase the family count.
- [x] 3 (R23): Add failing tests for all five area totals and zero-area states | Files: `tests/04-monthly-reports.test.ts` | Done when: AREAS is complete and each distribution is counted in the served family area.
- [x] 4 (R24): Add failing tests for small, large, and mixed package stock usage | Files: `tests/04-monthly-reports.test.ts` | Done when: all five stock usage totals match distribution package quantities exactly.
- [x] 5 (R24): Add failing tests for zero stock usage in no-distribution months | Files: `tests/04-monthly-reports.test.ts` | Done when: flour/rice/sugar/oil/daal usage each equal 0.
- [x] 6 (R25): Add failing tests for eligible not-served CNICs in registration order | Files: `tests/04-monthly-reports.test.ts` | Done when: eligible families missing a served record are returned in registration order.
- [x] 7 (R25): Add failing tests excluding review and not-eligible families | Files: `tests/04-monthly-reports.test.ts` | Done when: only eligible Family status values appear in notServed.
- [x] 8 (R9): Add failing tests that report CNIC values are masked | Files: `tests/04-monthly-reports.test.ts` | Done when: every notServed output value uses maskCnic.
- [x] 9 (R26): Add failing tests for CSV generation from an available report | Files: `tests/04-monthly-reports.test.ts` | Done when: CSV includes selected-month report values and contains no full CNIC.
- [x] 10 (R26): Add failing tests for CSV generation from an empty report | Files: `tests/04-monthly-reports.test.ts` | Done when: CSV includes zero report values and no full CNIC.
- [x] 11 (R10): Add failing tests that report generation does not mutate saved data | Files: `tests/04-monthly-reports.test.ts` | Done when: getMonthlyReport and CSV preparation leave getData unchanged.
- [x] 12 (R22–R25): Implement report month validation and saved-data report calculation | Files: `lib/ration-desk.ts` | Done when: the MonthlyReport shape and R22–R25 tests pass.
- [x] 13 (R23): Implement complete area initialization and unique family area counting | Files: `lib/ration-desk.ts` | Done when: all five AREAS remain present, including zeros.
- [x] 14 (R24): Implement selected-month stock usage summing from distribution packages | Files: `lib/ration-desk.ts` | Done when: no current-stock-balance calculation is used and all package quantities sum correctly.
- [x] 15 (R25, R9): Implement eligible not-served calculation and masked CNIC output | Files: `lib/ration-desk.ts` | Done when: registration order is preserved and report CNIC values are masked.
- [x] 16 (R26): Implement CSV serialization for the existing report values | Files: `app/page.tsx` | Done when: CSV download represents the selected-month report and omits full CNIC values.
- [x] 17 (R22–R26): Implement the Monthly Report page section and loading/empty/error states | Files: `app/page.tsx`, `app/globals.css` | Done when: month selection, report values, CSV action, and clear states are accessible and responsive.
- [x] 18 (R1–R26): Run complete existing and Monthly Report regression tests | Files: `tests/*.test.ts` | Done when: Families, Stock, Distribution, and Report tests all pass.
- [ ] 19 (R22–R26): Run manual Monthly Report acceptance checks | Files: no source required | Done when: report values, empty state, CSV masking, refresh persistence, keyboard use, and responsive layout are verified.
- [x] Last: run `npm test` and `npm run build`, update the Monthly Report spec status to Done | Done when: all tests pass, build passes, and no feature outside R22–R26 is added
