# SmartSpend Assistant

Build the first working version of a hackathon-ready fintech web app called **SmartSpend – AI Financial Decision Assistant**.

Goal: a polished JPMC Code for Good demo that helps users understand spending, savings goals, and the impact of a planned purchase. Do not make it a generic CRUD admin dashboard.

For this first build, prioritize a complete, polished frontend experience with realistic demo data and working client-side interactions. Use the default Lovable stack: React + TypeScript + Tailwind + shadcn/ui. Use Recharts and Lucide icons where useful.

Create these pages/routes:
- Landing page
- Demo/Login page
- Dashboard
- Expenses
- Budgets
- Goals
- AI Financial Advisor
- What-If Simulator
- Settings

Dashboard should include:
- Monthly income ₹50,000
- Expenses ₹21,500
- Balance ₹28,500
- Savings ₹28,500
- Financial Health Score 82/100
- income vs expenses chart
- spending by category chart
- savings-goal progress
- smart insights such as shopping increased 38%, goal on track, and a useful savings suggestion
- quick actions: Add Expense, Create Goal, Ask AI Advisor, Simulate Purchase

Expenses page: realistic expenses and add/edit/delete interactions with categories Food, Transport, Shopping, Education, Healthcare, Entertainment, Bills, Other. Persist demo state in localStorage for now.

Budgets page: category budgets vs actual spending with progress bars and warnings.

Goals page: Laptop target ₹60,000 with ₹35,000 saved and Emergency Fund target ₹1,00,000 with ₹45,000 saved. Calculate progress and required monthly savings.

AI Advisor page: create a polished chat-style interface. It can initially use a deterministic local financial-analysis service with demo responses based on the user's current demo data. Include sample questions such as “Can I afford a ₹20,000 phone this month?”, “How can I save ₹50,000 in 5 months?”, and “Where am I spending too much?”. Clearly structure responses into Recommendation, Reason, Impact, and Suggested Action. Do not provide investment or high-risk financial advice.

What-If Simulator: allow the user to enter a hypothetical purchase amount and immediately compare BEFORE vs AFTER for balance, savings, goal impact, and financial health score. Example with ₹20,000 should show a meaningful visual impact and recommendation. Use sliders/inputs and charts/cards.

Design: professional fintech startup aesthetic, premium but simple, responsive, excellent spacing, rounded cards, subtle shadows, tasteful green/blue financial accents, accessible contrast, smooth hover/transition effects, polished empty/loading states, and mobile responsiveness. Avoid excessive gradients, clutter, or fake dashboard widgets.

Landing page headline: “Make smarter financial decisions before you spend.” Subtitle: “SmartSpend analyzes your spending, savings, and goals to help you understand the impact of your next financial decision.” Include Get Started and Try Demo CTAs.

Create reusable components and a clean architecture. Keep the code easy for a student developer to understand. Add comments only where they genuinely help. Make all navigation and demo interactions functional. Do not leave dead buttons.

Important: this is phase 1. Do not pretend MongoDB/Node APIs exist yet. Build a strong working frontend/demo foundation first; we will add persistent backend/auth/database in the next phase.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/4617a241-c86f-40e3-af03-9a7fc3f2fb11).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
