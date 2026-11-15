# SmartSpend

**SmartSpend** is a personal-finance web app that helps people understand their spending, plan savings goals, and make better purchase decisions before they spend. It combines a clear financial dashboard with budgets, goals, a deterministic financial advisor, and a what-if purchase simulator.

> SmartSpend provides budgeting and savings guidance only. It does not provide investment, trading, lending, or other high-risk financial advice.

## What the app does

- **Dashboard** - See monthly income, expenses, balance, savings, spending trends, category breakdowns, savings-goal progress, and a financial health score.
- **Expense tracking** - Add, edit, and delete expenses across Food, Transport, Shopping, Education, Healthcare, Entertainment, Bills, and Other.
- **Budgets** - Set a spending limit for each category and compare the limit with actual spending.
- **Savings goals** - Create and manage goals, track progress, and calculate the monthly amount needed to reach a target.
- **AI Financial Advisor** - Ask budgeting and savings questions and receive structured responses containing a recommendation, reason, impact, and suggested action.
- **What-If Simulator** - Enter a planned purchase and compare its effect on balance, savings, goal timing, and financial health before committing to it.
- **Authentication and onboarding** - Sign up, sign in with email/password or Google OAuth, complete a profile, and keep personal finance data associated with the authenticated Supabase user.
- **Responsive interface** - Use the same experience on desktop and mobile with accessible navigation, loading states, charts, cards, and form controls.

## Demo scenario

The built-in demo dataset is designed around:

- Monthly income: **₹50,000**
- Monthly expenses: **₹21,500**
- Monthly balance and savings: **₹28,500**
- Savings goals: **Laptop** and **Emergency Fund**
- Budget categories covering the supported expense categories

The demo data is defined in [`src/lib/finance/demo-data.ts`](./src/lib/finance/demo-data.ts). Authenticated users load their own data from Supabase instead of using the demo state.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Landing page and product introduction |
| `/demo` | Demo entry point |
| `/login` | Email/password and Google sign-in |
| `/signup` | Account creation |
| `/profile-setup` | Initial profile and income setup |
| `/dashboard` | Financial overview and insights |
| `/expenses` | Expense management |
| `/budgets` | Category budgets and spending progress |
| `/goals` | Savings-goal management |
| `/advisor` | Budgeting and savings advisor |
| `/simulator` | Planned-purchase what-if analysis |
| `/settings` | Profile and account settings |

## How it works

### Finance calculations

The finance layer is intentionally transparent and local:

- Expenses are summed to calculate monthly spending.
- Balance and savings are calculated as income minus expenses.
- Category totals are compared with configured budgets.
- The health score blends savings rate, budget discipline, and goal progress.
- Goal requirements divide the remaining target by the available months.
- Purchase simulations calculate the before/after effect without changing saved data.

The main calculation helpers live in [`src/lib/finance/analytics.ts`](./src/lib/finance/analytics.ts), while the purchase and advisor logic lives in [`src/lib/finance/advisor.ts`](./src/lib/finance/advisor.ts).

### Advisor behavior

The advisor is a deterministic, client-side analysis service in this phase. It does not call an external AI model. It recognizes common budgeting, savings, spending-review, and goal questions, then reads the current finance state to produce an answer. Investment and high-risk questions are explicitly rejected.

### Data and persistence

Supabase is used for authentication and authenticated finance data. The finance store reads and writes:

- `profiles`
- `expenses`
- `budgets`
- `goals`

The expected application types are documented in [`src/lib/finance/types.ts`](./src/lib/finance/types.ts), and the data loading and mutation flow is in [`src/lib/finance/store.tsx`](./src/lib/finance/store.tsx). Configure the corresponding Supabase tables, relationships, and row-level security policies before using real accounts.

## Technology stack

- React 19 and TypeScript
- Vite
- TanStack Start and TanStack Router
- Supabase Auth and database
- Tailwind CSS v4
- shadcn/ui-style Radix UI components
- Recharts for data visualizations
- React Hook Form and Zod for forms and validation
- Lucide React for icons
- Bun or npm for package management

## Getting started

### Prerequisites

- Node.js 18+ and npm, or Bun
- A Supabase project with Auth enabled
- Supabase tables and row-level security policies matching the finance store

### Install

From the `smartspend-assistant` directory:

```bash
npm install
```

Or, if you use Bun:

```bash
bun install
```

### Configure environment variables

Create a `.env.local` file in `smartspend-assistant`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

Only use a Supabase publishable/anon key in the browser. Never expose a Supabase service-role key or other secret in this file or in client-side code.

### Enable Google sign-in

In the Supabase dashboard:

1. Enable **Google** under **Authentication > Providers** and add the Google OAuth client ID and secret.
2. Add the Supabase project's OAuth callback URL shown on that provider page to the Google Cloud OAuth client's authorized redirect URIs.
3. Add the URL where this app runs under **Authentication > URL Configuration > Redirect URLs**. For local development, include both:

   ```text
   http://localhost:8080/login
   http://127.0.0.1:8080/login
   ```

Google sign-in returns to `/login`, where SmartSpend checks the user's profile and sends new users to `/profile-setup` or returning users to `/dashboard`. If the app is deployed, add the deployed `/login` URL to the same Supabase redirect URL list.

### Run locally

```bash
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

### Build and preview

```bash
npm run build
npm run preview
```

### Lint

```bash
npm run lint
```

## Project structure

```text
src/
├── components/       Shared layout, cards, score ring, and UI primitives
├── context/          Authentication context
├── hooks/            Reusable React hooks
├── lib/
│   ├── finance/      Types, store, demo data, calculations, and advisor logic
│   ├── auth-guard.ts Protected-route checks
│   └── supabase.ts  Supabase client configuration
├── routes/           File-based pages and route-level metadata
├── router.tsx        TanStack Router configuration
└── styles.css        Global styles and design tokens
```

## Development notes

- Protected pages call the auth guard before rendering.
- Authenticated finance actions are exposed through the `useFinance` hook and finance context.
- The dashboard and advisor use the same finance state as the expense, budget, and goal pages, so calculations remain consistent across the app.
- The simulator is read-only until the user intentionally records a real expense.
- Keep financial explanations understandable and avoid presenting the app as a source of regulated financial advice.

## Contributing

1. Create a feature branch.
2. Make focused changes that preserve the existing route and finance patterns.
3. Run `npm run lint` and `npm run build`.
4. Open a pull request describing the user-facing behavior and any Supabase schema changes.

## License

No license has been specified for this project yet.
