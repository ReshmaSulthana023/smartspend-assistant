import { createFileRoute } from "@tanstack/react-router";
import {
  CalendarClock,
  Plus,
  Target,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import {
  EmptyState,
  SectionCard,
  StatCard,
} from "@/components/cards";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";

import {
  goalMonthlyRequirement,
  summarize,
} from "@/lib/finance/analytics";

import {
  formatINR,
  percent,
} from "@/lib/finance/format";

import { useFinance } from "@/lib/finance/store";
import { requireAuth } from "@/lib/auth-guard";

export const Route = createFileRoute(
  "/goals",
)({
  beforeLoad: async () => {
    await requireAuth();
  },

  head: () => ({
    meta: [
      {
        title:
          "Savings goals – SmartSpend",
      },
      {
        name: "description",
        content:
          "Track savings goals and see exactly how much to set aside each month.",
      },
      {
        property: "og:title",
        content:
          "Savings goals – SmartSpend",
      },
      {
        property: "og:description",
        content:
          "Goal progress, monthly requirement and whether you're on track.",
      },
    ],
  }),

  component: GoalsPage,
});

const emptyDraft = {
  name: "",
  target: "",
  saved: "",
  deadlineMonths: "6",
};

function GoalsPage() {
  const {
    state,
    hydrated,
    addGoal,
    updateGoal,
    deleteGoal,
  } = useFinance();

  const s = summarize(state);

  const [open, setOpen] =
    useState(false);

  const [draft, setDraft] =
    useState(emptyDraft);

  const [
    contribution,
    setContribution,
  ] = useState<
    Record<string, string>
  >({});

  const [
    creating,
    setCreating,
  ] = useState(false);

  const [
    updatingGoalId,
    setUpdatingGoalId,
  ] = useState<string | null>(
    null,
  );

  const [
    deletingGoalId,
    setDeletingGoalId,
  ] = useState<string | null>(
    null,
  );

  const totalTarget =
    state.goals.reduce(
      (sum, goal) =>
        sum + goal.target,
      0,
    );

  const totalSaved =
    state.goals.reduce(
      (sum, goal) =>
        sum + goal.saved,
      0,
    );

  /* =====================================================
     CREATE GOAL
  ===================================================== */

  const create = async () => {
    const target =
      Number(draft.target);

    const saved =
      Number(draft.saved || 0);

    const months =
      Number(
        draft.deadlineMonths,
      );

    if (
      !draft.name.trim() ||
      !Number.isFinite(target) ||
      target <= 0 ||
      !Number.isFinite(saved) ||
      saved < 0 ||
      !Number.isFinite(months) ||
      months <= 0
    ) {
      toast.error(
        "Add a name, valid target, saved amount and deadline.",
      );
      return;
    }

    if (saved > target) {
      toast.error(
        "Saved amount cannot be greater than the target.",
      );
      return;
    }

    setCreating(true);

    try {
      await addGoal({
        name: draft.name.trim(),
        target,
        saved,
        deadlineMonths: months,
      });

      setDraft(emptyDraft);
      setOpen(false);

      toast.success(
        "Goal created successfully",
      );
    } catch (error) {
      console.error(
        "Create goal error:",
        error,
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to create goal.",
      );
    } finally {
      setCreating(false);
    }
  };

  /* =====================================================
     DELETE GOAL
  ===================================================== */

  const handleDelete = async (
    goalId: string,
  ) => {
    setDeletingGoalId(goalId);

    try {
      await deleteGoal(
        goalId,
      );

      toast.success(
        "Goal removed",
      );
    } catch (error) {
      console.error(
        "Delete goal error:",
        error,
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to delete goal.",
      );
    } finally {
      setDeletingGoalId(null);
    }
  };

  /* =====================================================
     ADD CONTRIBUTION
  ===================================================== */

  const handleContribution =
    async (
      goalId: string,
      currentSaved: number,
    ) => {
      const amount = Number(
        contribution[goalId],
      );

      if (
        !Number.isFinite(amount) ||
        amount <= 0
      ) {
        toast.error(
          "Enter an amount above zero.",
        );
        return;
      }

      const goal =
        state.goals.find(
          (item) =>
            item.id === goalId,
        );

      if (!goal) {
        toast.error(
          "Goal not found.",
        );
        return;
      }

      const newSaved =
        currentSaved + amount;

      if (
        newSaved > goal.target
      ) {
        toast.error(
          "Contribution cannot make saved amount greater than the target.",
        );
        return;
      }

      setUpdatingGoalId(
        goalId,
      );

      try {
        await updateGoal(
          goalId,
          {
            saved: newSaved,
          },
        );

        setContribution({
          ...contribution,
          [goalId]: "",
        });

        toast.success(
          `${formatINR(
            amount,
          )} added to ${goal.name}`,
        );
      } catch (error) {
        console.error(
          "Update goal error:",
          error,
        );

        toast.error(
          error instanceof Error
            ? error.message
            : "Unable to update goal.",
        );
      } finally {
        setUpdatingGoalId(
          null,
        );
      }
    };

  return (
    <AppShell
      title="Goals"
      description="What you're saving for, and what it takes each month"
      actions={
        <Dialog
          open={open}
          onOpenChange={setOpen}
        >
          <DialogTrigger
            asChild
          >
            <Button>
              <Plus className="size-4" />
              New goal
            </Button>
          </DialogTrigger>

          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                Create a savings goal
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="goal-name">
                  Goal name
                </Label>

                <Input
                  id="goal-name"
                  placeholder="New bike"
                  value={
                    draft.name
                  }
                  onChange={(
                    e,
                  ) =>
                    setDraft({
                      ...draft,
                      name: e.target
                        .value,
                    })
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="goal-target">
                    Target (₹)
                  </Label>

                  <Input
                    id="goal-target"
                    type="number"
                    min={0}
                    value={
                      draft.target
                    }
                    onChange={(
                      e,
                    ) =>
                      setDraft({
                        ...draft,
                        target:
                          e.target
                            .value,
                      })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="goal-saved">
                    Saved (₹)
                  </Label>

                  <Input
                    id="goal-saved"
                    type="number"
                    min={0}
                    value={
                      draft.saved
                    }
                    onChange={(
                      e,
                    ) =>
                      setDraft({
                        ...draft,
                        saved:
                          e.target
                            .value,
                      })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="goal-months">
                    Months
                  </Label>

                  <Input
                    id="goal-months"
                    type="number"
                    min={1}
                    value={
                      draft.deadlineMonths
                    }
                    onChange={(
                      e,
                    ) =>
                      setDraft({
                        ...draft,
                        deadlineMonths:
                          e.target
                            .value,
                      })
                    }
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() =>
                  setOpen(false)
                }
                disabled={
                  creating
                }
              >
                Cancel
              </Button>

              <Button
                onClick={create}
                disabled={
                  creating
                }
              >
                {creating
                  ? "Creating..."
                  : "Create goal"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      }
    >
      <div className="space-y-6">

        {!hydrated ? (
          <SectionCard
            title="Loading goals..."
            description="Loading your goals from Supabase"
          >
            <p className="text-sm text-muted-foreground">
              Please wait while your financial data is loaded.
            </p>
          </SectionCard>
        ) : (
          <>
            {/* =================================================
                SUMMARY
            ================================================= */}

            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard
                label="Total target"
                value={formatINR(
                  totalTarget,
                )}
                icon={Target}
              />

              <StatCard
                label="Total saved"
                value={formatINR(
                  totalSaved,
                )}
                icon={TrendingUp}
                tone="success"
                hint={`${percent(
                  totalSaved,
                  totalTarget,
                )}% of all goals`}
              />

              <StatCard
                label="Monthly savings"
                value={formatINR(
                  s.savings,
                )}
                icon={CalendarClock}
                hint="Available to allocate"
              />
            </div>

            {/* =================================================
                NO GOALS
            ================================================= */}

            {state.goals.length ===
            0 ? (
              <SectionCard
                title="Your goals"
                description="Nothing here yet"
              >
                <EmptyState
                  icon={Target}
                  title="No goals yet"
                  description="Create your first savings goal to see the monthly amount you need to set aside."
                  action={
                    <Button
                      onClick={() =>
                        setOpen(
                          true,
                        )
                      }
                    >
                      <Plus className="size-4" />
                      New goal
                    </Button>
                  }
                />
              </SectionCard>
            ) : (
              /* =================================================
                 GOAL CARDS
              ================================================= */

              <div className="grid gap-5 lg:grid-cols-2">
                {state.goals.map(
                  (goal) => {
                    const pct =
                      percent(
                        goal.saved,
                        goal.target,
                      );

                    const need =
                      goalMonthlyRequirement(
                        goal.target,
                        goal.saved,
                        goal.deadlineMonths,
                      );

                    const onTrack =
                      need <=
                      s.savings;

                    const isUpdating =
                      updatingGoalId ===
                      goal.id;

                    const isDeleting =
                      deletingGoalId ===
                      goal.id;

                    return (
                      <SectionCard
                        key={
                          goal.id
                        }
                        title={
                          goal.name
                        }
                        description={`${goal.deadlineMonths} months to go`}
                        action={
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${goal.name}`}
                            onClick={() =>
                              handleDelete(
                                goal.id,
                              )
                            }
                            disabled={
                              isDeleting
                            }
                          >
                            <Trash2 className="size-4 text-destructive" />
                          </Button>
                        }
                      >
                        <p className="text-2xl font-semibold tabular-nums">
                          {formatINR(
                            goal.saved,
                          )}

                          <span className="text-base font-normal text-muted-foreground">
                            {" "}
                            /
                            {" "}
                            {formatINR(
                              goal.target,
                            )}
                          </span>
                        </p>

                        <Progress
                          value={
                            pct
                          }
                          className="mt-3"
                        />

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl bg-surface p-3">
                            <p className="text-xs text-muted-foreground">
                              Needed per month
                            </p>

                            <p className="mt-1 font-semibold tabular-nums">
                              {formatINR(
                                need,
                              )}
                            </p>
                          </div>

                          <div className="rounded-xl bg-surface p-3">
                            <p className="text-xs text-muted-foreground">
                              Still to save
                            </p>

                            <p className="mt-1 font-semibold tabular-nums">
                              {formatINR(
                                Math.max(
                                  0,
                                  goal.target -
                                    goal.saved,
                                ),
                              )}
                            </p>
                          </div>
                        </div>

                        <p
                          className={`mt-3 text-sm ${
                            onTrack
                              ? "text-success"
                              : "text-warning-foreground"
                          }`}
                        >
                          {onTrack
                            ? `On track — ${pct}% complete and your monthly savings cover it.`
                            : `Behind — you'd need ${formatINR(
                                need -
                                  s.savings,
                              )} more each month.`}
                        </p>

                        {/* =====================================
                            CONTRIBUTION
                        ===================================== */}

                        <div className="mt-4 flex items-center gap-2">
                          <Input
                            type="number"
                            min={0}
                            placeholder="Add contribution"
                            value={
                              contribution[
                                goal.id
                              ] ??
                              ""
                            }
                            onChange={(
                              e,
                            ) =>
                              setContribution(
                                {
                                  ...contribution,
                                  [goal.id]:
                                    e.target
                                      .value,
                                },
                              )
                            }
                            disabled={
                              isUpdating
                            }
                          />

                          <Button
                            variant="outline"
                            onClick={() =>
                              handleContribution(
                                goal.id,
                                goal.saved,
                              )
                            }
                            disabled={
                              isUpdating
                            }
                          >
                            {isUpdating
                              ? "Saving..."
                              : "Add"}
                          </Button>
                        </div>
                      </SectionCard>
                    );
                  },
                )}
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}