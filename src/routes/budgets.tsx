import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Wallet } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { SectionCard, StatCard } from "@/components/cards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { summarize } from "@/lib/finance/analytics";
import { formatINR, percent } from "@/lib/finance/format";
import { useFinance } from "@/lib/finance/store";
import type { Category } from "@/lib/finance/types";
import { cn } from "@/lib/utils";
import { requireAuth } from "@/lib/auth-guard";
export const Route = createFileRoute("/budgets")({
  beforeLoad: async () => {
  await requireAuth();
},
  head: () => ({
    meta: [
      { title: "Budgets – SmartSpend" },
      {
        name: "description",
        content: "Set a monthly limit for each category and get warned before you overspend.",
      },
      { property: "og:title", content: "Budgets – SmartSpend" },
      {
        property: "og:description",
        content: "Category budgets versus actual spending with clear progress and warnings.",
      },
    ],
  }),
  component: BudgetsPage,
});

function BudgetsPage() {
  const { state, setBudget } = useFinance();
  const s = summarize(state);
  const [editing, setEditing] = useState<Category | null>(null);
  const [value, setValue] = useState("");

  const totalLimit = s.byCategory.reduce((sum, c) => sum + c.limit, 0);
  const overBudget = s.byCategory.filter((c) => c.limit > 0 && c.amount > c.limit);

  const commit = (category: Category) => {
    const limit = Number(value);
    if (!Number.isFinite(limit) || limit < 0) {
      toast.error("Enter a valid budget amount.");
      return;
    }
    setBudget(category, limit);
    setEditing(null);
    toast.success(`${category} budget set to ${formatINR(limit)}`);
  };

  return (
    <AppShell title="Budgets" description="Category limits versus what you actually spent">
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Total budget" value={formatINR(totalLimit)} icon={Wallet} />
          <StatCard
            label="Spent"
            value={formatINR(s.expenses)}
            icon={Wallet}
            hint={`${percent(s.expenses, totalLimit)}% of budget used`}
          />
          <StatCard
            label="Over budget"
            value={`${overBudget.length} ${overBudget.length === 1 ? "category" : "categories"}`}
            icon={overBudget.length ? AlertTriangle : CheckCircle2}
            tone={overBudget.length ? "warning" : "success"}
          />
        </div>

        {overBudget.length > 0 && (
          <div className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning-foreground" />
            <p className="text-sm">
              <strong>{overBudget.map((c) => c.category).join(", ")}</strong>{" "}
              {overBudget.length === 1 ? "is" : "are"} over budget by{" "}
              {formatINR(overBudget.reduce((sum, c) => sum + (c.amount - c.limit), 0))} this month.
            </p>
          </div>
        )}

        <SectionCard title="Category budgets" description="Click a budget to change it">
          <div className="space-y-5">
            {s.byCategory.map((c) => {
              const pct = percent(c.amount, c.limit);
              const state = c.limit === 0 ? "none" : pct >= 100 ? "over" : pct >= 80 ? "near" : "ok";
              return (
                <div key={c.category}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{c.category}</p>
                      {state === "over" && (
                        <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                          Over budget
                        </span>
                      )}
                      {state === "near" && (
                        <span className="rounded-full bg-warning/20 px-2 py-0.5 text-xs font-medium text-warning-foreground">
                          Almost there
                        </span>
                      )}
                    </div>

                    {editing === c.category ? (
                      <div className="flex items-center gap-2">
                        <Input
                          autoFocus
                          type="number"
                          min={0}
                          className="h-9 w-28"
                          value={value}
                          onChange={(e) => setValue(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && commit(c.category)}
                        />
                        <Button size="sm" onClick={() => commit(c.category)}>
                          Save
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <button
                        className="text-sm tabular-nums text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                        onClick={() => {
                          setEditing(c.category);
                          setValue(String(c.limit));
                        }}
                      >
                        {formatINR(c.amount)} / {formatINR(c.limit)}
                      </button>
                    )}
                  </div>

                  <Progress
                    value={Math.min(100, pct)}
                    className={cn(
                      "mt-2",
                      state === "over" && "[&>div]:bg-destructive",
                      state === "near" && "[&>div]:bg-warning",
                      state === "ok" && "[&>div]:bg-success",
                    )}
                  />
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {c.limit === 0
                      ? "No budget set yet"
                      : c.amount > c.limit
                        ? `${formatINR(c.amount - c.limit)} over the limit`
                        : `${formatINR(c.limit - c.amount)} left`}
                  </p>
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>
    </AppShell>
  );
}
