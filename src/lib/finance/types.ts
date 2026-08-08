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

export type Category = (typeof CATEGORIES)[number];

export type Expense = {
  id: string;
  title: string;
  amount: number;
  category: Category;
  date: string; // ISO yyyy-mm-dd
  note?: string;
};

export type Goal = {
  id: string;
  name: string;
  target: number;
  saved: number;
  deadlineMonths: number;
};

export type Budget = {
  category: Category;
  limit: number;
};

export type Profile = {
  name: string;
  currency: "INR";
  monthlyIncome: number;
  savingsRateTarget: number; // percent
};

export type FinanceState = {
  profile: Profile;
  expenses: Expense[];
  budgets: Budget[];
  goals: Goal[];
};
