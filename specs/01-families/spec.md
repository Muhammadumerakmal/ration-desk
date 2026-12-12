# Spec: Families Management

- Feature: 01 Families
- Status: Draft

> A spec says WHAT and WHY. It does not describe implementation code or
> technology choices.

## 1. Goal

Families Management lets a welfare desk volunteer register a family once and
records enough information to decide whether the family is eligible for ration,
needs supervisor review, or is not eligible. The purpose is to prevent duplicate
registrations and give staff a clear income-based status for each family.

## 2. User stories

- As a volunteer, I want to enter the head of family's name, CNIC, phone,
  area, member count, and monthly income, so that the family can be registered.
- As a volunteer, I want the system to classify a family from its income per
  person, so that I know whether it is eligible, needs review, or is not eligible.
- As a volunteer, I want duplicate CNICs to be refused, so that the same family
  is not registered twice.
- As a supervisor, I want review-status families identified clearly, so that I
  can check difficult cases before they receive ration.
- As a desk user, I want CNICs displayed in masked form, so that full CNIC
  numbers are not exposed on the screen.

## 3. Rules

- R1: Every family needs the name of the head of the family.
- R2: CNIC must match this format: 5 digits, dash, 7 digits, dash, 1 digit.
- R3: Phone must contain exactly 11 digits and start with `03`.
- R4: Area must be one of Naya Nazimabad, Orangi, Korangi, Lyari, or Malir.
- R5: Family members must be a whole number from 1 to 20.
- R6: Monthly income must be a whole number of rupees for the whole family.
- R7: The same CNIC cannot be registered twice.
- R8: Family status is calculated by monthly income divided by family members:
  - Income per person up to Rs 8,000: eligible.
  - Income per person more than Rs 8,000 and up to Rs 12,000: review.
  - Income per person more than Rs 12,000: not eligible.
- R9: The full CNIC must never be displayed. It must appear in masked form:
  `42101-*******-1`.
- R10: When any required information or validation rule is invalid, save nothing
  and show a clear error message.

## 4. Acceptance criteria

- R1-a: Given a missing or blank head-of-family name, when registration is
  attempted, then registration is refused and no family is saved.
- R1-b: Given a non-blank head-of-family name, when registration is otherwise
  valid, then the name is saved with the family.
- R2-a: Given `42101-1234567-1`, when the CNIC is validated, then it is accepted.
- R2-b: Given a CNIC that does not contain 5 digits, 7 digits, and 1 digit in
  the required dash-separated positions, when registration is attempted, then it
  is refused and no family is saved.
- R3-a: Given `03001234567`, when the phone is validated, then it is accepted.
- R3-b: Given a phone that is not exactly 11 digits or does not start with `03`,
  when registration is attempted, then it is refused and no family is saved.
- R4-a: Given Naya Nazimabad, Orangi, Korangi, Lyari, or Malir, when the area
  is validated, then it is accepted.
- R4-b: Given any area outside the five allowed areas, when registration is
  attempted, then it is refused and no family is saved.
- R5-a: Given a member count from 1 through 20, when the family is registered,
  then the count is accepted.
- R5-b: Given 0, more than 20, a fractional number, or a non-number member
  count, when registration is attempted, then it is refused and no family is saved.
- R6-a: Given a whole-number monthly income, when the family is registered,
  then the income is accepted.
- R6-b: Given a negative, fractional, or non-number monthly income, when
  registration is attempted, then it is refused and no family is saved.
- R7-a: Given an unregistered CNIC, when registration is attempted, then the
  family is registered.
- R7-b: Given a CNIC that is already registered, when a second registration uses
  that CNIC, then it is refused and no duplicate is saved.
- R8-a: Given monthly income of Rs 24,000 for 4 family members, when status is
  calculated, then the family is eligible.
- R8-b: Given monthly income of Rs 32,000 for 3 family members, when status is
  calculated, then the family needs review.
- R8-c: Given monthly income of Rs 39,000 for 3 family members, when status is
  calculated, then the family is not eligible.
- R8-d: Given an income per person greater than Rs 8,000 and no more than Rs
  12,000, when status is calculated, then the family needs review.
- R8-e: Given an income per person greater than Rs 12,000, when status is
  calculated, then the family is not eligible.
- R9-a: Given a valid CNIC, when the family is displayed or retrieved for use,
  then only `42101-*******-1`-style masked output is shown.
- R9-b: Given a valid CNIC, when it is stored internally for matching or
  duplicate prevention, then the full value is not displayed on the screen.
- R10-a: Given any invalid registration field or duplicate CNIC, when
  registration is attempted, then a clear validation or duplicate error is shown
  and no family is saved.
- R10-b: Given a valid registration, when registration is completed, then no
  unrelated saved data is lost and a status is available for the family.

## 5. Functional requirements

- The volunteer can submit family registration information.
- The registration information includes head-of-family name, CNIC, phone, area,
  family member count, and monthly household income.
- Registration validates all required fields before saving.
- Registration assigns eligible, review, or not-eligible status from R8.
- A family cannot be registered more than once under the same CNIC.
- The desk can retrieve the saved family and its assigned status.
- Review and not-eligible statuses do not themselves register the family for
  ration or change any stock.

## 6. Validation rules

| Field | Requirement |
|---|---|
| Head-of-family name | Required and not blank |
| CNIC | Exactly `5 digits-digits 7-digits 1` |
| Phone | Exactly 11 digits and begins with `03` |
| Area | One of the five approved area names |
| Members | Whole number from 1 to 20 |
| Monthly income | Whole number of rupees |

Status calculation uses monthly income divided by the family member count:

| Income per person | Status |
|---|---|
| Up to Rs 8,000 | Eligible |
| More than Rs 8,000 and up to Rs 12,000 | Review |
| More than Rs 12,000 | Not eligible |

## 7. Error and edge cases

- Missing required values must be refused with a clear message.
- Blank or whitespace-only head-of-family name must be refused.
- Malformed CNIC values must be refused.
- Phones shorter than 11 digits, longer than 11 digits, or not beginning with
  `03` must be refused.
- Unapproved areas must be refused.
- Zero, negative, fractional, or out-of-range family member counts must be
  refused.
- Negative, fractional, or non-numeric monthly incomes must be refused.
- Duplicate CNIC registration must be refused without replacing or changing the
  existing family.
- A failed validation must save no family and must not affect any other saved
  desk data.
- CNIC display must remain masked in registration results and family displays.

## 8. Privacy requirements

- Use only made-up names, CNICs, and phone numbers.
- Never show a full CNIC on the screen.
- Display CNICs in the form `42101-*******-1`.
- Do not commit real personal details or credentials.
- A registration, validation, or duplicate error must not expose an unrelated
  family's full information.

## 9. Not included

- Editing or deleting families.
- SMS or WhatsApp messages.
- Printing.
- Stock management.
- Distribution.
- Monthly reports.
- Optional database or login support.

## 10. Questions and client answers

| Question | Client's answer |
|---|---|
| What format, if any, is required for the head-of-family name? | No format is specified; the name must be present. |
| Whether monthly income may be 0 | No answer is specified; R6 allows a whole number of rupees. |
| Whether spaces, punctuation, or surrounding text are allowed in CNIC or phone values | No answer is specified; R2 and R3 provide the exact patterns. |
| What exact error text should appear | No answer is specified; R10 requires a clear message. |

## 11. Change log

- v1 (2026-12-12): first version based on R1–R10 in the client brief
