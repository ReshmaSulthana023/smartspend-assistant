import { createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  CheckCircle2,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import {
  SectionCard,
  StatCard,
} from "@/components/cards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";

import { summarize } from "@/lib/finance/analytics";
import {
  formatINR,
  percent,
} from "@/lib/finance/format";

import { useFinance } from "@/lib/finance/store";
import type { Category } from "@/lib/finance/types";

import { cn } from "@/lib/utils";
import { requireAuth } from "@/lib/auth-guard";

export const Route = createFileRoute(
  "/budgets",
)({
  beforeLoad: async () => {
    await requireAuth();
  },

  head: () => ({
    meta: [
      {
        title: "Budgets – SmartSpend",
      },
      {
        name: "description",
        content:
          "Set a monthly limit for each category and get warned before you overspend.",
      },
      {
        property: "og:title",
        content: "Budgets – SmartSpend",
      },
      {
        property: "og:description",
        content:
          "Category budgets versus actual spending with clear progress and warnings.",
      },
    ],
  }),

  component: BudgetsPage,
});

function BudgetsPage() {
  const {
    state,
    hydrated,
    setBudget,
  } = useFinance();

  const s = summarize(state);

  const [editing, setEditing] =
    useState<Category | null>(null);

  const [value, setValue] =
    useState("");

  const [savingCategory, setSavingCategory] =
    useState<Category | null>(null);

  const totalLimit =
    s.byCategory.reduce(
      (sum, category) =>
        sum + category.limit,
      0,
    );

  const overBudget =
    s.byCategory.filter(
      (category) =>
        category.limit > 0 &&
        category.amount >
          category.limit,
    );

  const unallocated =
    Math.max(
      0,
      state.profile.monthlyIncome -
        totalLimit,
    );

  const budgetPercentage =
    state.profile.monthlyIncome > 0
      ? Math.round(
          (totalLimit /
            state.profile
              .monthlyIncome) *
            100,
        )
      : 0;

  const commit = async (
    category: Category,
  ) => {
    const limit = Number(value);

    if (
      !Number.isFinite(limit) ||
      limit < 0
    ) {
      toast.error(
        "Enter a valid budget amount.",
      );
      return;
    }

    setSavingCategory(category);

    try {
      await setBudget(
        category,
        limit,
      );

      setEditing(null);

      toast.success(
        `${category} budget set to ${formatINR(
          limit,
        )}`,
      );
    } catch (error) {
      console.error(
        "Budget update error:",
        error,
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save budget.",
      );
    } finally {
      setSavingCategory(null);
    }
  };

  return (
    <AppShell
      title="Budgets"
      description="You decide how much to allocate to each category"
    >
      <div className="space-y-6">

        {/* =====================================================
            BUDGET OVERVIEW
        ===================================================== */}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Monthly income"
            value={formatINR(
              state.profile
                .monthlyIncome,
            )}
            icon={Wallet}
          />

          <StatCard
            label="Total budget"
            value={formatINR(
              totalLimit,
            )}
            icon={Wallet}
            hint={`${budgetPercentage}% of income allocated`}
          />

          <StatCard
            label="Unallocated"
            value={formatINR(
              unallocated,
            )}
            icon={CheckCircle2}
            tone="success"
            hint="Available to allocate"
          />

          <StatCard
            label="Over budget"
            value={`${overBudget.length} ${
              overBudget.length === 1
                ? "category"
                : "categories"
            }`}
            icon={
              overBudget.length
                ? AlertTriangle
                : CheckCircle2
            }
            tone={
              overBudget.length
                ? "warning"
                : "success"
            }
          />
        </div>

        {/* =====================================================
            INFORMATION
        ===================================================== */}

        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-sm">
            <strong>
              You are in control.
            </strong>{" "}
            Set your own budget for each category.
            SmartSpend will track your spending
            against your limits and warn you when
            you are close to or over budget.
          </p>
        </div>

        {/* =====================================================
            OVER BUDGET WARNING
        ===================================================== */}

        {overBudget.length >
          0 && (
          <div className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning-foreground" />

            <p className="text-sm">
              <strong>
                {overBudget
                  .map(
                    (category) =>
                      category.category,
                  )
                  .join(", ")}
              </strong>{" "}
              {overBudget.length ===
              1
                ? "is"
                : "are"}{" "}
              over budget by{" "}
              {formatINR(
                overBudget.reduce(
                  (
                    sum,
                    category,
                  ) =>
                    sum +
                    (category.amount -
                      category.limit),
                  0,
                ),
              )}{" "}
              this month.
            </p>
          </div>
        )}

        {/* =====================================================
            CATEGORY BUDGETS
        ===================================================== */}

        <SectionCard
          title="Your category budgets"
          description="Click any amount to set or change your budget"
        >
          {!hydrated ? (
            <p className="text-sm text-muted-foreground">
              Loading your budgets...
            </p>
          ) : (
            <div className="space-y-6">
              {s.byCategory.map(
                (category) => {
                  const pct =
                    percent(
                      category.amount,
                      category.limit,
                    );

                  const budgetState =
                    category.limit === 0
                      ? "none"
                      : pct >= 100
                        ? "over"
                        : pct >= 80
                          ? "near"
                          : "ok";

                  const isSaving =
                    savingCategory ===
                    category.category;

                  return (
                    <div
                      key={
                        category.category
                      }
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">

                        {/* Category */}
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-medium">
                              {
                                category.category
                              }
                            </p>

                            {budgetState ===
                              "over" && (
                              <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                                Over budget
                              </span>
                            )}

                            {budgetState ===
                              "near" && (
                              <span className="rounded-full bg-warning/20 px-2 py-0.5 text-xs font-medium text-warning-foreground">
                                Almost there
                              </span>
                            )}
                          </div>

                          <p className="mt-1 text-xs text-muted-foreground">
                            Spent{" "}
                            {formatINR(
                              category.amount,
                            )}
                          </p>
                        </div>

                        {/* Budget editor */}
                        {editing ===
                        category.category ? (
                          <div className="flex items-center gap-2">
                            <Input
                              autoFocus
                              type="number"
                              min={0}
                              className="h-9 w-32"
                              value={
                                value
                              }
                              onChange={(
                                event,
                              ) =>
                                setValue(
                                  event
                                    .target
                                    .value,
                                )
                              }
                              onKeyDown={(
                                event,
                              ) => {
                                if (
                                  event.key ===
                                  "Enter"
                                ) {
                                  commit(
                                    category.category,
                                  );
                                }
                              }
                              }
                              disabled={
                                isSaving
                              }
                            />

                            <Button
                              size="sm"
                              onClick={() =>
                                commit(
                                  category.category,
                                )
                              }
                              disabled={
                                isSaving
                              }
                            >
                              {isSaving
                                ? "Saving..."
                                : "Save"}
                            </Button>

                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                setEditing(
                                  null,
                                )
                              }
                              disabled={
                                isSaving
                              }
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <button
                            className="rounded-lg border border-border px-3 py-2 text-sm tabular-nums transition-colors hover:bg-surface"
                            onClick={() => {
                              setEditing(
                                category.category,
                              );

                              setValue(
                                category.limit ===
                                  0
                                  ? ""
                                  : String(
                                      category.limit,
                                    ),
                              );
                            }}
                          >
                            {category.limit ===
                            0
                              ? "Set budget"
                              : `${formatINR(
                                  category.limit,
                                )} ✏️`}
                          </button>
                        )}
                      </div>

                      {/* Progress */}
                      <Progress
                        value={Math.min(
                          100,
                          pct,
                        )}
                        className={cn(
                          "mt-3",

                          budgetState ===
                            "over" &&
                            "[&>div]:bg-destructive",

                          budgetState ===
                            "near" &&
                            "[&>div]:bg-warning",

                          budgetState ===
                            "ok" &&
                            "[&>div]:bg-success",
                        )}
                      />

                      {/* Status */}
                      <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
                        <span>
                          {category.limit ===
                          0
                            ? "No budget set"
                            : `${pct}% used`}
                        </span>

                        <span>
                          {category.limit ===
                          0
                            ? ""
                            : category.amount >
                                category.limit
                              ? `${formatINR(
                                  category.amount -
                                    category.limit,
                                )} over`
                              : `${formatINR(
                                  category.limit -
                                    category.amount,
                                )} left`}
                        </span>
                      </div>
                    </div>
                  );
                },
              )}
            </div>
          )}
        </SectionCard>

        {/* =====================================================
            UNALLOCATED MONEY
        ===================================================== */}

        <SectionCard
          title="Budget allocation"
          description="How much of your income you have allocated"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Monthly income
              </span>

              <span className="font-medium tabular-nums">
                {formatINR(
                  state.profile
                    .monthlyIncome,
                )}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Total category budgets
              </span>

              <span className="font-medium tabular-nums">
                {formatINR(
                  totalLimit,
                )}
              </span>
            </div>

            <div className="h-px bg-border" />

            <div className="flex items-center justify-between">
              <span className="font-medium">
                Unallocated
              </span>

              <span
                className={cn(
                  "font-semibold tabular-nums",
                  unallocated === 0
                    ? "text-success"
                    : "text-primary",
                )}
              >
                {formatINR(
                  unallocated,
                )}
              </span>
            </div>

            {totalLimit >
              state.profile
                .monthlyIncome && (
              <p className="text-sm text-destructive">
                Your category budgets exceed
                your monthly income by{" "}
                {formatINR(
                  totalLimit -
                    state.profile
                      .monthlyIncome,
                )}
                .
              </p>
            )}
          </div>
        </SectionCard>
      </div>
    </AppShell>
  );
}