# Assetfolio Client

Next.js frontend for the Assetfolio portfolio management application.

## Features

- **Auth**: AWS Amplify + Cognito (email/password, Google OAuth)
- **Dashboard**: Portfolios list, create/edit/delete portfolios and assets
- **Asset Form**: MUI Autocomplete with symbol search from pricing API
- **Allocation Chart**: D3 pie chart showing all assets by value
- **State**: Redux Toolkit + RTK Query (API calls with auth token)

## Tech Stack

- Next.js 16 (App Router), React 19
- MUI (Material UI)
- D3.js (pie chart)
- AWS Amplify
- Redux Toolkit, RTK Query

## Environment Variables

Set in root `.env`; Next.js exposes `NEXT_PUBLIC_*` via `next.config.ts`:

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | API base URL |
| `NEXT_PUBLIC_APP_URL` | App URL |
| `NEXT_PUBLIC_AWS_COGNITO_*` | Cognito config |

## Scripts

```bash
pnpm dev      # Development (http://localhost:3000)
pnpm build    # Production build
pnpm start    # Production server
pnpm lint     # ESLint
pnpm test     # Jest
```

## Project Structure

```
src/
├── app/              # App Router pages
│   ├── page.tsx      # Dashboard (protected)
│   └── login/        # Login page
├── components/       # UI components
│   ├── AuthGuard.tsx
│   └── dashboard/    # Portfolio, asset, chart components
├── constants/        # e.g. assetTypes
├── contexts/         # AuthContext
├── hooks/            # useDashboard
├── lib/              # auth-config
└── store/            # Redux store, apiSlice, StoreProvider
```

## Routes

- `/` – Dashboard with allocation chart (protected)
- `/login` – Login (redirects to `/` if authenticated)
