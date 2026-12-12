# Tasks: UI/UX Rework

- Plan: specs/05-ui-ux/plan.md

> Each task takes 30 minutes or less. Write tests before code. Tick [x] only when the check passes.

- [x] 1 (R-UX8): Rewrite `app/globals.css` with design tokens and component classes (buttons, cards, fields, tables, badges, messages, empty state, header, skip link) | Files: app/globals.css | Done when: stylesheet defines CSS custom properties and styled `.btn`, `.card`, `.table`, `.badge`, `.message`, `.empty-state`, `.site-header`
- [x] 2 (R-UX2, R-UX3, R-UX6): Add presentational components (`MessageBanner`, `FormField`, `Button`, `StatusBadge`, `EmptyState`, `SectionCard`, `SiteHeader`) | Files: components/*.tsx | Done when: each component compiles and exposes the aria attributes from the spec
- [x] 3 (R-UX4, R-UX5): Add `FamilyTable`, `StockGrid`, `ReportPanel` | Files: components/*.tsx | Done when: family table has caption, column headers, and status badges; empty state renders when there are no families
- [x] 4 (R-UX1, R-UX3, R-UX5, R-UX7, R-UX9): Rework `app/page.tsx` — per-section message states, invalid-field display, always-visible families section, use components, sticky header | Files: app/page.tsx | Done when: each banner renders inside its own section, no full CNIC on screen, page structure matches plan
- [x] 5 (R-UX7): Add skip link and `id="main"` in `app/layout.tsx` | Files: app/layout.tsx | Done when: skip link is the first tabbable element and targets `#main`
- [x] Last: run `npm test` and `npm run build`, set the spec status to Done | Done when: both are green
