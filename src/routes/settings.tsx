import {
  createFileRoute,
  useNavigate,
} from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  User,
  Mail,
  Briefcase,
  Wallet,
  PiggyBank,
  ShieldCheck,
  RotateCcw,
  LogOut,
  Save,
} from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { SectionCard } from "@/components/cards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { supabase } from "@/lib/supabase";
import { useFinance } from "@/lib/finance/store";
import { requireAuth } from "@/lib/auth-guard";

export const Route = createFileRoute("/settings")({
  beforeLoad: async () => {
    await requireAuth();
  },

  head: () => ({
    meta: [
      {
        title: "Settings – SmartSpend",
      },
      {
        name: "description",
        content:
          "Manage your SmartSpend profile and account preferences.",
      },
    ],
  }),

  component: SettingsPage,
});

function SettingsPage() {
  const navigate = useNavigate();

  const { resetDemo } = useFinance();

  const [userId, setUserId] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [profession, setProfession] = useState("");

  const [income, setIncome] = useState("");
  const [target, setTarget] = useState("20");

  const [loadingProfile, setLoadingProfile] =
    useState(true);

  const [saving, setSaving] = useState(false);

  const [loggingOut, setLoggingOut] =
    useState(false);

  /*
   * Calculate monthly savings automatically.
   *
   * Example:
   * Income = ₹50,000
   * Savings target = 40%
   *
   * Monthly savings = ₹20,000
   */
  const monthlySavings = useMemo(() => {
    const monthlyIncome = Number(income);
    const savingsRate = Number(target);

    if (
      !Number.isFinite(monthlyIncome) ||
      monthlyIncome <= 0
    ) {
      return 0;
    }

    if (
      !Number.isFinite(savingsRate) ||
      savingsRate < 0
    ) {
      return 0;
    }

    return (
      (monthlyIncome * savingsRate) / 100
    );
  }, [income, target]);

  /*
   * Load the authenticated user's profile
   * from Supabase.
   */
  useEffect(() => {
    let mounted = true;

    const loadProfile = async () => {
      try {
        setLoadingProfile(true);

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) {
          throw userError;
        }

        if (!user) {
          await navigate({
            to: "/login",
            replace: true,
          });
          return;
        }

        if (!mounted) return;

        setUserId(user.id);
        setEmail(user.email ?? "");

        /*
         * Get profile information from
         * public.profiles.
         */
        const { data, error } =
          await supabase
            .from("profiles")
            .select(
              "name, profession, monthly_income, savings_rate_target",
            )
            .eq("id", user.id)
            .maybeSingle();

        if (error) {
          throw error;
        }

        /*
         * If a profile exists, load it.
         */
        if (data) {
          setName(data.name ?? "");
          setProfession(
            data.profession ?? "",
          );

          setIncome(
            data.monthly_income != null
              ? String(data.monthly_income)
              : "",
          );

          setTarget(
            data.savings_rate_target != null
              ? String(
                  data.savings_rate_target,
                )
              : "20",
          );
        } else {
          /*
           * If the profile does not exist yet,
           * use the Google account name if available.
           */
          const metadataName =
            user.user_metadata?.[
              "full_name"
            ] ??
            user.user_metadata?.["name"] ??
            "";

          setName(
            typeof metadataName === "string"
              ? metadataName
              : "",
          );

          setProfession("");
          setIncome("");
          setTarget("20");
        }
      } catch (error) {
        console.error(
          "Error loading profile:",
          error,
        );

        toast.error(
          error instanceof Error
            ? error.message
            : "Unable to load your profile.",
        );
      } finally {
        if (mounted) {
          setLoadingProfile(false);
        }
      }
    };

    loadProfile();

    return () => {
      mounted = false;
    };
  }, [navigate]);

  /*
   * Save profile changes to Supabase.
   */
  const handleSave = async () => {
    const monthlyIncome = Number(income);
    const savingsRate = Number(target);

    if (!name.trim()) {
      toast.error(
        "Please enter your name.",
      );
      return;
    }

    if (
      !Number.isFinite(monthlyIncome) ||
      monthlyIncome <= 0
    ) {
      toast.error(
        "Please enter a valid monthly income.",
      );
      return;
    }

    if (
      !Number.isFinite(savingsRate) ||
      savingsRate < 0 ||
      savingsRate > 100
    ) {
      toast.error(
        "Savings rate must be between 0% and 100%.",
      );
      return;
    }

    if (!userId) {
      toast.error(
        "User session not found.",
      );
      return;
    }

    setSaving(true);

    try {
      const { error } =
        await supabase
          .from("profiles")
          .upsert(
            {
              id: userId,
              name: name.trim(),
              profession:
                profession.trim() ||
                "Not specified",
              monthly_income:
                monthlyIncome,
              savings_rate_target:
                savingsRate,
              onboarding_completed: true,
              updated_at:
                new Date().toISOString(),
            },
            {
              onConflict: "id",
            },
          );

      if (error) {
        throw error;
      }

      toast.success(
        "Profile updated successfully.",
      );
    } catch (error) {
      console.error(
        "Profile save error:",
        error,
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  /*
   * Reset demo data.
   */
  const handleResetDemo = () => {
    resetDemo();

    toast.success(
      "Demo data has been reset.",
    );
  };

  /*
   * Logout.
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
        "You have been logged out.",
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
          : "Unable to logout.",
      );
    } finally {
      setLoggingOut(false);
    }
  };

  /*
   * Show loading state while profile is
   * being loaded.
   */
  if (loadingProfile) {
    return (
      <AppShell
        title="Settings"
        description="Your profile and account preferences"
      >
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard
              title="Profile"
              description="Loading your profile..."
            >
              <div className="space-y-5 animate-pulse">
                <div className="h-10 rounded-lg bg-muted" />
                <div className="h-10 rounded-lg bg-muted" />
                <div className="h-10 rounded-lg bg-muted" />
                <div className="h-10 rounded-lg bg-muted" />
              </div>
            </SectionCard>

            <SectionCard
              title="Account"
              description="Loading account information..."
            >
              <div className="h-24 animate-pulse rounded-xl bg-muted" />
            </SectionCard>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Settings"
      description="Your profile and account preferences"
    >
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-6 lg:grid-cols-2">

          {/* ========================= */}
          {/* PROFILE */}
          {/* ========================= */}

          <SectionCard
            title="Profile"
            description="Your information entered during onboarding"
          >
            <div className="space-y-5">

              {/* NAME */}

              <div className="space-y-2">
                <Label htmlFor="name">
                  Name
                </Label>

                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    id="name"
                    value={name}
                    onChange={(event) =>
                      setName(
                        event.target.value,
                      )
                    }
                    placeholder="Enter your name"
                    className="pl-10"
                  />
                </div>
              </div>

              {/* EMAIL */}

              <div className="space-y-2">
                <Label htmlFor="email">
                  Email
                </Label>

                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    id="email"
                    value={email}
                    disabled
                    className="bg-muted pl-10"
                  />
                </div>

                <p className="text-xs text-muted-foreground">
                  Email is managed by
                  Supabase Authentication.
                </p>
              </div>

              {/* PROFESSION */}

              <div className="space-y-2">
                <Label htmlFor="profession">
                  Profession
                </Label>

                <div className="relative">
                  <Briefcase className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    id="profession"
                    value={profession}
                    onChange={(event) =>
                      setProfession(
                        event.target.value,
                      )
                    }
                    placeholder="Student, Employee, Freelancer..."
                    className="pl-10"
                  />
                </div>
              </div>

              {/* MONTHLY INCOME */}

              <div className="space-y-2">
                <Label htmlFor="income">
                  Monthly income (₹)
                </Label>

                <div className="relative">
                  <Wallet className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    id="income"
                    type="number"
                    min="1"
                    step="0.01"
                    value={income}
                    onChange={(event) =>
                      setIncome(
                        event.target.value,
                      )
                    }
                    placeholder="Example: 50000"
                    className="pl-10"
                  />
                </div>
              </div>

              {/* SAVINGS RATE */}

              <div className="space-y-2">
                <Label htmlFor="target">
                  Savings rate target (%)
                </Label>

                <div className="relative">
                  <PiggyBank className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    id="target"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={target}
                    onChange={(event) =>
                      setTarget(
                        event.target.value,
                      )
                    }
                    placeholder="20"
                    className="pl-10"
                  />
                </div>

                <p className="text-xs text-muted-foreground">
                  Percentage of your monthly
                  income that you want to save.
                </p>

                {/* ========================= */}
                {/* CALCULATED SAVINGS */}
                {/* ========================= */}

                <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4">
                  <div className="flex items-center justify-between gap-4">

                    <div>
                      <p className="text-sm font-medium">
                        Monthly savings
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Based on your income and
                        savings target
                      </p>
                    </div>

                    <p className="text-xl font-semibold text-primary">
                      ₹
                      {monthlySavings.toLocaleString(
                        "en-IN",
                      )}
                    </p>
                  </div>

                  <p className="mt-3 text-xs text-muted-foreground">
                    ₹
                    {Number(
                      income || 0,
                    ).toLocaleString(
                      "en-IN",
                    )}
                    {" × "}
                    {Number(target || 0)}%
                    {" = "}
                    ₹
                    {monthlySavings.toLocaleString(
                      "en-IN",
                    )}
                    {" per month"}
                  </p>
                </div>
              </div>

              {/* SAVE BUTTON */}

              <Button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="w-full sm:w-auto"
              >
                <Save className="size-4" />

                {saving
                  ? "Saving..."
                  : "Save changes"}
              </Button>
            </div>
          </SectionCard>

          {/* ========================= */}
          {/* RIGHT SIDE */}
          {/* ========================= */}

          <div className="space-y-6">

            {/* DEMO DATA */}

            <SectionCard
              title="Demo data"
              description="Sample data stored in this browser"
            >
              <div className="space-y-4">

                <p className="text-sm text-muted-foreground">
                  Reset sample expenses,
                  budgets and goals used by
                  the demo.
                </p>

                <Button
                  type="button"
                  variant="outline"
                  onClick={
                    handleResetDemo
                  }
                >
                  <RotateCcw className="size-4" />

                  Reset sample data
                </Button>
              </div>
            </SectionCard>

            {/* SECURITY */}

            <SectionCard
              title="Security"
              description="Manage your SmartSpend account"
            >
              <div className="space-y-5">

                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" />

                  <div>
                    <p className="text-sm font-medium">
                      Your account is
                      protected by
                      Supabase Authentication.
                    </p>

                    <p className="mt-1 text-sm text-muted-foreground">
                      You can securely sign
                      out of your SmartSpend
                      account from here.
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={
                    handleLogout
                  }
                  disabled={loggingOut}
                >
                  <LogOut className="size-4" />

                  {loggingOut
                    ? "Logging out..."
                    : "Logout"}
                </Button>
              </div>
            </SectionCard>

            {/* SAVINGS SUMMARY */}

            <SectionCard
              title="Savings summary"
              description="Your personalized monthly savings plan"
            >
              <div className="grid gap-4 sm:grid-cols-2">

                <div className="rounded-xl border p-4">
                  <p className="text-sm text-muted-foreground">
                    Monthly income
                  </p>

                  <p className="mt-1 text-2xl font-semibold">
                    ₹
                    {Number(
                      income || 0,
                    ).toLocaleString(
                      "en-IN",
                    )}
                  </p>
                </div>

                <div className="rounded-xl border p-4">
                  <p className="text-sm text-muted-foreground">
                    Target savings
                  </p>

                  <p className="mt-1 text-2xl font-semibold text-primary">
                    ₹
                    {monthlySavings.toLocaleString(
                      "en-IN",
                    )}
                  </p>
                </div>

              </div>

              <div className="mt-4 rounded-xl bg-muted/50 p-4">
                <p className="text-sm">
                  You are targeting{" "}
                  <strong>
                    {Number(target || 0)}%
                  </strong>{" "}
                  of your monthly income for
                  savings.
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  SmartSpend can use this
                  target when giving you
                  budgeting and savings
                  recommendations.
                </p>
              </div>
            </SectionCard>

            {/* SCOPE */}

            <SectionCard
              title="Scope and safety"
              description="What SmartSpend does and doesn't do"
            >
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" />

                <p className="text-sm text-muted-foreground">
                  SmartSpend provides
                  budgeting and savings
                  guidance based on the
                  financial information you
                  enter. It does not provide
                  investment, lending or other
                  high-risk financial advice.
                </p>
              </div>
            </SectionCard>

          </div>
        </div>
      </div>
    </AppShell>
  );
}