import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LogIn, Sparkle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BrandMark } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/demo")({
  head: () => ({
    meta: [
      { title: "Demo login – SmartSpend" },
      {
        name: "description",
        content: "Enter the SmartSpend demo with realistic sample expenses, budgets and goals.",
      },
      { property: "og:title", content: "Demo login – SmartSpend" },
      {
        property: "og:description",
        content: "Explore SmartSpend instantly with prefilled demo financial data.",
      },
    ],
  }),
  component: DemoLogin,
});

function DemoLogin() {
  const navigate = useNavigate();
  const { updateProfile, resetDemo } = useFinance();
  const [name, setName] = useState("Aarav Sharma");
  const [email, setEmail] = useState("demo@smartspend.app");
  const [loading, setLoading] = useState(false);

  const enter = (fresh: boolean) => {
    setLoading(true);
    // Phase 1 has no backend: this is a short simulated sign-in.
    setTimeout(() => {
      if (fresh) resetDemo();
      updateProfile({ name: name.trim() || "Demo User" });
      toast.success(`Welcome, ${name.trim() || "Demo User"}!`);
      navigate({ to: "/dashboard" });
    }, 500);
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-primary p-10 text-primary-foreground lg:flex">
        <BrandMark className="[&_span:last-child]:text-primary-foreground" />
        <div>
          <h2 className="text-3xl font-semibold tracking-tight text-balance">
            See the impact of a purchase before you make it.
          </h2>
          <p className="mt-4 max-w-md text-primary-foreground/80">
            The demo account is preloaded with a month of expenses, category budgets and two savings
            goals so you can explore every feature immediately.
          </p>
        </div>
        <p className="text-sm text-primary-foreground/70">
          Phase 1 demo · data is stored locally in your browser
        </p>
      </div>

      <div className="flex items-center justify-center px-4 py-16 sm:px-6">
        <div className="w-full max-w-sm">
          <div className="lg:hidden">
            <BrandMark />
          </div>
          <h1 className="mt-8 text-2xl font-semibold tracking-tight lg:mt-0">Enter the demo</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            No password needed — this is a demo environment.
          </p>

          <form
            className="mt-8 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              enter(false);
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="name">Your name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              <LogIn className="size-4" />
              {loading ? "Signing in…" : "Continue to dashboard"}
            </Button>
          </form>

          <Button
            variant="outline"
            className="mt-3 w-full"
            disabled={loading}
            onClick={() => enter(true)}
          >
            <Sparkle className="size-4" />
            Reset and load fresh demo data
          </Button>

          <p className="mt-6 text-xs text-muted-foreground">
            SmartSpend provides budgeting and savings guidance only. It does not offer investment or
            high-risk financial advice.
          </p>
        </div>
      </div>
    </div>
  );
}
