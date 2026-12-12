# Tasks: Families Management

- Plan: specs/01-families/plan.md

> Each task is small and testable. Tests come before implementation. Tick [x]
> only after the documented check passes.

- [x] 1 (R9): Add failing mask tests for valid CNIC masking and malformed input behavior | Files: `tests/01-families.test.ts` | Done when: tests describe the R9 mask contract and fail before implementation.
- [x] 2 (R1): Add failing tests for missing, blank, and valid head-of-family names | Files: `tests/01-families.test.ts` | Done when: name validation cases fail before implementation and cover R1 acceptance.
- [x] 3 (R2): Add failing tests for exact CNIC format and malformed CNIC values | Files: `tests/01-families.test.ts` | Done when: valid `42101-1234567-1` and malformed alternatives fail or pass as specified before implementation.
- [x] 4 (R3): Add failing tests for 11-digit phones beginning with `03` | Files: `tests/01-families.test.ts` | Done when: valid phone `03001234567` and shorter, longer, and wrong-prefix values are covered.
- [x] 5 (R4): Add failing tests for all approved areas and an unapproved area | Files: `tests/01-families.test.ts` | Done when: the five brief-listed areas pass and one unapproved area fails.
- [x] 6 (R5): Add failing tests for member counts 1 through 20 and invalid counts | Files: `tests/01-families.test.ts` | Done when: 1 and 20 pass, 0 and 21 fail, and fractional/non-number cases are covered.
- [x] 7 (R6): Add failing tests for monthly income as a whole number | Files: `tests/01-families.test.ts` | Done when: whole incomes pass and negative, fractional, and non-number incomes fail.
- [x] 8 (R7): Add failing tests for duplicate CNIC registration and existing-family preservation | Files: `tests/01-families.test.ts` | Done when: first CNIC registration succeeds, second is refused, and original family remains unchanged.
- [x] 9 (R8): Add failing tests for eligible, review, and not-eligible status boundaries | Files: `tests/01-families.test.ts` | Done when: Rs 8,000/person is eligible, Rs 12,000/person is review, and above Rs 12,000 is not eligible.
- [x] 10 (R10): Add failing atomic-failure tests for invalid input and saved-state preservation | Files: `tests/01-families.test.ts` | Done when: every invalid registration leaves desk data and family count unchanged.
- [x] 11 (R9, R10): Implement `maskCnic(cnic)` and its clear masked behavior | Files: `lib/ration-desk.ts` | Done when: matching tests pass and the full CNIC is never returned for display.
- [x] 12 (R1–R6): Implement Families field and format validation helpers | Files: `lib/ration-desk.ts` | Done when: R1–R6 test groups pass.
- [x] 13 (R7): Implement duplicate-CNIC registration prevention | Files: `lib/ration-desk.ts` | Done when: duplicate tests pass and no existing family is changed.
- [x] 14 (R8): Implement income-per-person status calculation | Files: `tests/01-families.test.ts`, `lib/ration-desk.ts` | Done when: all eligible, review, and not-eligible boundary tests pass.
- [x] 15 (R10): Complete atomic `registerFamily(input)` behavior and saved-data restoration | Files: `lib/ration-desk.ts` | Done when: invalid operations return clear failures without changing saved data and valid operations return status successfully.
- [x] 16 (R9): Implement the Families registration and retrieval screen using masked CNIC output | Files: `app/page.tsx`, `app/globals.css` | Done when: made-up-family registration works, status and clear errors are visible, and no full CNIC is shown.
- [ ] 17 (R1–R10): Run manual Families acceptance checks | Files: no source required | Done when: valid registration, duplicate refusal, each validation case, reload/data continuity, masking, and keyboard use are verified.
- [ ] Last: run `npm test` and `npm run build`, update the Families spec status to Done | Done when: all Families tests pass, build passes, no full CNIC or secret appears, and the spec status is updated
