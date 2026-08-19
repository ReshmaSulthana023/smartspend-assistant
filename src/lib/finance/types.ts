export const CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Education",
  "Healthcare",
  "Entertainment",
  "Bills",
  "Other",
] as const;

export type Category =
  (typeof CATEGORIES)[number];

/* =========================================================
   EXPENSE
   ========================================================= */

export type Expense = {
  id: string;
  title: string;
  amount: number;
  category: Category;
  date: string;
  note?: string;
};

/* =========================================================
   GOAL
   ========================================================= */

export type Goal = {
  id: string;
  name: string;
  target: number;
  saved: number;
  deadlineMonths: number;
};

/* =========================================================
   BUDGET
   ========================================================= */

export type Budget = {
  category: Category;
  limit: number;
};

/* =========================================================
   PROFILE
   ========================================================= */

export type Profile = {
  name: string;
  currency: "INR";
  monthlyIncome: number;
  savingsRateTarget: number;
};

/* =========================================================
   FINANCE STATE
   ========================================================= */

export type FinanceState = {
  profile: Profile;
  expenses: Expense[];
  budgets: Budget[];
  goals: Goal[];
};