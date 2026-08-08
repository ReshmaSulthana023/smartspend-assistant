import { CATEGORIES, type Category, type FinanceState } from "./types";

export type Summary = {
  income: number;
  expenses: number;
  balance: number;
  savings: number;
  savingsRate: number;
  healthScore: number;
  byCategory: { category: Category; amount: number; limit: number }[];
};

/**
 * Financial health score (0-100), a simple transparent blend of:
 * savings rate, budget discipline and goal progress.
 */
export function healthScore(input: {
  savingsRate: number;
  overBudgetCount: number;
  goalProgress: number;
}) {
  const savingsPart = Math.min(50, (input.savingsRate / 50) * 50);
  const budgetPart = Math.max(0, 30 - input.overBudgetCount * 7);
  const goalPart = Math.min(20, input.goalProgress * 20);
  return Math.max(0, Math.min(100, Math.round(savingsPart + budgetPart + goalPart)));
}

export function summarize(state: FinanceState): Summary {
  const income = state.profile.monthlyIncome;
  const expenses = state.expenses.reduce((sum, e) => sum + e.amount, 0);
  const balance = income - expenses;
  const savings = balance;
  const savingsRate = income > 0 ? (savings / income) * 100 : 0;

  const byCategory = CATEGORIES.map((category) => ({
    category,
    amount: state.expenses
      .filter((e) => e.category === category)
      .reduce((sum, e) => sum + e.amount, 0),
    limit: state.budgets.find((b) => b.category === category)?.limit ?? 0,
  }));

  const overBudgetCount = byCategory.filter((c) => c.limit > 0 && c.amount > c.limit).length;
  const goalProgress = state.goals.length
    ? state.goals.reduce((sum, g) => sum + Math.min(1, g.saved / g.target), 0) / state.goals.length
    : 0;

  return {
    income,
    expenses,
    balance,
    savings,
    savingsRate,
    healthScore: healthScore({ savingsRate, overBudgetCount, goalProgress }),
    byCategory,
  };
}

export function goalMonthlyRequirement(target: number, saved: number, months: number) {
  const remaining = Math.max(0, target - saved);
  return months > 0 ? remaining / months : remaining;
}

export function scoreLabel(score: number) {
  if (score >= 80) return { label: "Excellent", tone: "success" as const };
  if (score >= 60) return { label: "Good", tone: "info" as const };
  if (score >= 40) return { label: "Needs attention", tone: "warning" as const };
  return { label: "At risk", tone: "danger" as const };
}
