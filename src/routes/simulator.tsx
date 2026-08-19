import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, FlaskConical, TrendingDown } from "lucide-react";
import { useState } from "react";
import { requireAuth } from "@/lib/auth-guard";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/app-shell";
import { SectionCard } from "@/components/cards";
import { ScoreRing } from "@/components/score-ring";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { simulatePurchase } from "@/lib/finance/advisor";
import { formatINR } from "@/lib/finance/format";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/simulator")({
  beforeLoad: async () => {
  await requireAuth();
},
  head: () => ({
    meta: [
      { title: "What-If Simulator – SmartSpend" },
      {
        name: "description",
        content:
          "Enter a planned purchase and compare your balance, savings, goals and health score before and after.",
      },
      { property: "og:title", content: "What-If Simulator – SmartSpend" },
      {
        property: "og:description",
        content: "See the real impact of a purchase before you spend.",
      },
    ],
  }),
  component: SimulatorPage,
});

const PRESETS = [5000, 10000, 20000, 35000];

function SimulatorPage() {
  const { state } = useFinance();
  const [amount, setAmount] = useState(20000);
  const sim = simulatePurchase(state, amount);

  const chartData = [
    { metric: "Balance", before: sim.before.balance, after: sim.after.balance },
    { metric: "Savings", before: sim.before.savings, after: sim.after.savings },
  ];

  const verdictStyles = {
    affordable: {
      icon: CheckCircle2,
      className: "border-success/40 bg-success/10 text-success",
      label: "Affordable",
    },
    tight: {
      icon: AlertTriangle,
      className: "border-warning/40 bg-warning/10 text-warning-foreground",
      label: "Tight but possible",
    },
    risky: {
      icon: TrendingDown,
      className: "border-destructive/40 bg-destructive/10 text-destructive",
      label: "Not recommended",
    },
  }[sim.verdict];
  const VerdictIcon = verdictStyles.icon;

  return (
    <AppShell
      title="What-If Simulator"
      description="Test a purchase against this month's numbers before you commit"
    >
      <div className="space-y-6">
        <SectionCard title="Planned purchase" description="Drag the slider or type an amount">
          <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <Label htmlFor="amount">Purchase amount</Label>
              <div className="mt-2 flex items-center gap-3">
                <Input
                  id="amount"
                  type="number"
                  min={0}
                  step={500}
                  className="w-40 text-lg font-semibold"
                  value={amount}
                  onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
                />
                <span className="text-sm text-muted-foreground">{formatINR(amount)}</span>
              </div>
              <Slider
                className="mt-6"
                value={[amount]}
                min={0}
                max={60000}
                step={500}
                onValueChange={([v]) => setAmount(v ?? 0)}
              />
              <div className="mt-4 flex flex-wrap gap-2">
                {PRESETS.map((p) => (
                  <Button key={p} variant="outline" size="sm" onClick={() => setAmount(p)}>
                    {formatINR(p)}
                  </Button>
                ))}
              </div>
            </div>

            <div
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${verdictStyles.className}`}
            >
              <VerdictIcon className="size-5 shrink-0" />
              <span className="font-medium">{verdictStyles.label}</span>
            </div>
          </div>
        </SectionCard>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          <CompareCard
            label="Balance"
            before={formatINR(sim.before.balance)}
            after={formatINR(sim.after.balance)}
            negative={sim.after.balance < 0}
          />
          <CompareCard
            label="Savings"
            before={formatINR(sim.before.savings)}
            after={formatINR(sim.after.savings)}
            negative={sim.after.savings < 0}
          />
          <CompareCard
            label={`${state.goals[0]?.name ?? "Goal"} completion`}
            before={
              Number.isFinite(sim.before.goalMonths) ? `${sim.before.goalMonths} months` : "—"
            }
            after={Number.isFinite(sim.after.goalMonths) ? `${sim.after.goalMonths} months` : "—"}
            negative={sim.after.goalMonths > sim.before.goalMonths}
          />
          <CompareCard
            label="Health score"
            before={`${sim.before.score}/100`}
            after={`${sim.after.score}/100`}
            negative={sim.after.score < sim.before.score}
          />
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <SectionCard
            title="Before vs after"
            description="This month's money"
            className="lg:col-span-2"
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={10}>
                  <CartesianGrid vertical={false} stroke="var(--color-border)" />
                  <XAxis
                    dataKey="metric"
                    tickLine={false}
                    axisLine={false}
                    stroke="var(--color-muted-foreground)"
                    fontSize={12}
                  />
                  <YAxis
                    tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                    tickLine={false}
                    axisLine={false}
                    stroke="var(--color-muted-foreground)"
                    fontSize={12}
                    width={44}
                  />
                  <Tooltip
                    formatter={(v: number) => formatINR(v)}
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid var(--color-border)",
                      background: "var(--color-card)",
                      color: "var(--color-card-foreground)",
                    }}
                  />
                  <Bar dataKey="before" name="Before" fill="var(--color-chart-1)" radius={[6, 6, 0, 0]}>
                    <LabelList
                      dataKey="before"
                      position="top"
                      fontSize={11}
                      formatter={(v: number) => formatINR(v)}
                    />
                  </Bar>
                  <Bar dataKey="after" name="After" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry) => (
                      <Cell
                        key={entry.metric}
                        fill={entry.after < 0 ? "var(--color-destructive)" : "var(--color-chart-2)"}
                      />
                    ))}
                    <LabelList
                      dataKey="after"
                      position="top"
                      fontSize={11}
                      formatter={(v: number) => formatINR(v)}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>

          <SectionCard title="Health score after" description="Projected for this month">
            <div className="flex flex-col items-center py-2">
              <ScoreRing score={sim.after.score} />
              <p className="mt-4 text-center text-sm text-muted-foreground">
                {sim.after.score === sim.before.score
                  ? "No change to your score."
                  : `${sim.before.score - sim.after.score > 0 ? "Down" : "Up"} ${Math.abs(
                      sim.before.score - sim.after.score,
                    )} points from ${sim.before.score}.`}
              </p>
            </div>
          </SectionCard>
        </div>

        <SectionCard title="Recommendation" description="Based on your current month">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <FlaskConical className="size-4.5" />
            </span>
            <p className="text-sm">{sim.recommendation}</p>
          </div>
        </SectionCard>
      </div>
    </AppShell>
  );
}

function CompareCard({
  label,
  before,
  after,
  negative,
}: {
  label: string;
  before: string;
  after: string;
  negative: boolean;
}) {
  return (
    <div className="card-surface p-5">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="text-sm text-muted-foreground line-through tabular-nums">{before}</span>
        <span
          className={`text-xl font-semibold tabular-nums ${negative ? "text-destructive" : "text-success"}`}
        >
          {after}
        </span>
      </div>
    </div>
  );
}
