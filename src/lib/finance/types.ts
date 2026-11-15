/* =====================================================
   SMARTSPEND FINANCE TYPES
===================================================== */

/* =====================================================
   EXPENSE CATEGORIES
===================================================== */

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

/* =====================================================
   EXPENSE
===================================================== */

export type Expense = {
  id: string;

  title: string;

  amount: number;

  category: Category;

  /*
   * ISO date:
   * YYYY-MM-DD
   */
  date: string;

  note?: string;
};

/* =====================================================
   GOAL
===================================================== */

export type Goal = {
  id: string;

  name: string;

  /*
   * Target amount of the goal.
   */
  target: number;

  /*
   * Amount already saved.
   */
  saved: number;

  /*
   * Number of months available
   * to achieve the goal.
   */
  deadlineMonths: number;
};

/* =====================================================
   BUDGET
===================================================== */

export type Budget = {
  category: Category;

  /*
   * Maximum amount the user wants
   * to spend in this category.
   */
  limit: number;
};

/* =====================================================
   PROFILE
===================================================== */

export type Profile = {
  /*
   * User's display name.
   */
  name: string;

  /*
   * Optional profession entered
   * during onboarding.
   */
  profession?: string;

  /*
   * SmartSpend currently supports
   * Indian Rupees.
   */
  currency: "INR";

  /*
   * User's monthly income.
   *
   * IMPORTANT:
   * New users start with 0.
   * We do NOT use demo income here.
   */
  monthlyIncome: number;

  /*
   * Percentage of income the user
   * wants to save.
   *
   * Example:
   * 20 = 20%
   */
  savingsRateTarget: number;
};

/* =====================================================
   COMPLETE FINANCE STATE
===================================================== */

export type FinanceState = {
  profile: Profile;

  expenses: Expense[];

  budgets: Budget[];

  goals: Goal[];
};