# Ration Desk

Ration Desk is a beginner-friendly welfare desk application for Karachi. It helps volunteers register families, manage ration stock, distribute ration packages, and produce monthly reports using made-up test data.

**Live app:** Not available yet. No Vercel deployment URL is configured in this project.

**GitHub repository:** https://github.com/Muhammadumerakmal/ration-desk

## Features

- **Families:** Register families, validate CNIC and phone details, assign eligibility or review status, prevent duplicate CNIC registration, and mask CNIC values.
- **Stock:** Maintain flour, rice, sugar, oil, and daal quantities. Add positive whole-number stock and prevent stock quantities from becoming negative.
- **Distribution Day:** Verify eligibility and monthly duplicate status, validate complete package stock, reduce stock atomically, and return a slip for successful distributions.
- **Monthly Reports:** Select a `YYYY-MM` month, view families served, area totals, item usage, and eligible families not served, and download the report as CSV.

The low-stock warning threshold was not included in the client brief and is not yet implemented with a numeric threshold. Supabase and database support are not included.

## Technology stack

- Next.js 16.5.1 with App Router
- React 19.3.1
- TypeScript 6.0.3
- Vitest 5.1.2
- CSS
- Browser localStorage

## Installation

Requirements:

- Node.js
- npm

Install dependencies:

```bash
npm install
```

## Development

Start the development server:

```bash
npm run dev
```

Open http://localhost:3000.

## Tests

Run the complete Vitest suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

## Production build

Create and verify a production build:

```bash
npm run build
```

Start the production build:

```bash
npm run start
```

## Data storage

Ration Desk uses browser localStorage as its default storage level. Saved data includes Families, Stock, and successful Distribution records.

Business rules are kept in `lib/ration-desk.ts`. localStorage access and React UI behavior are kept outside that business-rule file.

Use only made-up names, CNICs, phone numbers, and test details. Full CNIC values are not displayed on the screen; CNICs use the masked format `42101-*******-1`.

## Project structure

```text
app/
  page.tsx       # Families, Stock, Distribution, and Monthly Reports UI
  globals.css    # Application styles
  layout.tsx     # Root Next.js layout
lib/
  ration-desk.ts # Business rules and data types
specs/
  01-families/
  02-stock/
  03-distribution/
  04-monthly-reports/
tests/
  setup.test.ts
  01-families.test.ts
  02-stock.test.ts
  03-distribution.test.ts
  04-monthly-reports.test.ts
```

## Project status

Families, Stock, Distribution Day, and Monthly Reports specifications and implementation are present. Low-stock threshold behavior remains unresolved because the client brief does not provide a threshold.

## Specifications

Feature specifications and implementation tasks are stored under `specs/`:

- `specs/01-families/`
- `specs/02-stock/`
- `specs/03-distribution/`
- `specs/04-monthly-reports/`
