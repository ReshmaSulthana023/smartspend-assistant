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

/* =====================================================
   CONTEXT TYPE
===================================================== */

type FinanceContextValue = {
  state: FinanceState;

  hydrated: boolean;

  userId: string | null;

  onboardingCompleted: boolean;

  addExpense: (
    expense: Omit<Expense, "id">,
  ) => Promise<void>;

  updateExpense: (
    id: string,
    patch: Partial<Omit<Expense, "id">>,
  ) => Promise<void>;

  deleteExpense: (
    id: string,
  ) => Promise<void>;

  setBudget: (
    category: Category,
    limit: number,
  ) => Promise<void>;

  addGoal: (
    goal: Omit<Goal, "id">,
  ) => Promise<void>;

  updateGoal: (
    id: string,
    patch: Partial<Omit<Goal, "id">>,
  ) => Promise<void>;

  deleteGoal: (
    id: string,
  ) => Promise<void>;

  updateProfile: (
    patch: Partial<Profile>,
  ) => Promise<void>;

  resetDemo: () => void;
};

/* =====================================================
   CONTEXT
===================================================== */

const FinanceContext =
  createContext<FinanceContextValue | null>(null);

/* =====================================================
   EMPTY STATE FOR NEW USERS
===================================================== */

function createEmptyState(): FinanceState {
  return {
    profile: {
      name: "",
      currency: "INR",
      monthlyIncome: 0,
      savingsRateTarget: 0,
    },

    expenses: [],

    budgets: [],

    goals: [],
  };
}

/* =====================================================
   DATABASE → EXPENSE
===================================================== */

function mapDatabaseExpense(
  row: any,
): Expense {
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
   DATABASE → GOAL
===================================================== */

function mapDatabaseGoal(
  row: any,
): Goal {
  return {
    id: row.id,
    name: row.name,
    target: Number(row.target),
    saved: Number(row.saved),
    deadlineMonths: Number(
      row.deadline_months,
    ),
  };
}

/* =====================================================
   DATABASE → BUDGET
===================================================== */

function mapDatabaseBudget(
  row: any,
): Budget {
  return {
    category:
      row.category as Category,

    limit: Number(
      row["limit"],
    ),
  };
}

/* =====================================================
   LOAD USER DATA FROM SUPABASE
===================================================== */

async function loadUserData(
  userId: string,
): Promise<{
  state: FinanceState;
  onboardingCompleted: boolean;
}> {
  try {
    const [
      expensesResult,
      profileResult,
      goalsResult,
      budgetsResult,
    ] = await Promise.all([
      /* EXPENSES */

      supabase
        .from("expenses")
        .select("*")
        .eq("user_id", userId)
        .order("date", {
          ascending: false,
        }),

      /* PROFILE */

      supabase
        .from("profiles")
        .select(
          "id, name, monthly_income, savings_rate_target, currency, onboarding_completed",
        )
        .eq("id", userId)
        .maybeSingle(),

      /* GOALS */

      supabase
        .from("goals")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", {
          ascending: true,
        }),

      /* BUDGETS */

      supabase
        .from("budgets")
        .select("*")
        .eq("user_id", userId)
        .order("category", {
          ascending: true,
        }),
    ]);

    /* =================================================
       ERROR LOGGING
    ================================================= */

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

    if (goalsResult.error) {
      console.error(
        "Error loading goals:",
        goalsResult.error,
      );
    }

    if (budgetsResult.error) {
      console.error(
        "Error loading budgets:",
        budgetsResult.error,
      );
    }

    /* =================================================
       MAP DATABASE DATA
    ================================================= */

    const expenses: Expense[] =
      expensesResult.data?.map(
        mapDatabaseExpense,
      ) ?? [];

    const goals: Goal[] =
      goalsResult.data?.map(
        mapDatabaseGoal,
      ) ?? [];

    const budgets: Budget[] =
      budgetsResult.data?.map(
        mapDatabaseBudget,
      ) ?? [];

    const databaseProfile =
      profileResult.data;

    /* =================================================
       MONTHLY INCOME
    ================================================= */

    const monthlyIncome =
      databaseProfile?.monthly_income !==
        null &&
      databaseProfile?.monthly_income !==
        undefined
        ? Number(
            databaseProfile.monthly_income,
          )
        : 0;

    /* =================================================
       SAVINGS RATE
    ================================================= */

    const savingsRateTarget =
      databaseProfile?.savings_rate_target !==
        null &&
      databaseProfile?.savings_rate_target !==
        undefined
        ? Number(
            databaseProfile.savings_rate_target,
          )
        : 0;

    /* =================================================
       PROFILE
    ================================================= */

    const profile: Profile = {
      name:
        databaseProfile?.name ??
        "",

      currency: "INR",

      monthlyIncome:
        Number.isFinite(monthlyIncome)
          ? monthlyIncome
          : 0,

      savingsRateTarget:
        Number.isFinite(
          savingsRateTarget,
        )
          ? savingsRateTarget
          : 0,
    };

    /* =================================================
       ONBOARDING
    ================================================= */

    const onboardingCompleted =
      databaseProfile
        ?.onboarding_completed === true;

    /* =================================================
       RETURN USER DATA
    ================================================= */

    return {
      state: {
        profile,
        expenses,
        budgets,
        goals,
      },

      onboardingCompleted,
    };
  } catch (error) {
    console.error(
      "Failed to load user data:",
      error,
    );

    return {
      state: createEmptyState(),

      onboardingCompleted: false,
    };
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
    useState<FinanceState>(
      createEmptyState(),
    );

  const [hydrated, setHydrated] =
    useState(false);

  const [userId, setUserId] =
    useState<string | null>(null);

  const [
    onboardingCompleted,
    setOnboardingCompleted,
  ] = useState(false);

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

        if (!mounted) {
          return;
        }

        setUserId(
          data.session?.user?.id ??
            null,
        );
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
     LOAD DATA WHEN USER CHANGES
  =================================================== */

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      /* LOGGED OUT */

      if (!userId) {
        if (!cancelled) {
          setState(DEMO_STATE);

          setOnboardingCompleted(
            false,
          );

          setHydrated(true);
        }

        return;
      }

      /* LOGGED IN */

      setHydrated(false);

      try {
        const result =
          await loadUserData(
            userId,
          );

        if (cancelled) {
          return;
        }

        setState(
          result.state,
        );

        setOnboardingCompleted(
          result.onboardingCompleted,
        );

        setHydrated(true);
      } catch (error) {
        console.error(
          "Failed to load user data:",
          error,
        );

        if (!cancelled) {
          setState(
            createEmptyState(),
          );

          setOnboardingCompleted(
            false,
          );

          setHydrated(true);
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  /* ===================================================
     ADD EXPENSE
  =================================================== */

  const addExpense = async (
    expense: Omit<Expense, "id">,
  ) => {
    if (!userId) {
      throw new Error(
        "You must be logged in to add an expense.",
      );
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
          note:
            expense.note ??
            null,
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
        mapDatabaseExpense(
          data,
        );

      setState(
        (current) => ({
          ...current,

          expenses: [
            newExpense,
            ...current.expenses,
          ],
        }),
      );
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
      throw new Error(
        "You must be logged in to update an expense.",
      );
    }

    const {
      data,
      error,
    } =
      await supabase
        .from("expenses")
        .update({
          ...(patch.title !==
            undefined && {
            title:
              patch.title,
          }),

          ...(patch.amount !==
            undefined && {
            amount:
              patch.amount,
          }),

          ...(patch.category !==
            undefined && {
            category:
              patch.category,
          }),

          ...(patch.date !==
            undefined && {
            date:
              patch.date,
          }),

          ...(patch.note !==
            undefined && {
            note:
              patch.note,
          }),
        })
        .eq("id", id)
        .eq(
          "user_id",
          userId,
        )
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
        mapDatabaseExpense(
          data,
        );

      setState(
        (current) => ({
          ...current,

          expenses:
            current.expenses.map(
              (expense) =>
                expense.id === id
                  ? updatedExpense
                  : expense,
            ),
        }),
      );
    }
  };

  /* ===================================================
     DELETE EXPENSE
  =================================================== */

  const deleteExpense = async (
    id: string,
  ) => {
    if (!userId) {
      throw new Error(
        "You must be logged in to delete an expense.",
      );
    }

    const {
      error,
    } =
      await supabase
        .from("expenses")
        .delete()
        .eq("id", id)
        .eq(
          "user_id",
          userId,
        );

    if (error) {
      console.error(
        "Error deleting expense:",
        error,
      );

      throw error;
    }

    setState(
      (current) => ({
        ...current,

        expenses:
          current.expenses.filter(
            (expense) =>
              expense.id !== id,
          ),
      }),
    );
  };

  /* ===================================================
     SET / UPDATE BUDGET
  =================================================== */

  const setBudget = async (
    category: Category,
    limit: number,
  ) => {
    if (!userId) {
      throw new Error(
        "You must be logged in to set a budget.",
      );
    }

    const {
      data,
      error,
    } =
      await supabase
        .from("budgets")
        .upsert(
          {
            user_id: userId,
            category,
            limit,
          },
          {
            onConflict:
              "user_id,category",
          },
        )
        .select()
        .single();

    if (error) {
      console.error(
        "Error saving budget:",
        error,
      );

      throw error;
    }

    if (data) {
      const updatedBudget =
        mapDatabaseBudget(
          data,
        );

      setState(
        (current) => {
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
                      ? updatedBudget
                      : budget,
                )
              : [
                  ...current.budgets,
                  updatedBudget,
                ];

          return {
            ...current,
            budgets,
          };
        },
      );
    }
  };

  /* ===================================================
     ADD GOAL
  =================================================== */

  const addGoal = async (
    goal: Omit<Goal, "id">,
  ) => {
    if (!userId) {
      throw new Error(
        "You must be logged in to create a goal.",
      );
    }

    const {
      data,
      error,
    } =
      await supabase
        .from("goals")
        .insert({
          user_id: userId,
          name: goal.name,
          target: goal.target,
          saved: goal.saved,
          deadline_months:
            goal.deadlineMonths,
        })
        .select()
        .single();

    if (error) {
      console.error(
        "Error creating goal:",
        error,
      );

      throw error;
    }

    if (data) {
      const newGoal =
        mapDatabaseGoal(
          data,
        );

      setState(
        (current) => ({
          ...current,

          goals: [
            ...current.goals,
            newGoal,
          ],
        }),
      );
    }
  };

  /* ===================================================
     UPDATE GOAL
  =================================================== */

  const updateGoal = async (
    id: string,
    patch: Partial<
      Omit<Goal, "id">
    >,
  ) => {
    if (!userId) {
      throw new Error(
        "You must be logged in to update a goal.",
      );
    }

    const databasePatch: Record<
      string,
      unknown
    > = {};

    /*
     * IMPORTANT:
     * Use ["property"] instead of .property
     * because databasePatch uses an index signature.
     */

    if (
      patch.name !== undefined
    ) {
      databasePatch["name"] =
        patch.name;
    }

    if (
      patch.target !== undefined
    ) {
      databasePatch["target"] =
        patch.target;
    }

    if (
      patch.saved !== undefined
    ) {
      databasePatch["saved"] =
        patch.saved;
    }

    if (
      patch.deadlineMonths !==
      undefined
    ) {
      databasePatch[
        "deadline_months"
      ] = patch.deadlineMonths;
    }

    const {
      data,
      error,
    } =
      await supabase
        .from("goals")
        .update(
          databasePatch,
        )
        .eq("id", id)
        .eq(
          "user_id",
          userId,
        )
        .select()
        .single();

    if (error) {
      console.error(
        "Error updating goal:",
        error,
      );

      throw error;
    }

    if (data) {
      const updatedGoal =
        mapDatabaseGoal(
          data,
        );

      setState(
        (current) => ({
          ...current,

          goals:
            current.goals.map(
              (goal) =>
                goal.id === id
                  ? updatedGoal
                  : goal,
            ),
        }),
      );
    }
  };

  /* ===================================================
     DELETE GOAL
  =================================================== */

  const deleteGoal = async (
    id: string,
  ) => {
    if (!userId) {
      throw new Error(
        "You must be logged in to delete a goal.",
      );
    }

    const {
      error,
    } =
      await supabase
        .from("goals")
        .delete()
        .eq("id", id)
        .eq(
          "user_id",
          userId,
        );

    if (error) {
      console.error(
        "Error deleting goal:",
        error,
      );

      throw error;
    }

    setState(
      (current) => ({
        ...current,

        goals:
          current.goals.filter(
            (goal) =>
              goal.id !== id,
          ),
      }),
    );
  };

  /* ===================================================
     UPDATE PROFILE
  =================================================== */

  const updateProfile = async (
    patch: Partial<Profile>,
  ) => {
    if (!userId) {
      throw new Error(
        "You must be logged in to update your profile.",
      );
    }

    const updatedProfile: Profile =
      {
        ...state.profile,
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

            onboarding_completed:
              true,
          },
          {
            onConflict:
              "id",
          },
        );

    if (error) {
      console.error(
        "Error updating profile:",
        error,
      );

      throw error;
    }

    setState(
      (current) => ({
        ...current,

        profile:
          updatedProfile,
      }),
    );

    setOnboardingCompleted(
      true,
    );
  };

  /* ===================================================
     RESET DEMO
  =================================================== */

  const resetDemo = () => {
    setState(
      DEMO_STATE,
    );
  };

  /* ===================================================
     CONTEXT VALUE
  =================================================== */

  const value =
    useMemo<FinanceContextValue>(
      () => ({
        state,

        hydrated,

        userId,

        onboardingCompleted,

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
        userId,
        onboardingCompleted,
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
   USE FINANCE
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