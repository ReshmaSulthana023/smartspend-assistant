import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  Bot,
  FlaskConical,
  ShieldCheck,
  Target,
  TrendingUp,
} from "lucide-react";

import { BrandMark } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/finance/format";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      {
        title:
          "SmartSpend – Make smarter financial decisions before you spend",
      },
      {
        name: "description",
        content:
          "SmartSpend analyzes your spending, savings, and goals to help you understand the impact of your next financial decision.",
      },
      {
        property: "og:title",
        content:
          "SmartSpend – AI Financial Decision Assistant",
      },
      {
        property: "og:description",
        content:
          "See the impact of a purchase on your balance, savings and goals before you buy.",
      },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  {
    icon: BarChart3,
    title: "Spending clarity",
    body: "Every rupee grouped by category, with budgets that warn you before you overspend.",
  },
  {
    icon: Target,
    title: "Goal tracking",
    body: "Know exactly how much to set aside each month to hit a laptop or emergency fund.",
  },
  {
    icon: Bot,
    title: "AI advisor",
    body: "Ask plain questions and get a recommendation, the reason, the impact and a next step.",
  },
  {
    icon: FlaskConical,
    title: "What-if simulator",
    body: "Compare before and after for any planned purchase in a single tap.",
  },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <BrandMark />

          <div className="flex items-center gap-2">
            {/* Demo does not require authentication */}
            <Button asChild variant="ghost">
              <Link to="/demo">Try Demo</Link>
            </Button>

            {/* Get Started requires authentication */}
            <Button asChild>
              <Link to="/login">Get Started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
                <ShieldCheck className="size-3.5" />
                Personal finance, made clearer
              </span>

              <h1 className="mt-5 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
                Make smarter financial decisions before you spend.
              </h1>

              <p className="mt-5 max-w-xl text-lg text-muted-foreground">
                SmartSpend analyzes your spending, savings, and goals to help
                you understand the impact of your next financial decision.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                {/* Get Started → Login */}
                <Button asChild size="lg">
                  <Link to="/login">
                    Get Started
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>

                {/* Demo remains public */}
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                >
                  <Link to="/demo">Try Demo</Link>
                </Button>
              </div>

              <p className="mt-4 text-xs text-muted-foreground">
                Sign in to create your personalized SmartSpend account.
                Or try the demo without signing up.
              </p>
            </div>

            {/* Dashboard Preview */}
            <div className="card-surface p-6">
              <p className="text-sm font-medium text-muted-foreground">
                This month
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  {
                    label: "Income",
                    value: formatINR(50000),
                    tone: "text-foreground",
                  },
                  {
                    label: "Expenses",
                    value: formatINR(21500),
                    tone: "text-destructive",
                  },
                  {
                    label: "Balance",
                    value: formatINR(28500),
                    tone: "text-success",
                  },
                  {
                    label: "Health score",
                    value: "82 / 100",
                    tone: "text-primary",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl bg-surface p-4"
                  >
                    <p className="text-xs text-muted-foreground">
                      {item.label}
                    </p>

                    <p
                      className={`mt-1 text-xl font-semibold tabular-nums ${item.tone}`}
                    >
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-start gap-3 rounded-xl border border-border p-4">
                <TrendingUp className="mt-0.5 size-4 shrink-0 text-success" />

                <p className="text-sm text-muted-foreground">
                  A{" "}
                  <strong className="text-foreground">
                    {formatINR(20000)}
                  </strong>{" "}
                  phone would cut your savings to{" "}
                  {formatINR(8500)} and delay your laptop goal by 2
                  months.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="border-t border-border bg-surface">
          <div className="mx-auto grid max-w-6xl gap-5 px-4 py-16 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
            {FEATURES.map(
              ({ icon: Icon, title, body }) => (
                <div
                  key={title}
                  className="card-surface card-interactive p-5"
                >
                  <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5" />
                  </span>

                  <h2 className="mt-4 font-semibold">
                    {title}
                  </h2>

                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {body}
                  </p>
                </div>
              ),
            )}
          </div>
        </section>

        {/* Demo Section */}
        <section className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Try it with realistic demo data
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            Explore a full month of expenses, budgets and goals — then
            simulate a purchase and see what changes.
          </p>

          <Button
            asChild
            size="lg"
            className="mt-7"
          >
            <Link to="/demo">
              Launch the demo
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="mx-auto max-w-6xl px-4 text-sm text-muted-foreground sm:px-6">
          SmartSpend · Budgeting and savings guidance only — not
          investment advice.
        </div>
      </footer>
    </div>
  );
}