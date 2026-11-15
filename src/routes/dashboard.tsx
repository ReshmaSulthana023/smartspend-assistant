import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router";

import {
  ArrowDownRight,
  ArrowUpRight,
  Bot,
  FlaskConical,
  Lightbulb,
  LogOut,
  PiggyBank,
  Plus,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { AppShell } from "@/components/app-shell";
import { SectionCard, StatCard } from "@/components/cards";
import { ScoreRing } from "@/components/score-ring";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

import {
  goalMonthlyRequirement,
  summarize,
} from "@/lib/finance/analytics";

import { MONTHLY_TREND } from "@/lib/finance/demo-data";
import { formatINR, percent } from "@/lib/finance/format";
import { useFinance } from "@/lib/finance/store";

import { requireAuth } from "@/lib/auth-guard";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/dashboard")({
  beforeLoad: async () => {
    await requireAuth();
  },

  head: () => ({
    meta: [
      {
        title: "Dashboard – SmartSpend",
      },
      {
        name: "description",
        content:
          "Track income, expenses, savings and your financial health score in one clear view.",
      },
      {
        property: "og:title",
        content: "Dashboard – SmartSpend",
      },
      {
        property: "og:description",
        content:
          "Income vs expenses, spending by category, goals and smart insights.",
      },
    ],
  }),

  component: Dashboard,
});

const CHART_COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
  "var(--chart-6)",
  "var(--chart-7)",
  "var(--chart-8)",
];

const QUICK_ACTIONS = [
  {
    to: "/expenses",
    label: "Add Expense",
    icon: Plus,
  },
  {
    to: "/goals",
    label: "Create Goal",
    icon: Target,
  },
  {
    to: "/advisor",
    label: "Ask AI Advisor",
    icon: Bot,
  },
  {
    to: "/simulator",
    label: "Simulate Purchase",
    icon: FlaskConical,
  },
] as const;

function Dashboard() {
  const navigate = useNavigate();

  const { state, hydrated } = useFinance();

  const [userName, setUserName] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  /*
   * Get the currently logged-in user's name.
   */
  useEffect(() => {
    const loadUserName = async () => {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error) {
        console.error(
          "Unable to get authenticated user:",
          error,
        );
        return;
      }

      const name =
        user?.user_metadata?.["full_name"] ||
        user?.user_metadata?.["name"] ||
        user?.email?.split("@")[0] ||
        "User";

      const firstName = name
        .trim()
        .split(/\s+/)[0];

      setUserName(firstName || "User");
    };

    loadUserName();
  }, []);

  /*
   * Refresh expenses directly from Supabase whenever
   * the Dashboard becomes active.
   */
  useEffect(() => {
    let cancelled = false;

    const refreshExpenses = async () => {
      if (!hydrated) {
        return;
      }

      setRefreshing(true);

      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) {
          console.error(
            "Unable to get current user:",
            userError,
          );
          return;
        }

        if (!user) {
          return;
        }

        const {
          data: expenses,
          error: expensesError,
        } = await supabase
          .from("expenses")
          .select("*")
          .eq("user_id", user.id)
          .order("date", {
            ascending: false,
          });

        if (expensesError) {
          console.error(
            "Unable to refresh expenses:",
            expensesError,
          );
          return;
        }

        if (cancelled) {
          return;
        }

        console.log(
          "Dashboard refreshed expenses:",
          expenses?.length ?? 0,
        );
      } catch (error) {
        console.error(
          "Dashboard refresh failed:",
          error,
        );
      } finally {
        if (!cancelled) {
          setRefreshing(false);
        }
      }
    };

    refreshExpenses();

    return () => {
      cancelled = true;
    };
  }, [hydrated]);

  /*
   * Logout from Supabase.
   */
  const handleLogout = async () => {
    setLoggingOut(true);

    try {
      const { error } =
        await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      toast.success(
        "Logged out successfully.",
      );

      await navigate({
        to: "/login",
        replace: true,
      });
    } catch (error) {
      console.error(
        "Logout error:",
        error,
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to log out. Please try again.",
      );

      setLoggingOut(false);
    }
  };

  /*
   * All dashboard calculations come from FinanceProvider.
   */
  const s = summarize(state);

  const pieData = s.byCategory.filter(
    (c) => c.amount > 0,
  );

  /*
   * This is currently a demo insight.
   */
  const shoppingChange = 38;

  return (
    <AppShell
      title={`Hi, ${userName || "User"}`}
      description="Here's how your money looks this month."
      actions={
        <div className="flex items-center gap-2">
          <Button asChild>
            <Link to="/simulator">
              <FlaskConical className="size-4" />
              Simulate
            </Link>
          </Button>

          <Button
            variant="outline"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut className="size-4" />

            {loggingOut
              ? "Logging out..."
              : "Logout"}
          </Button>
        </div>
      }
    >
      {!hydrated ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton
              key={i}
              className="h-28 rounded-xl"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-6">

          {/* =====================================================
              FINANCIAL SUMMARY
          ===================================================== */}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Monthly income"
              value={formatINR(s.income)}
              icon={ArrowUpRight}
              tone="success"
              hint="Salary + stipend"
            />

            <StatCard
              label="Expenses"
              value={formatINR(s.expenses)}
              icon={ArrowDownRight}
              tone="danger"
              hint={`${state.expenses.length} transactions`}
            />

            <StatCard
              label="Balance"
              value={formatINR(s.balance)}
              icon={Wallet}
              hint="Left for this month"
            />

            <StatCard
              label="Savings"
              value={formatINR(s.savings)}
              icon={PiggyBank}
              tone="success"
              hint={`${Math.round(s.savingsRate)}% of income`}
            />
          </div>

          {/* =====================================================
              INCOME VS EXPENSES + HEALTH SCORE
          ===================================================== */}

          <div className="grid gap-5 lg:grid-cols-3">

            <SectionCard
              title="Income vs expenses"
              description="Last 6 months"
              className="lg:col-span-2"
            >
              <div className="h-72">
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <BarChart
                    data={MONTHLY_TREND}
                    barGap={6}
                  >
                    <CartesianGrid
                      vertical={false}
                      stroke="var(--color-border)"
                    />

                    <XAxis
                      dataKey="month"
                      tickLine={false}
                      axisLine={false}
                      stroke="var(--color-muted-foreground)"
                      fontSize={12}
                    />

                    <YAxis
                      tickFormatter={(v: number) =>
                        `${v / 1000}k`
                      }
                      tickLine={false}
                      axisLine={false}
                      stroke="var(--color-muted-foreground)"
                      fontSize={12}
                      width={40}
                    />

                    <Tooltip
                      formatter={(v: number) =>
                        formatINR(v)
                      }
                      contentStyle={{
                        borderRadius: 12,
                        border:
                          "1px solid var(--color-border)",
                        background:
                          "var(--color-card)",
                        color:
                          "var(--color-card-foreground)",
                      }}
                    />

                    <Legend
                      iconType="circle"
                      wrapperStyle={{
                        fontSize: 12,
                      }}
                    />

                    <Bar
                      dataKey="income"
                      name="Income"
                      fill="var(--color-chart-1)"
                      radius={[
                        6,
                        6,
                        0,
                        0,
                      ]}
                    />

                    <Bar
                      dataKey="expenses"
                      name="Expenses"
                      fill="var(--color-chart-2)"
                      radius={[
                        6,
                        6,
                        0,
                        0,
                      ]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </SectionCard>

            <SectionCard
              title="Financial health score"
              description="Savings, budgets and goals"
            >
              <div className="flex flex-col items-center py-2">
                <ScoreRing
                  score={s.healthScore}
                />

                <p className="mt-4 text-center text-sm text-muted-foreground">
                  You save{" "}
                  {Math.round(s.savingsRate)}%
                  of your income — well above
                  the 20% benchmark.
                </p>
              </div>
            </SectionCard>
          </div>

          {/* =====================================================
              SPENDING BY CATEGORY + GOALS
          ===================================================== */}

          <div className="grid gap-5 lg:grid-cols-2">

            <SectionCard
              title="Spending by category"
              description="This month"
            >
              <div className="h-72">
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={60}
                      outerRadius={95}
                      paddingAngle={2}
                    >
                      {pieData.map(
                        (entry, i) => (
                          <Cell
                            key={entry.category}
                            fill={
                              CHART_COLORS[
                                i %
                                  CHART_COLORS.length
                              ]
                            }
                            stroke="var(--color-card)"
                          />
                        ),
                      )}
                    </Pie>

                    <Tooltip
                      formatter={(v: number) =>
                        formatINR(v)
                      }
                      contentStyle={{
                        borderRadius: 12,
                        border:
                          "1px solid var(--color-border)",
                        background:
                          "var(--color-card)",
                        color:
                          "var(--color-card-foreground)",
                      }}
                    />

                    <Legend
                      iconType="circle"
                      wrapperStyle={{
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </SectionCard>

            <SectionCard
              title="Savings goals"
              description="Progress toward what matters"
              action={
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                >
                  <Link to="/goals">
                    View all
                  </Link>
                </Button>
              }
            >
              <div className="space-y-5">
                {state.goals.map(
                  (goal) => {
                    const pct = percent(
                      goal.saved,
                      goal.target,
                    );

                    const need =
                      goalMonthlyRequirement(
                        goal.target,
                        goal.saved,
                        goal.deadlineMonths,
                      );

                    return (
                      <div key={goal.id}>
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="font-medium">
                            {goal.name}
                          </p>

                          <p className="text-sm tabular-nums text-muted-foreground">
                            {formatINR(
                              goal.saved,
                            )}{" "}
                            /{" "}
                            {formatINR(
                              goal.target,
                            )}
                          </p>
                        </div>

                        <Progress
                          value={pct}
                          className="mt-2"
                        />

                        <p className="mt-1.5 text-xs text-muted-foreground">
                          {pct}% complete · save{" "}
                          {formatINR(need)}
                          /month for{" "}
                          {goal.deadlineMonths}{" "}
                          months
                        </p>
                      </div>
                    );
                  },
                )}
              </div>
            </SectionCard>
          </div>

          {/* =====================================================
              SMART INSIGHTS
          ===================================================== */}

          <SectionCard
            title="Smart insights"
            description="Generated from your current data"
          >
            <div className="grid gap-4 md:grid-cols-3">

              <Insight
                icon={TrendingUp}
                tone="warning"
                title={`Shopping increased ${shoppingChange}%`}
                body={`You spent ${formatINR(
                  s.byCategory.find(
                    (c) =>
                      c.category ===
                      "Shopping",
                  )?.amount ?? 0,
                )} on Shopping this month — your fastest growing category.`}
              />

              <Insight
                icon={Target}
                tone="success"
                title="Laptop goal is on track"
                body={`At ${formatINR(
                  s.savings,
                )} saved per month you'll reach ${formatINR(
                  state.goals[0]?.target ??
                    60000,
                )} before your deadline.`}
              />

              <Insight
                icon={Lightbulb}
                tone="info"
                title="Save an extra ₹2,000"
                body="Moving two food-delivery orders to home cooking each week frees about ₹2,000 a month toward your emergency fund."
              />

            </div>
          </SectionCard>

          {/* =====================================================
              QUICK ACTIONS
          ===================================================== */}

          <SectionCard
            title="Quick actions"
            description="Jump straight into a task"
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {QUICK_ACTIONS.map(
                ({
                  to,
                  label,
                  icon: Icon,
                }) => (
                  <Link
                    key={to}
                    to={to}
                    className="card-surface card-interactive flex items-center gap-3 p-4 text-sm font-medium"
                  >
                    <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-4.5" />
                    </span>

                    {label}
                  </Link>
                ),
              )}
            </div>
          </SectionCard>

          {/* =====================================================
              REFRESH STATUS
          ===================================================== */}

          {refreshing && (
            <p className="text-center text-xs text-muted-foreground">
              Syncing your latest financial data...
            </p>
          )}

        </div>
      )}
    </AppShell>
  );
}

/* =====================================================
   INSIGHT COMPONENT
===================================================== */

function Insight({
  icon: Icon,
  title,
  body,
  tone,
}: {
  icon: typeof TrendingDown;
  title: string;
  body: string;
  tone: "success" | "warning" | "info";
}) {
  const toneClass = {
    success:
      "bg-success/15 text-success",

    warning:
      "bg-warning/20 text-warning-foreground",

    info:
      "bg-primary/10 text-primary",
  }[tone];

  return (
    <div className="rounded-xl border border-border p-4">
      <span
        className={`grid size-9 place-items-center rounded-lg ${toneClass}`}
      >
        <Icon className="size-4.5" />
      </span>

      <p className="mt-3 font-medium">
        {title}
      </p>

      <p className="mt-1 text-sm text-muted-foreground">
        {body}
      </p>
    </div>
  );
}