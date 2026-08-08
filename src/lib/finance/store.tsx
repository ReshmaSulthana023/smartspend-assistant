import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { DEMO_STATE } from "./demo-data";
import type { Budget, Category, Expense, FinanceState, Goal, Profile } from "./types";

const STORAGE_KEY = "smartspend.state.v1";

type FinanceContextValue = {
  state: FinanceState;
  hydrated: boolean;
  addExpense: (expense: Omit<Expense, "id">) => void;
  updateExpense: (id: string, patch: Partial<Omit<Expense, "id">>) => void;
  deleteExpense: (id: string) => void;
  setBudget: (category: Category, limit: number) => void;
  addGoal: (goal: Omit<Goal, "id">) => void;
  updateGoal: (id: string, patch: Partial<Omit<Goal, "id">>) => void;
  deleteGoal: (id: string) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  resetDemo: () => void;
};

const FinanceContext = createContext<FinanceContextValue | null>(null);

function loadState(): FinanceState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FinanceState;
    if (!parsed?.profile || !Array.isArray(parsed.expenses)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<FinanceState>(DEMO_STATE);
  const [hydrated, setHydrated] = useState(false);

  // Read persisted demo state after hydration so SSR and client markup match.
  useEffect(() => {
    setState(loadState() ?? DEMO_STATE);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, hydrated]);

  const newId = () => Math.random().toString(36).slice(2, 10);

  const value = useMemo<FinanceContextValue>(
    () => ({
      state,
      hydrated,
      addExpense: (expense) =>
        setState((s) => ({ ...s, expenses: [{ ...expense, id: newId() }, ...s.expenses] })),
      updateExpense: (id, patch) =>
        setState((s) => ({
          ...s,
          expenses: s.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)),
        })),
      deleteExpense: (id) =>
        setState((s) => ({ ...s, expenses: s.expenses.filter((e) => e.id !== id) })),
      setBudget: (category, limit) =>
        setState((s) => {
          const exists = s.budgets.some((b) => b.category === category);
          const budgets: Budget[] = exists
            ? s.budgets.map((b) => (b.category === category ? { ...b, limit } : b))
            : [...s.budgets, { category, limit }];
          return { ...s, budgets };
        }),
      addGoal: (goal) => setState((s) => ({ ...s, goals: [...s.goals, { ...goal, id: newId() }] })),
      updateGoal: (id, patch) =>
        setState((s) => ({
          ...s,
          goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
        })),
      deleteGoal: (id) => setState((s) => ({ ...s, goals: s.goals.filter((g) => g.id !== id) })),
      updateProfile: (patch) => setState((s) => ({ ...s, profile: { ...s.profile, ...patch } })),
      resetDemo: () => setState(DEMO_STATE),
    }),
    [state, hydrated],
  );

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error("useFinance must be used inside <FinanceProvider>");
  return ctx;
}

/** Small helper for pages that only need a stable callback reference. */
export function useResetDemo() {
  const { resetDemo } = useFinance();
  return useCallback(() => resetDemo(), [resetDemo]);
}
