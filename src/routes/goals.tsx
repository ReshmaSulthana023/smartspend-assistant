import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock, Plus, Target, Trash2, TrendingUp } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { EmptyState, SectionCard, StatCard } from "@/components/cards";
import { Button } from "@/components/ui/button";
import { requireAuth } from "@/lib/auth-guard";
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
import { goalMonthlyRequirement, summarize } from "@/lib/finance/analytics";
import { formatINR, percent } from "@/lib/finance/format";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/goals")({
  beforeLoad: async () => {
  await requireAuth();
},
  head: () => ({
    meta: [
      { title: "Savings goals – SmartSpend" },
      {
        name: "description",
        content: "Track savings goals and see exactly how much to set aside each month.",
      },
      { property: "og:title", content: "Savings goals – SmartSpend" },
      {
        property: "og:description",
        content: "Goal progress, monthly requirement and whether you're on track.",
      },
    ],
  }),
  component: GoalsPage,
});

const emptyDraft = { name: "", target: "", saved: "", deadlineMonths: "6" };

function GoalsPage() {
  const { state, addGoal, updateGoal, deleteGoal } = useFinance();
  const s = summarize(state);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [contribution, setContribution] = useState<Record<string, string>>({});

  const totalTarget = state.goals.reduce((sum, g) => sum + g.target, 0);
  const totalSaved = state.goals.reduce((sum, g) => sum + g.saved, 0);

  const create = () => {
    const target = Number(draft.target);
    const saved = Number(draft.saved || 0);
    const months = Number(draft.deadlineMonths);
    if (!draft.name.trim() || !Number.isFinite(target) || target <= 0 || months <= 0) {
      toast.error("Add a name, a target above zero and a deadline in months.");
      return;
    }
    addGoal({ name: draft.name.trim(), target, saved, deadlineMonths: months });
    setDraft(emptyDraft);
    setOpen(false);
    toast.success("Goal created");
  };

  return (
    <AppShell
      title="Goals"
      description="What you're saving for, and what it takes each month"
      actions={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="size-4" /> New goal
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create a savings goal</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="goal-name">Goal name</Label>
                <Input
                  id="goal-name"
                  placeholder="New bike"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="goal-target">Target (₹)</Label>
                  <Input
                    id="goal-target"
                    type="number"
                    min={0}
                    value={draft.target}
                    onChange={(e) => setDraft({ ...draft, target: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="goal-saved">Saved (₹)</Label>
                  <Input
                    id="goal-saved"
                    type="number"
                    min={0}
                    value={draft.saved}
                    onChange={(e) => setDraft({ ...draft, saved: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="goal-months">Months</Label>
                  <Input
                    id="goal-months"
                    type="number"
                    min={1}
                    value={draft.deadlineMonths}
                    onChange={(e) => setDraft({ ...draft, deadlineMonths: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={create}>Create goal</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Total target" value={formatINR(totalTarget)} icon={Target} />
          <StatCard
            label="Total saved"
            value={formatINR(totalSaved)}
            icon={TrendingUp}
            tone="success"
            hint={`${percent(totalSaved, totalTarget)}% of all goals`}
          />
          <StatCard
            label="Monthly savings"
            value={formatINR(s.savings)}
            icon={CalendarClock}
            hint="Available to allocate"
          />
        </div>

        {state.goals.length === 0 ? (
          <SectionCard title="Your goals" description="Nothing here yet">
            <EmptyState
              icon={Target}
              title="No goals yet"
              description="Create your first savings goal to see the monthly amount you need to set aside."
              action={
                <Button onClick={() => setOpen(true)}>
                  <Plus className="size-4" /> New goal
                </Button>
              }
            />
          </SectionCard>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {state.goals.map((goal) => {
              const pct = percent(goal.saved, goal.target);
              const need = goalMonthlyRequirement(goal.target, goal.saved, goal.deadlineMonths);
              const onTrack = need <= s.savings;
              return (
                <SectionCard
                  key={goal.id}
                  title={goal.name}
                  description={`${goal.deadlineMonths} months to go`}
                  action={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${goal.name}`}
                      onClick={() => {
                        deleteGoal(goal.id);
                        toast.success("Goal removed");
                      }}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  }
                >
                  <p className="text-2xl font-semibold tabular-nums">
                    {formatINR(goal.saved)}
                    <span className="text-base font-normal text-muted-foreground">
                      {" "}
                      / {formatINR(goal.target)}
                    </span>
                  </p>
                  <Progress value={pct} className="mt-3" />
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-surface p-3">
                      <p className="text-xs text-muted-foreground">Needed per month</p>
                      <p className="mt-1 font-semibold tabular-nums">{formatINR(need)}</p>
                    </div>
                    <div className="rounded-xl bg-surface p-3">
                      <p className="text-xs text-muted-foreground">Still to save</p>
                      <p className="mt-1 font-semibold tabular-nums">
                        {formatINR(Math.max(0, goal.target - goal.saved))}
                      </p>
                    </div>
                  </div>
                  <p
                    className={`mt-3 text-sm ${onTrack ? "text-success" : "text-warning-foreground"}`}
                  >
                    {onTrack
                      ? `On track — ${pct}% complete and your monthly savings cover it.`
                      : `Behind — you'd need ${formatINR(need - s.savings)} more each month.`}
                  </p>

                  <div className="mt-4 flex items-center gap-2">
                    <Input
                      type="number"
                      min={0}
                      placeholder="Add contribution"
                      value={contribution[goal.id] ?? ""}
                      onChange={(e) =>
                        setContribution({ ...contribution, [goal.id]: e.target.value })
                      }
                    />
                    <Button
                      variant="outline"
                      onClick={() => {
                        const amount = Number(contribution[goal.id]);
                        if (!Number.isFinite(amount) || amount <= 0) {
                          toast.error("Enter an amount above zero.");
                          return;
                        }
                        updateGoal(goal.id, { saved: goal.saved + amount });
                        setContribution({ ...contribution, [goal.id]: "" });
                        toast.success(`${formatINR(amount)} added to ${goal.name}`);
                      }}
                    >
                      Add
                    </Button>
                  </div>
                </SectionCard>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
