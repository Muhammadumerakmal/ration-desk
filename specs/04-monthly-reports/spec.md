# Spec: Monthly Reports

- Feature: 04 Monthly Reports
- Status: Done

> A spec says WHAT and WHY. It does not describe implementation code or
> technology choices.

## 1. Goal

Monthly Reports summarizes the ration work completed during a selected calendar
month. It helps a supervisor or volunteer see how many families
received ration, how many received ration in each area, how much of each stock
item was used, and which eligible families did not receive ration.

The report is a read-only monthly summary based on existing saved Families,
Stock, and successful Distribution records.

## 2. User stories

- As a volunteer or supervisor, I want to select a month, so that I can review
  ration activity for that reporting period.
- As a supervisor, I want to know how many families received ration in the
  month, so that I can measure monthly coverage.
- As a supervisor, I want family totals for every area, including areas with
  zero distributions, so that area coverage is complete.
- As a supervisor, I want the total quantity of each ration item used in the
  month, so that I can compare distribution usage.
- As a supervisor, I want eligible families that did not receive ration in the
  month, so that I can identify missed eligible families.
- As a volunteer or supervisor, I want to download the report as a CSV file,
  so that it can be kept or opened outside the app.

## 3. Rules

- R22: Count how many families received ration in the selected month.
- R23: Count families that received ration in each area.
- R23: Display every area: Naya Nazimabad, Orangi, Korangi, Lyari, and Malir,
  even if an area has zero families.
- R24: Report how much of each item was used in the selected month:
  flour, rice, sugar, oil, and daal.
- R25: List eligible families that did not receive ration in the selected month.
- R25: Eligible families are those with status `eligible`; review and
  not-eligible families are not included in the not-served list.
- R25: Preserve the Families registration order for eligible families that did
  not receive ration.
- R26: Download the report as a CSV file.
- R9: CNIC values in the report must be masked.
- R10: An invalid or unavailable reporting request must produce a clear error
  and no saved-data change.

Applicable data rules:

- R18: A family can appear once as served in a month because Distribution
  prevents two distributions for the same family and month.
- R20: Stock used is the package quantity deducted by successful distributions.
- R21: Successful distribution records provide the distribution data used for
  the report.

## 4. Acceptance criteria

- R22-a: Given 3 successful distributions for one selected month, when the
  report is generated, then families served equals 3.
- R22-b: Given no distributions for the selected month, when the report is
  generated, then families served equals 0.
- R23-a: Given distributions in Lyari and Korangi, when the report is generated,
  then Lyari and Korangi contain their family counts and Orangi, Malir, and
  Naya Nazimabad contain 0.
- R23-b: Given no distributions for the month, when the report is generated,
  then every approved area has 0.
- R24-a: Given one small package used in the month, when stock usage is
  calculated, then flour equals 10, rice 5, sugar 2, oil 2, and daal 2.
- R24-b: Given one large package used in the month, when stock usage is
  calculated, then flour equals 20, rice 10, sugar 4, oil 4, and daal 4.
- R24-c: Given one small and one large package used in the month, when stock
  usage is calculated, then flour equals 30, rice 15, sugar 6, oil 6, and daal 6.
- R24-d: Given no distributions in the month, when stock usage is calculated,
  then each stock item equals 0.
- R25-a: Given eligible Family A and eligible Family B, where only Family A
  received ration in the month, when the report is generated, then notServed
  contains only masked Family B.
- R25-b: Given no eligible-family distributions in the month, when the report
  is generated, then every eligible family is in notServed in registration order.
- R25-c: Given a review or not-eligible family, when the report is generated,
  then that family is not included in notServed.
- R26-a: Given a report is available, when CSV download is requested, then a
  CSV file is generated for the selected month.
- R26-b: Given no distributions in the month, when CSV is downloaded, then the
  CSV still represents the report and the zero totals.
- R9-a: Given a report contains eligible-family CNIC values, when the report is
  displayed or downloaded, then the CNIC values are masked.
- R10-a: Given an invalid month value, when report generation is requested,
  then a clear error is shown and saved data does not change.
- R10-b: Given valid saved data and a valid month, when report generation is
  requested, then no saved data is changed.

## 5. Report purpose and workflow

The supervisor or volunteer:

1. Selects a month.
2. Requests the monthly report.
3. Views the four report sections:
   - Families served in the month.
   - Families served by approved area.
   - Stock used for each ration item.
   - Eligible families that did not receive ration.
4. Optionally downloads the report as CSV.

The monthly report is read-only. It does not add, edit, delete, distribute,
or change Families or Stock.

## 6. Data sources and calculations

The report uses existing saved data:

- Families from the saved family records, including member count, area, CNIC,
  and eligibility status.
- Successful Distribution records from the selected month, including family
  CNIC and package quantities.
- Area names from the approved area list.
- The five stock item names and units.

Calculation rules:

| Report field | Calculation |
|---|---|
| `familiesServed` | Count unique families with successful distributions in the selected month |
| `byArea` | Count unique served families by the served family's saved area; include all five areas |
| `stockUsed` | Sum each distribution package quantity for the selected month |
| `notServed` | Eligible family CNICs not present in successful distributions for the selected month, in registration order |

The report must use package quantities already recorded in successful
distributions. It must not calculate stock used from the family's member count
at report time or infer it from the current stock balance.

## 7. Month and reporting-period behavior

The existing distribution contract uses a date like `2026-12-14`, and the
existing report contract uses a month like `2026-12`.

- The reporting month must use the existing `YYYY-MM` month format, for example
  `2026-12`.
- A distribution belongs to the month represented by the first seven characters
  of its saved date.
- A report does not include distributions from another month.
- The report does not include a range of months.

The brief does not define timezone behavior for date-to-month conversion.
This spec does not add timezone behavior beyond using the saved date's
`YYYY-MM` value.

## 8. Report output

The report contract is:

```ts
{
  familiesServed: number;
  byArea: Record<Area, number>;
  stockUsed: Record<Item, number>;
  notServed: string[];
}
```

The user-facing report must make these values visible:

- Families served.
- The five approved area counts.
- Flour, rice, sugar, oil, and daal usage.
- Eligible families not served, using masked CNICs.

CSV export must contain the selected-month report data. Exact CSV columns,
headers, filename, delimiter, and character encoding are not specified by the
brief and remain unresolved.

## 9. Empty states

- A month with no distributions has `familiesServed: 0`.
- A month with no distributions has 0 usage for every stock item.
- A month with no distributions shows 0 for every approved area.
- If there are no eligible families, `notServed` is empty.
- If every eligible family received ration in the month, `notServed` is empty.
- No family, stock, or distribution records in a new desk produce an empty
  report with all required zero values and no not-served CNICs.

## 10. Validation and error handling

- A month must be supplied in `YYYY-MM` format.
- An invalid month must return or display a clear error.
- The report must not create, edit, or delete saved data.
- The report must not invent missing family, distribution, or stock records.
- CSV download must not expose full CNIC values.

## 11. Data handling and privacy

- Use only made-up names, CNICs, and phone numbers.
- Never show a full CNIC on the report screen or CSV output.
- Mask every report CNIC as `42101-*******-1`.
- The report must use browser localStorage saved data with the existing desk
  data model.
- The report must not write report data into a form that changes Families,
  Stock, or Distribution data.
- No Supabase or external database integration is included.
- No real personal details, credentials, or secrets are stored or exported.

## 12. Interaction with existing features

- Families provides eligible status, area, CNIC, registration order, and family
  identity.
- Distribution provides successful monthly distribution dates and package
  quantities.
- Stock provides item names and units but the report stock usage comes from
  Distribution package quantities, not current stock balance.
- Monthly Reports is read-only and does not change Families, Stock, or
  Distribution records.

## 13. Edge cases

- A family that appears in one distribution record for the month is counted once.
- Valid saved data follows R18, so the same family has only one distribution in
  the selected month.
- Two families in the same area are counted separately.
- Areas with no distributions remain visible with 0.
- Eligible families are compared by CNIC against served distributions in the
  selected month.
- CNIC matching must use the saved CNIC value; display remains masked.
- No distributions in a month does not imply no eligible families; eligible
  families remain in `notServed`.

## 14. Not included

- Editing or deleting Families, Stock, or Distribution records.
- Printing.
- SMS or WhatsApp.
- Custom date ranges or multiple-month summaries.
- Current stock balance as the definition of monthly stock usage.
- Supabase or external database support.
- Optional login.
- Exact CSV format that was not specified by the client.

## 15. Questions and client answers

| Question | Client's answer |
|---|---|
| What CSV column names and headers should be used? | Not specified. Exact columns must be clarified before implementation. |
| What CSV delimiter and character encoding should be used? | Not specified. |
| What CSV filename format should be used? | Not specified. |
| Should CSV include sections for all five areas and all five stock items even in an empty report? | R23 and R24 require all areas/items in the report data; exact CSV layout is not specified. |
| Should the UI offer a month picker limited to existing distribution months or allow arbitrary months? | R22 and R26 require a selected month; no available-month restriction is specified. |
| What timezone defines the selected calendar month? | Not specified. The brief gives no timezone rule. |

## 16. Change log

- v1 (2026-12-12): first version based on R22–R26 and existing R1–R21 data rules
