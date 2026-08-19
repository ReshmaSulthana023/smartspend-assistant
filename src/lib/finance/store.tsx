import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";

import { DEMO_STATE } from "./demo-data";
import type {
  Budget,
  Category,
  Expense,
  FinanceState,
  Goal,
  Profile,
} from "./types";

import { supabase } from "@/lib/supabase";

const STORAGE_KEY = "smartspend.state.v1";

type FinanceContextValue = {
  state: FinanceState;
  hydrated: boolean;

  addExpense: (expense: Omit<Expense, "id">) => Promise<void>;
  updateExpense: (
    id: string,
    patch: Partial<Omit<Expense, "id">>,
  ) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;

  setBudget: (category: Category, limit: number) => void;

  addGoal: (goal: Omit<Goal, "id">) => void;
  updateGoal: (
    id: string,
    patch: Partial<Omit<Goal, "id">>,
  ) => void;
  deleteGoal: (id: string) => void;

  updateProfile: (patch: Partial<Profile>) => Promise<void>;

  resetDemo: () => void;
};

const FinanceContext =
  createContext<FinanceContextValue | null>(null);

/* =====================================================
   DATABASE → APPLICATION
   ===================================================== */

function mapDatabaseExpense(row: any): Expense {
  return {
    id: row.id,
    title: row.title,
    amount: Number(row.amount),
    category: row.category as Category,
    date: row.date,
    note: row.note ?? undefined,
  };
}

/* =====================================================
   LOAD USER DATA FROM SUPABASE
   ===================================================== */

async function loadUserData(
  userId: string,
): Promise<FinanceState> {
  try {
    const [
      expensesResult,
      profileResult,
    ] = await Promise.all([
      supabase
        .from("expenses")
        .select("*")
        .eq("user_id", userId)
        .order("date", {
          ascending: false,
        }),

      supabase
        .from("profiles")
        .select(
          "id, name, monthly_income, savings_rate_target, currency",
        )
        .eq("id", userId)
        .maybeSingle(),
    ]);

    if (expensesResult.error) {
      console.error(
        "Error loading expenses:",
        expensesResult.error,
      );
    }

    if (profileResult.error) {
      console.error(
        "Error loading profile:",
        profileResult.error,
      );
    }

    const expenses: Expense[] =
      expensesResult.data?.map(
        mapDatabaseExpense,
      ) ?? [];

    const databaseProfile =
      profileResult.data;

    const profile: Profile = {
      name:
        databaseProfile?.name ??
        "SmartSpend User",

      currency: "INR",

      monthlyIncome:
        Number(
          databaseProfile?.monthly_income,
        ) ||
        DEMO_STATE.profile.monthlyIncome,

      savingsRateTarget:
        Number(
          databaseProfile?.savings_rate_target,
        ) ||
        DEMO_STATE.profile
          .savingsRateTarget,
    };

    return {
      ...DEMO_STATE,

      profile,

      expenses,
    };
  } catch (error) {
    console.error(
      "Failed to load user data:",
      error,
    );

    return DEMO_STATE;
  }
}

/* =====================================================
   PROVIDER
   ===================================================== */

export function FinanceProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [state, setState] =
    useState<FinanceState>(DEMO_STATE);

  const [hydrated, setHydrated] =
    useState(false);

  const [userId, setUserId] =
    useState<string | null>(null);

  /* ===================================================
     AUTH SESSION
     =================================================== */

  useEffect(() => {
    let mounted = true;

    const loadSession =
      async () => {
        const {
          data,
          error,
        } =
          await supabase.auth.getSession();

        if (error) {
          console.error(
            "Session error:",
            error,
          );
        }

        if (
          mounted
        ) {
          setUserId(
            data.session?.user?.id ??
              null,
          );
        }
      };

    loadSession();

    const {
      data: authListener,
    } =
      supabase.auth.onAuthStateChange(
        (_event, session) => {
          setUserId(
            session?.user?.id ??
              null,
          );
        },
      );

    return () => {
      mounted = false;

      authListener.subscription.unsubscribe();
    };
  }, []);

  /* ===================================================
     LOAD DATA WHEN USER LOGS IN
     =================================================== */

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (!userId) {
        setState(DEMO_STATE);
        setHydrated(true);
        return;
      }

      setHydrated(false);

      const userState =
        await loadUserData(
          userId,
        );

      if (!cancelled) {
        setState(userState);
        setHydrated(true);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  /* ===================================================
     LOCAL STORAGE
     =================================================== */

  useEffect(() => {
    if (!hydrated || userId) {
      return;
    }

    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(state),
      );
    } catch {
      // Ignore localStorage errors.
    }
  }, [
    state,
    hydrated,
    userId,
  ]);

  /* ===================================================
     ADD EXPENSE
     =================================================== */

  const addExpense = async (
    expense: Omit<Expense, "id">,
  ) => {
    if (!userId) {
      console.error(
        "Cannot add expense: user is not logged in.",
      );
      return;
    }

    const {
      data,
      error,
    } =
      await supabase
        .from("expenses")
        .insert({
          user_id: userId,
          title: expense.title,
          amount: expense.amount,
          category: expense.category,
          date: expense.date,
          note: expense.note ?? null,
        })
        .select()
        .single();

    if (error) {
      console.error(
        "Error adding expense:",
        error,
      );
      throw error;
    }

    if (data) {
      const newExpense =
        mapDatabaseExpense(data);

      setState((current) => ({
        ...current,

        expenses: [
          newExpense,
          ...current.expenses,
        ],
      }));
    }
  };

  /* ===================================================
     UPDATE EXPENSE
     =================================================== */

  const updateExpense = async (
    id: string,
    patch: Partial<
      Omit<Expense, "id">
    >,
  ) => {
    if (!userId) {
      console.error(
        "Cannot update expense: user is not logged in.",
      );
      return;
    }

    const {
      data,
      error,
    } =
      await supabase
        .from("expenses")
        .update({
          ...(patch.title !== undefined && {
            title: patch.title,
          }),

          ...(patch.amount !== undefined && {
            amount: patch.amount,
          }),

          ...(patch.category !== undefined && {
            category: patch.category,
          }),

          ...(patch.date !== undefined && {
            date: patch.date,
          }),

          ...(patch.note !== undefined && {
            note: patch.note,
          }),
        })
        .eq("id", id)
        .eq("user_id", userId)
        .select()
        .single();

    if (error) {
      console.error(
        "Error updating expense:",
        error,
      );
      throw error;
    }

    if (data) {
      const updatedExpense =
        mapDatabaseExpense(data);

      setState((current) => ({
        ...current,

        expenses:
          current.expenses.map(
            (expense) =>
              expense.id === id
                ? updatedExpense
                : expense,
          ),
      }));
    }
  };

  /* ===================================================
     DELETE EXPENSE
     =================================================== */

  const deleteExpense = async (
    id: string,
  ) => {
    if (!userId) {
      console.error(
        "Cannot delete expense: user is not logged in.",
      );
      return;
    }

    const {
      error,
    } =
      await supabase
        .from("expenses")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);

    if (error) {
      console.error(
        "Error deleting expense:",
        error,
      );
      throw error;
    }

    setState((current) => ({
      ...current,

      expenses:
        current.expenses.filter(
          (expense) =>
            expense.id !== id,
        ),
    }));
  };

  /* ===================================================
     BUDGET
     =================================================== */

  const setBudget = (
    category: Category,
    limit: number,
  ) => {
    setState((current) => {
      const exists =
        current.budgets.some(
          (budget) =>
            budget.category ===
            category,
        );

      const budgets: Budget[] =
        exists
          ? current.budgets.map(
              (budget) =>
                budget.category ===
                category
                  ? {
                      ...budget,
                      limit,
                    }
                  : budget,
            )
          : [
              ...current.budgets,
              {
                category,
                limit,
              },
            ];

      return {
        ...current,
        budgets,
      };
    });
  };

  /* ===================================================
     GOALS
     =================================================== */

  const addGoal = (
    goal: Omit<Goal, "id">,
  ) => {
    const id =
      crypto.randomUUID();

    setState((current) => ({
      ...current,

      goals: [
        ...current.goals,
        {
          ...goal,
          id,
        },
      ],
    }));
  };

  const updateGoal = (
    id: string,
    patch: Partial<
      Omit<Goal, "id">
    >,
  ) => {
    setState((current) => ({
      ...current,

      goals:
        current.goals.map(
          (goal) =>
            goal.id === id
              ? {
                  ...goal,
                  ...patch,
                }
              : goal,
        ),
    }));
  };

  const deleteGoal = (
    id: string,
  ) => {
    setState((current) => ({
      ...current,

      goals:
        current.goals.filter(
          (goal) =>
            goal.id !== id,
        ),
    }));
  };

  /* ===================================================
     PROFILE
     =================================================== */

  const updateProfile = async (
    patch: Partial<Profile>,
  ) => {
    if (!userId) {
      console.error(
        "Cannot update profile: user is not logged in.",
      );
      return;
    }

    const currentProfile =
      state.profile;

    const updatedProfile: Profile = {
      ...currentProfile,
      ...patch,
    };

    const {
      error,
    } =
      await supabase
        .from("profiles")
        .upsert(
          {
            id: userId,

            name:
              updatedProfile.name,

            monthly_income:
              updatedProfile.monthlyIncome,

            savings_rate_target:
              updatedProfile.savingsRateTarget,

            currency: "INR",
          },
          {
            onConflict: "id",
          },
        );

    if (error) {
      console.error(
        "Error updating profile:",
        error,
      );
      throw error;
    }

    setState((current) => ({
      ...current,

      profile:
        updatedProfile,
    }));
  };

  /* ===================================================
     RESET DEMO
     =================================================== */

  const resetDemo = () => {
    setState(DEMO_STATE);
  };

  /* ===================================================
     CONTEXT VALUE
     =================================================== */

  const value =
    useMemo<FinanceContextValue>(
      () => ({
        state,
        hydrated,

        addExpense,
        updateExpense,
        deleteExpense,

        setBudget,

        addGoal,
        updateGoal,
        deleteGoal,

        updateProfile,

        resetDemo,
      }),
      [
        state,
        hydrated,
      ],
    );

  return (
    <FinanceContext.Provider
      value={value}
    >
      {children}
    </FinanceContext.Provider>
  );
}

/* =====================================================
   HOOK
   ===================================================== */

export function useFinance() {
  const context =
    useContext(
      FinanceContext,
    );

  if (!context) {
    throw new Error(
      "useFinance must be used inside <FinanceProvider>",
    );
  }

  return context;
}

/* =====================================================
   RESET DEMO HOOK
   ===================================================== */

export function useResetDemo() {
  const {
    resetDemo,
  } = useFinance();

  return useCallback(
    () => resetDemo(),
    [resetDemo],
  );
}