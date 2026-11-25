# Assetfolio Client

Next.js 16 (App Router) / React 19 dashboard for Assetfolio: portfolios, assets with live prices, and accessible D3 allocation charts – in English or Polish, light or dark theme.

## Highlights

- **Dashboard** – portfolio cards, sortable assets table with configurable columns, pie / bar allocation charts, multi-portfolio filter, currency conversion (USD / EUR / PLN), configurable panel order.
- **Data layer** – Redux Toolkit Query with optimistic updates and rollback; valuation maths extracted into pure, unit-tested modules ([`portfolioValuation.ts`](src/lib/portfolioValuation.ts), [`chartData.ts`](src/lib/chartData.ts)).
- **Accessibility (WCAG 2.2 AA)** – skip link, landmarks and heading hierarchy, per-route titles, `<html lang>` follows the UI language, contextual labels on icon buttons, keyboard-operable D3 charts (focus + Enter / Space), `alertdialog` confirmations focusing *Cancel*, `prefers-reduced-motion`, information never conveyed by colour alone.
- **Security** – user content escaped before D3 renders HTML tooltips ([`escapeHtml.ts`](src/lib/escapeHtml.ts)).
- **Auth** – AWS Amplify + Cognito (email, Google). With `AUTH_MODE=local` the login page offers *Continue as demo user* and Amplify is not loaded at all ([`authMode.ts`](src/lib/authMode.ts)).
- **i18n** – typed EN / PL dictionaries with Polish plural rules; a test guarantees both dictionaries have the same keys.

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Dev server on http://localhost:3000 |
| `pnpm build` / `pnpm start` | Production build / server |
| `pnpm lint` / `pnpm check-types` | ESLint / TypeScript |
| `pnpm test` | Jest + Testing Library + jest-axe (47 tests) |
| `pnpm test:storybook` | Every Storybook story in Chromium (Vitest + Playwright) with an axe WCAG gate |
| `pnpm test:e2e` | Production build + Cypress suite (29 tests, headless) |
| `pnpm e2e:dev` + `pnpm cy:open` | Interactive Cypress against a dev server |
| `pnpm storybook` / `pnpm build-storybook` | Storybook on http://localhost:6006 / static build |

## Testing approach

| Layer | Where | Notes |
| --- | --- | --- |
| Unit | `src/**/__tests__` | Pure logic, components, axe checks with jest-axe |
| Component | `*.stories.tsx` + [`.storybook/`](.storybook) | Theme + language toolbar; `play` functions are interaction tests; Vitest fails on any WCAG A/AA violation |
| End-to-end | [`cypress/`](cypress) | Hermetic: [`apiMock.ts`](cypress/support/apiMock.ts) is a stateful in-memory API, [`auth.ts`](cypress/support/auth.ts) seeds a Cognito session cookie; axe scans every page; runs with reduced motion for deterministic contrast checks |

The E2E build reads fake, non-secret settings from [`.env.e2e`](.env.e2e) into a separate `.next-e2e` directory, so it never uses a developer's real `.env`.

## Environment

Configured in the root `.env`; [`next.config.ts`](next.config.ts) exposes the public values:

| Variable | Exposed as |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | API base URL |
| `AUTH_MODE` | `NEXT_PUBLIC_AUTH_MODE` (`cognito` or `local`) |
| `AWS_COGNITO_REGION`, `AWS_COGNITO_USER_POOL_ID`, `AWS_COGNITO_CLIENT_ID`, `AWS_COGNITO_DOMAIN` | `NEXT_PUBLIC_AWS_COGNITO_*` |

## Structure

```
src/
├── app/                 # Routes: / (dashboard, protected), /login
├── components/
│   ├── a11y/            # SkipLink, HtmlLang
│   ├── dashboard/       # Charts, tables, dialogs, settings drawer (+ stories, tests)
│   └── AuthGuard, ConfirmDialog, PageLoader, AppThemeProvider
├── contexts/            # Auth, Settings (theme, language, currency, date format), Notifications
├── hooks/               # useDashboard, useTranslation
├── i18n/                # en.ts, pl.ts
├── lib/                 # valuation, chart data, escaping, motion, auth mode
├── store/               # RTK Query API slice
├── stories/             # Storybook intro + fixtures
└── theme/               # MUI theme factory
cypress/                 # E2E specs and support code
.storybook/              # Storybook config
```
