# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

HealthSchedule is a client-only, offline-first React SPA for monthly healthcare shift schedules, in `pt-BR` (default) and `en-US`. See [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) for the domain, data models, and rule types. Read it before changing store or sync behavior.

## Commands

```bash
pnpm dev                                       # Vite dev server on :5173
pnpm validate                                  # typecheck + lint + tests (stops at the first failure)
pnpm typecheck                                 # tsc --noEmit
pnpm lint                                      # pnpm lint:fix to autofix
pnpm test:run                                  # all tests once (pnpm test:watch for watch mode)
pnpm test:coverage                             # all tests with the coverage floors CI enforces
pnpm vitest run src/utils/date-utils.test.ts   # one test file
pnpm vitest run <file> -t 'test name'          # tests matching a name
pnpm test:e2e                                  # Playwright (pnpm test:e2e:ui for the UI runner)
pnpm exec playwright test e2e/print.spec.ts    # one E2E spec
pnpm test:firebase                             # checks the real Firebase project: no login, no writes
pnpm build                                     # tsc -b && vite build
pnpm storybook                                 # Storybook on :6006
```

The app runs in guest mode without Firebase credentials: `isFirebaseConfigured` is false, `auth` and `db` are null, and the login page offers only the guest entry. Use `requireAuth` / `requireDb` only in code that needs an account. `pre-commit` runs lint-staged; `pre-push` and CI run typecheck, lint, and tests, CI also runs the E2E suite, and a push to `main` deploys to GitHub Pages.

## Architecture

**Data flow.** Components call actions on `useScheduleStore` ([src/store/use-schedule-store.ts](src/store/use-schedule-store.ts)). An action writes to `localStorage` through `StorageService`, updates Zustand state, and pushes to Firestore through `CloudSyncService` only if `isSyncEnabled()`. Local storage is the source of truth. The `useCloudSync` hook is an empty placeholder, so sync calls live in the store actions.

**Adding a persisted field.** There is no central schema. `DailyExpense` (commit `cb59d1a`) is the reference example. A new field must be wired through all of these:

- `src/types/index.ts` (`AppDataSnapshot`, `GuestDataset`) and `MonthScheduleDocument` in `src/types/scheduleConfig.ts`
- `StorageService`: key, getter and saver, `clearAllLocalData`, and the dataset snapshot (`getCurrentDataset` / `restoreDataset`)
- The store: initial state, `saveSchedule`, `buildMonthCloudPayload`, `pullCloudData`, `reloadFromStorage`, `clearAllLocalData`
- `backup-service.ts`: export, normalization, overwrite restore, and merge restore
- `cloud-sync-service.ts`: `getMonthsInScheduleData`, `sliceMonthScheduleData`, `replaceMonthScheduleData`, `mergeMonthDocs`, `toMonthScheduleDoc`

**Draft editing.** Only `assignments` and `dayShiftAssignments` have drafts. In edit mode they hold unsaved changes, and `savedAssignments` / `savedDayShiftAssignments` hold the committed copies. Cloud payloads must send the `saved*` copies while editing (see `buildMonthCloudPayload`). Everything else, including events and expenses, persists as soon as its action runs.

**Assignments live in two maps.** `assignments` is date to person IDs, and `dayShiftAssignments` is date to shift ID to person ID. Everyone in a day's shift map is also in `assignments`, which can additionally hold people with no shift (`addPersonToDay` on a day with no active shifts). Removing a person from one shift keeps them in `assignments` while they hold another shift that day. Use the existing store actions, which maintain this.

**Daily shifts.** `getDayActiveShifts` returns `[]` when a month has no `monthDailyShifts` configuration; it does not fall back to global shifts.

**Isolated datasets.** Each user and guest profile has a snapshot in `localStorage`. `auth-context.tsx` swaps them with `StorageService.restoreDataset` followed by `reloadFromStorage()`, so data missing from the snapshot is lost on account switch.

**Cloud documents.** `schedules/{YYYY-MM}` (schema v2) holds only that month. Older v1 docs hold a full dataset copy, so `mergeMonthDocs` uses the newest one as a base and applies v2 slices on top. Global data lives in `schedules/_master_{people,addresses,shifts,rules,expense_items,medication_versions}`. A pull fetches every doc and replaces the local schedule, including any draft. `firestore.rules` lets any authenticated user read and write `schedules`; the admin restriction is enforced only in the client.

**History rule.** A registry change (people, shifts, rules, expense items, addresses) must never change what a past month shows; a past month is any month before `getCurrentMonth()`. Directly editing a past month stays allowed. Before any change to people, shifts, or rules, the store's `freezePastMonths` saves them per past month in `monthSnapshots`. Screens showing a month must read `getRegistryForMonth(month)`, not `persons`, `shiftDefinitions`, or `shiftRules`, and any new registry-changing action must call `freezePastMonths` first. Registry screens and pick lists use the live data.

**Rendering.**

- `DayEventsModal`, `FullScreenCalendarModal`, and `UnsavedChangesModal` are mounted once in `RootLayout` and driven by store state.
- `FullScreenCalendarModal` renders its own cells and does not use `DayCell`. Calendar cell changes must be made in both places.
- `HoverSidebar` renders the desktop rail and `MobileBottomNav` (including `/compras` for `PurchasesView`).
- Routes are in [src/router/index.tsx](src/router/index.tsx) with `HashRouter`, which GitHub Pages requires. `route-config.ts` is metadata only.

**Testing.** Vitest uses jsdom and globals. `src/test/setup.ts` forces `pt-BR` and clears `localStorage` after each test. Use `TestAppRouter` for routed tests; it defaults to an authenticated admin. Both `.test` and `.spec` suffixes exist. `setup.ts` also fixes the date at 2026-06-15, before test files load; move it with `vi.setSystemTime`. Prefer `userEvent` over `fireEvent` in new tests.

`src/services/persisted-data.test.ts` checks every stored field through backups, merges, profile swaps, and cloud month slices. Its fixture uses `Required<>`, so a new persisted field fails typecheck until it is added there. `src/locales/locales.test.ts` checks key and placeholder parity and that keys used in the source exist.

**E2E.** Specs live in `e2e/`, and Vitest only reads `src`. They run the production build with no Firebase values, so everything goes through guest mode, on desktop and on a 390px viewport (`mobile` project in `playwright.config.ts`). The fixtures in `e2e/support/fixtures.ts` fix the date at 2026-06-15 and fail a test on any uncaught page error or request that leaves localhost. Import from there, not from `@playwright/test`. Use E2E for what jsdom can't see: real CSS, scrolling, downloads, reloads, and print. Run `pnpm exec playwright install chromium` once. CI runs them in the `e2e` job, and a failure blocks the deploy. Firebase login and sync stay out of E2E.

## Conventions

ESLint enforces these:

- No literal strings in JSX or in `title`, `aria-label`, `placeholder`, and `alt` (stories, tests, and `src/router` are exempt)
- No semicolons, no default exports (same exemptions, plus config files), `import type` for types, and alphabetized import groups

Not enforced by tooling:

- Add or change every i18n key in both `src/locales/pt-BR/` and `src/locales/en-US/`. Use `t('namespace:key')`, and set `ns` explicitly on `<Trans>`.
- File and folder names are kebab-case. `RuleEngine.ts`, `guestSeedLoader.ts`, and `scheduleConfig.ts` are legacy exceptions.
- Every UI component has a co-located `.stories.tsx`. Put components next to their consumer, and move them to `components/common` only when shared across features.
- React 19 style: no `React` import for JSX, no `forwardRef` or `React.FC`, `use(Context)` over `useContext`, and no `useMemo` / `useCallback` / `memo` without a measured bottleneck.
- Props use an `interface`, and event handlers use the `handle` prefix.
- Add `dark:*` variants to all new UI, and `print:*` overrides where the view prints.
- Form fields:
  - A required field ends its label with ` *`, and an optional field has no marker: never write "(Opcional)" or "(Optional)" in labels, placeholders, or hints.
  - Select options carry only the name, with no explanation in parentheses. Names like "Português (Brasil)" and units like "(R$)" in labels are fine.
  - A violated required field turns red. Native `required` gets this from `:user-invalid`. App validation sets `aria-invalid` on the input from the same condition as the error message, `invalid` on `DatePicker`, and `aria-invalid` on `Select`. The style lives once in `src/index.css`; don't add red border classes per field.
  - `src/components/required-fields.test.tsx` covers these rules; add new forms to it.
- Date and time fields:
  - Date fields always use `DatePicker` from `src/components/ui/date-picker.tsx`, the shadcn date picker (`Popover` + `Calendar`, built on `radix-ui` and `react-day-picker`), where the date can also be typed. It reports a date only when complete and valid, and leaving the field returns to the last valid one. Never use a native `type="date"` or write another calendar; ESLint blocks native date inputs everywhere except that file.
  - Time fields use the native `<input type="time">` with the same classes as the day events field in `day-events-modal.tsx`.
  - shadcn components are copied by hand into `src/components/ui/`, following this project's conventions. Their tokens (`--popover`, `--primary`, and so on) live in `src/index.css`, mapped to the slate and emerald palette. There is no `components.json`, so the shadcn CLI is not used.
- Modals call `useModalDialog` ([src/hooks/use-modal-dialog.ts](src/hooks/use-modal-dialog.ts)) before any early return and put its ref on the `role="dialog"` element. It handles Escape, initial focus, the Tab trap, and giving the focus back. Mark the first field with `data-autofocus`, not `autoFocus`, and add new modals to `e2e/dialogs.spec.ts`.
- Text needs 4.5:1 contrast in both themes, checked by `e2e/a11y.spec.ts`. Secondary text is `text-slate-500 dark:text-slate-400`, and white text on green or amber uses the `-700` shade. White text on a person or shift color goes through `getReadableBackground` ([src/utils/color-utils.ts](src/utils/color-utils.ts)); dots and swatches keep the exact color.
- Popovers inside scrollable or `overflow-hidden` containers use `createPortal` to `document.body` with `computePopoverPosition` ([src/utils/popover-position.ts](src/utils/popover-position.ts)). The shadcn `Popover` in `src/components/ui/popover.tsx` already portals and positions itself.
- Keep Firestore usage within the free Spark plan: no audit logs or telemetry, and rewrite only the month an action touched (`syncMonthScheduleIfEnabled`).
- `.ai-rules.md` holds the full local rules but is gitignored, so it may be missing on a fresh clone.

Breakpoints (defined in [src/index.css](src/index.css)):

- `mobile:` is `width <= 40rem` (640px)
- `max-lg:` is the stacked calendar layout
- `md:` is where the bottom nav gives way to the desktop rail
- `hd` / `max-hd:` is 1510px, used by the two-row calendar toolbar

After changes to code, docs, or config, end the response with a suggested Conventional Commit message of about 50 characters, such as `fix(pdf): force light theme export`.
