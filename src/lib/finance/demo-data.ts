import type { FinanceState } from "./types";

/**
 * Demo dataset tuned so the dashboard shows the hackathon numbers:
 * income 50,000 / expenses 21,500 / balance 28,500.
 */
const month = new Date().toISOString().slice(0, 7);
const d = (day: number) => `${month}-${String(day).padStart(2, "0")}`;

export const DEMO_STATE: FinanceState = {
  profile: {
    name: "Aarav Sharma",
    currency: "INR",
    monthlyIncome: 50000,
    savingsRateTarget: 40,
  },
  expenses: [
    { id: "e1", title: "Groceries – BigBasket", amount: 3200, category: "Food", date: d(3) },
    { id: "e2", title: "Campus canteen", amount: 1800, category: "Food", date: d(12) },
    { id: "e3", title: "Metro pass", amount: 1200, category: "Transport", date: d(2) },
    { id: "e4", title: "Cab rides", amount: 1100, category: "Transport", date: d(15) },
    { id: "e5", title: "Sneakers", amount: 4200, category: "Shopping", date: d(8) },
    { id: "e6", title: "Headphones", amount: 2300, category: "Shopping", date: d(18) },
    { id: "e7", title: "Online course", amount: 2500, category: "Education", date: d(5) },
    { id: "e8", title: "Pharmacy", amount: 900, category: "Healthcare", date: d(10) },
    { id: "e9", title: "Movie + dinner", amount: 1400, category: "Entertainment", date: d(20) },
    { id: "e10", title: "Electricity bill", amount: 1600, category: "Bills", date: d(6) },
    { id: "e11", title: "Mobile + internet", amount: 800, category: "Bills", date: d(6) },
    { id: "e12", title: "Gift for friend", amount: 500, category: "Other", date: d(22) },
  ],
  budgets: [
    { category: "Food", limit: 6000 },
    { category: "Transport", limit: 2500 },
    { category: "Shopping", limit: 5000 },
    { category: "Education", limit: 3000 },
    { category: "Healthcare", limit: 1500 },
    { category: "Entertainment", limit: 1500 },
    { category: "Bills", limit: 3000 },
    { category: "Other", limit: 1000 },
  ],
  goals: [
    { id: "g1", name: "Laptop", target: 60000, saved: 35000, deadlineMonths: 5 },
    { id: "g2", name: "Emergency Fund", target: 100000, saved: 45000, deadlineMonths: 10 },
  ],
};

/** Last 6 months of income vs expenses for the dashboard trend chart. */
export const MONTHLY_TREND = [
  { month: "Mar", income: 50000, expenses: 24800 },
  { month: "Apr", income: 50000, expenses: 22100 },
  { month: "May", income: 50000, expenses: 26400 },
  { month: "Jun", income: 50000, expenses: 19700 },
  { month: "Jul", income: 50000, expenses: 15600 },
  { month: "Aug", income: 50000, expenses: 21500 },
];
