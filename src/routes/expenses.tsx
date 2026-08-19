import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { SectionCard } from "@/components/cards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  CATEGORIES,
  type Category,
  type Expense,
} from "@/lib/finance/types";

import { supabase } from "@/lib/supabase";
import { requireAuth } from "@/lib/auth-guard";

export const Route = createFileRoute("/expenses")({
  beforeLoad: async () => {
    await requireAuth();
  },

  head: () => ({
    meta: [
      {
        title: "Expenses – SmartSpend",
      },
      {
        name: "description",
        content:
          "Track and manage your personal expenses with SmartSpend.",
      },
    ],
  }),

  component: ExpensesPage,
});

type ExpenseForm = {
  title: string;
  amount: string;
  category: Category;
  date: string;
  note: string;
};

const getToday = (): string => {
  return new Date().toISOString().slice(0, 10);
};

const emptyForm: ExpenseForm = {
  title: "",
  amount: "",
  category: "Food",
  date: getToday(),
  note: "",
};

function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);

  const [form, setForm] =
    useState<ExpenseForm>(emptyForm);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [showForm, setShowForm] =
    useState(false);

  // LOAD EXPENSES
  const loadExpenses = async () => {
    setLoading(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        throw new Error(
          "You are not logged in.",
        );
      }

      const {
        data,
        error,
      } = await supabase
        .from("expenses")
        .select(
          "id, title, amount, category, date, note, created_at",
        )
        .eq("user_id", user.id)
        .order("date", {
          ascending: false,
        })
        .order("created_at", {
          ascending: false,
        });

      if (error) {
        throw error;
      }

      const formattedExpenses: Expense[] =
        (data ?? []).map((expense) => ({
          id: expense.id,
          title: expense.title,
          amount: Number(expense.amount),
          category:
            expense.category as Category,
          date: expense.date,
          note: expense.note ?? undefined,
        }));

      setExpenses(formattedExpenses);
    } catch (error) {
      console.error(
        "Load expenses error:",
        error,
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load expenses.",
      );
    } finally {
      setLoading(false);
    }
  };

  // LOAD WHEN PAGE OPENS
  useEffect(() => {
    loadExpenses();
  }, []);

  // OPEN ADD FORM
  const openAddForm = () => {
    setEditingId(null);

    setForm({
      ...emptyForm,
      date: getToday(),
    });

    setShowForm(true);
  };

  // OPEN EDIT FORM
  const openEditForm = (
    expense: Expense,
  ) => {
    setEditingId(expense.id);

    setForm({
      title: expense.title,
      amount: String(expense.amount),
      category: expense.category,
      date: expense.date,
      note: expense.note ?? "",
    });

    setShowForm(true);
  };

  // SAVE EXPENSE
  const saveExpense = async () => {
    const title = form.title.trim();
    const amount = Number(form.amount);

    if (!title) {
      toast.error(
        "Please enter an expense title.",
      );
      return;
    }

    if (
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      toast.error(
        "Enter an amount greater than zero.",
      );
      return;
    }

    if (!form.date) {
      toast.error(
        "Please select a date.",
      );
      return;
    }

    setSaving(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        throw new Error(
          "You are not logged in.",
        );
      }

      if (editingId) {
        // UPDATE
        const {
          error,
        } = await supabase
          .from("expenses")
          .update({
            title,
            amount,
            category: form.category,
            date: form.date,
            note:
              form.note.trim() || null,
            updated_at:
              new Date().toISOString(),
          })
          .eq("id", editingId)
          .eq("user_id", user.id);

        if (error) {
          throw error;
        }

        toast.success(
          "Expense updated successfully.",
        );
      } else {
        // INSERT
        const {
          error,
        } = await supabase
          .from("expenses")
          .insert({
            user_id: user.id,
            title,
            amount,
            category: form.category,
            date: form.date,
            note:
              form.note.trim() || null,
          });

        if (error) {
          throw error;
        }

        toast.success(
          "Expense added successfully.",
        );
      }

      setForm({
        ...emptyForm,
        date: getToday(),
      });

      setEditingId(null);
      setShowForm(false);

      await loadExpenses();
    } catch (error) {
      console.error(
        "Save expense error:",
        error,
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save expense.",
      );
    } finally {
      setSaving(false);
    }
  };

  // DELETE EXPENSE
  const deleteExpense = async (
    id: string,
  ) => {
    const confirmed =
      window.confirm(
        "Are you sure you want to delete this expense?",
      );

    if (!confirmed) {
      return;
    }

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        throw new Error(
          "You are not logged in.",
        );
      }

      const {
        error,
      } = await supabase
        .from("expenses")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

      if (error) {
        throw error;
      }

      toast.success(
        "Expense deleted successfully.",
      );

      await loadExpenses();
    } catch (error) {
      console.error(
        "Delete expense error:",
        error,
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to delete expense.",
      );
    }
  };

  // CANCEL FORM
  const cancelForm = () => {
    setShowForm(false);
    setEditingId(null);

    setForm({
      ...emptyForm,
      date: getToday(),
    });
  };

  const totalExpenses = expenses.reduce(
    (total, expense) =>
      total + expense.amount,
    0,
  );

  return (
    <AppShell
      title="Expenses"
      description="Track your spending and understand where your money goes."
    >
      <div className="space-y-5">

        {/* SUMMARY */}

        <div className="grid gap-4 sm:grid-cols-2">
          <SectionCard
            title="Total expenses"
            description="All your recorded expenses"
          >
            <p className="text-3xl font-semibold">
              ₹
              {totalExpenses.toLocaleString(
                "en-IN",
              )}
            </p>
          </SectionCard>

          <SectionCard
            title="Transactions"
            description="Number of recorded expenses"
          >
            <p className="text-3xl font-semibold">
              {expenses.length}
            </p>
          </SectionCard>
        </div>

        {/* ADD BUTTON */}

        <div className="flex justify-end">
          <Button
            onClick={openAddForm}
          >
            <Plus className="size-4" />
            Add expense
          </Button>
        </div>

        {/* FORM */}

        {showForm && (
          <SectionCard
            title={
              editingId
                ? "Edit expense"
                : "Add expense"
            }
            description={
              editingId
                ? "Update your expense details."
                : "Add a new expense to your account."
            }
          >
            <div className="grid gap-4 sm:grid-cols-2">

              {/* TITLE */}

              <div className="space-y-2">
                <Label htmlFor="expense-title">
                  Title
                </Label>

                <Input
                  id="expense-title"
                  placeholder="e.g. Lunch"
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      title:
                        event.target.value,
                    }))
                  }
                />
              </div>

              {/* AMOUNT */}

              <div className="space-y-2">
                <Label htmlFor="expense-amount">
                  Amount (₹)
                </Label>

                <Input
                  id="expense-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="500"
                  value={form.amount}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      amount:
                        event.target.value,
                    }))
                  }
                />
              </div>

              {/* CATEGORY */}

              <div className="space-y-2">
                <Label htmlFor="expense-category">
                  Category
                </Label>

                <select
                  id="expense-category"
                  value={form.category}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      category:
                        event.target
                          .value as Category,
                    }))
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {CATEGORIES.map(
                    (category) => (
                      <option
                        key={category}
                        value={category}
                      >
                        {category}
                      </option>
                    ),
                  )}
                </select>
              </div>

              {/* DATE */}

              <div className="space-y-2">
                <Label htmlFor="expense-date">
                  Date
                </Label>

                <Input
                  id="expense-date"
                  type="date"
                  value={form.date}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      date:
                        event.target.value,
                    }))
                  }
                />
              </div>

              {/* NOTE */}

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="expense-note">
                  Note
                </Label>

                <Input
                  id="expense-note"
                  placeholder="Optional note"
                  value={form.note}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      note:
                        event.target.value,
                    }))
                  }
                />
              </div>

              {/* ACTIONS */}

              <div className="flex gap-2 sm:col-span-2">
                <Button
                  onClick={saveExpense}
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update expense"
                      : "Save expense"}
                </Button>

                <Button
                  variant="outline"
                  onClick={cancelForm}
                  disabled={saving}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </SectionCard>
        )}

        {/* EXPENSE LIST */}

        <SectionCard
          title="Your expenses"
          description="Expenses belonging to your logged-in account."
        >
          {loading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Loading expenses...
            </p>
          ) : expenses.length === 0 ? (
            <div className="py-10 text-center">
              <p className="font-medium">
                No expenses yet
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                Add your first expense to start
                tracking your spending.
              </p>

              <Button
                className="mt-4"
                onClick={openAddForm}
              >
                <Plus className="size-4" />
                Add your first expense
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {expenses.map(
                (expense) => (
                  <div
                    key={expense.id}
                    className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-medium">
                          {expense.title}
                        </h3>

                        <span className="rounded-full bg-primary/10 px-2 py-1 text-xs text-primary">
                          {expense.category}
                        </span>
                      </div>

                      <p className="mt-1 text-sm text-muted-foreground">
                        {expense.date}
                        {expense.note
                          ? ` · ${expense.note}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <p className="font-semibold tabular-nums">
                        ₹
                        {expense.amount.toLocaleString(
                          "en-IN",
                        )}
                      </p>

                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() =>
                          openEditForm(
                            expense,
                          )
                        }
                        aria-label="Edit expense"
                      >
                        <Pencil className="size-4" />
                      </Button>

                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() =>
                          deleteExpense(
                            expense.id,
                          )
                        }
                        aria-label="Delete expense"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                ),
              )}
            </div>
          )}
        </SectionCard>
      </div>
    </AppShell>
  );
}