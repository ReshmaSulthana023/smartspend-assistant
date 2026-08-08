import { createFileRoute } from "@tanstack/react-router";
import { RotateCcw, Save, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { SectionCard } from "@/components/cards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings – SmartSpend" },
      {
        name: "description",
        content: "Update your profile, monthly income and savings target, or reset the demo data.",
      },
      { property: "og:title", content: "Settings – SmartSpend" },
      {
        property: "og:description",
        content: "Manage income, savings target and demo data for SmartSpend.",
      },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { state, updateProfile, resetDemo } = useFinance();
  const [name, setName] = useState(state.profile.name);
  const [income, setIncome] = useState(String(state.profile.monthlyIncome));
  const [target, setTarget] = useState(String(state.profile.savingsRateTarget));

  const save = () => {
    const monthlyIncome = Number(income);
    const savingsRateTarget = Number(target);
    if (!Number.isFinite(monthlyIncome) || monthlyIncome <= 0) {
      toast.error("Enter a monthly income above zero.");
      return;
    }
    updateProfile({ name: name.trim() || "Demo User", monthlyIncome, savingsRateTarget });
    toast.success("Settings saved");
  };

  return (
    <AppShell title="Settings" description="Your profile and demo preferences">
      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard title="Profile" description="Used across your dashboard and advisor">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="income">Monthly income (₹)</Label>
              <Input
                id="income"
                type="number"
                min={0}
                value={income}
                onChange={(e) => setIncome(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="target">Savings rate target (%)</Label>
              <Input
                id="target"
                type="number"
                min={0}
                max={100}
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              />
            </div>
            <Button onClick={save}>
              <Save className="size-4" /> Save changes
            </Button>
          </div>
        </SectionCard>

        <div className="space-y-5">
          <SectionCard title="Demo data" description="Everything is stored in this browser only">
            <p className="text-sm text-muted-foreground">
              Reset to reload the original sample expenses, budgets and goals. This clears any
              changes you made.
            </p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                resetDemo();
                setName("Aarav Sharma");
                setIncome("50000");
                setTarget("40");
                toast.success("Demo data reset");
              }}
            >
              <RotateCcw className="size-4" /> Reset demo data
            </Button>
          </SectionCard>

          <SectionCard title="Scope and safety" description="What SmartSpend does and doesn't do">
            <div className="flex gap-3 text-sm text-muted-foreground">
              <ShieldCheck className="size-5 shrink-0 text-success" />
              <p>
                SmartSpend gives budgeting and savings guidance based on the data you enter. It does
                not provide investment, lending or other high-risk financial advice. Phase 1 runs
                fully in your browser — no accounts, no server storage.
              </p>
            </div>
          </SectionCard>
        </div>
      </div>
    </AppShell>
  );
}
