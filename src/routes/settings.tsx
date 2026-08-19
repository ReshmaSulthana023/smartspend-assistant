import {
  createFileRoute,
  useNavigate,
} from "@tanstack/react-router";
import {
  LogOut,
  RotateCcw,
  Save,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { SectionCard } from "@/components/cards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useFinance } from "@/lib/finance/store";
import { requireAuth } from "@/lib/auth-guard";
import { supabase } from "@/lib/supabase";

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
          "Update your profile, monthly income and savings target, or manage your SmartSpend account.",
      },
      {
        property: "og:title",
        content: "Settings – SmartSpend",
      },
      {
        property: "og:description",
        content:
          "Manage your SmartSpend profile and account settings.",
      },
    ],
  }),

  component: SettingsPage,
});

function SettingsPage() {
  const navigate = useNavigate();

  const {
    state,
    updateProfile,
    resetDemo,
  } = useFinance();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const [income, setIncome] = useState(
    String(state.profile.monthlyIncome),
  );

  const [target, setTarget] = useState(
    String(state.profile.savingsRateTarget),
  );

  const [loadingProfile, setLoadingProfile] =
    useState(true);

  const [saving, setSaving] = useState(false);

  const [loggingOut, setLoggingOut] =
    useState(false);

  /*
   * Load the currently authenticated user's
   * name and email from Supabase.
   */
  useEffect(() => {
    const loadUserProfile = async () => {
      setLoadingProfile(true);

      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();

        if (error) {
          throw error;
        }

        if (!user) {
          await navigate({
            to: "/login",
          });

          return;
        }

        const fullName =
          user.user_metadata?.["full_name"] ||
user.user_metadata?.["name"] ||
          user.email?.split("@")[0] ||
          "SmartSpend User";

        setName(fullName);
        setEmail(user.email || "");
      } catch (error) {
        console.error(
          "Unable to load user profile:",
          error,
        );

        toast.error(
          "Unable to load your profile.",
        );
      } finally {
        setLoadingProfile(false);
      }
    };

    loadUserProfile();
  }, [navigate]);

  /*
   * Save profile information.
   *
   * Name is saved to Supabase Auth metadata.
   * Income and savings target are still saved
   * to the existing FinanceProvider for now.
   */
  const save = async () => {
    const monthlyIncome = Number(income);
    const savingsRateTarget = Number(target);

    if (!name.trim()) {
      toast.error("Please enter your name.");
      return;
    }
    

    if (
      !Number.isFinite(monthlyIncome) ||
      monthlyIncome < 0
    ) {
      toast.error(
        "Enter a valid monthly income.",
      );
      return;
    }

    if (
      !Number.isFinite(savingsRateTarget) ||
      savingsRateTarget < 0 ||
      savingsRateTarget > 100
    ) {
      toast.error(
        "Savings target must be between 0 and 100.",
      );
      return;
    }

    setSaving(true);

    try {
      /*
       * Update the user's name in Supabase Auth.
       */
      const { error: authError } =
        await supabase.auth.updateUser({
          data: {
            full_name: name.trim(),
          },
        });

      if (authError) {
        throw authError;
      }

      /*
       * Keep existing local financial settings
       * working until we connect the profiles
       * table to Supabase.
       */
      updateProfile({
        name: name.trim(),
        monthlyIncome,
        savingsRateTarget,
      });

      toast.success(
        "Profile updated successfully.",
      );
    } catch (error) {
      console.error(
        "Profile update error:",
        error,
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update your profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  /*
   * Logout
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
        "Logged out successfully",
      );

      await navigate({
        to: "/login",
      });
    } catch (error) {
      console.error(
        "Logout error:",
        error,
      );

      toast.error(
        "Unable to log out. Please try again.",
      );

      setLoggingOut(false);
    }
  };

  return (
    <AppShell
      title="Settings"
      description="Your profile and account preferences"
    >
      <div className="grid gap-5 lg:grid-cols-2">
        {/* ========================= */}
        {/* PROFILE */}
        {/* ========================= */}

        <SectionCard
          title="Profile"
          description="Used across your dashboard and advisor"
        >
          <div className="space-y-4">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">
                Name
              </Label>

              <Input
                id="name"
                value={name}
                onChange={(e) =>
                  setName(e.target.value)
                }
                placeholder="Your name"
                disabled={loadingProfile}
              />
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">
                Email
              </Label>

              <Input
                id="email"
                type="email"
                value={email}
                disabled
              />
            </div>

            {/* Monthly Income */}
            <div className="space-y-2">
              <Label htmlFor="income">
                Monthly income (₹)
              </Label>

              <Input
                id="income"
                type="number"
                min={0}
                value={income}
                onChange={(e) =>
                  setIncome(e.target.value)
                }
              />
            </div>

            {/* Savings Target */}
            <div className="space-y-2">
              <Label htmlFor="target">
                Savings rate target (%)
              </Label>

              <Input
                id="target"
                type="number"
                min={0}
                max={100}
                value={target}
                onChange={(e) =>
                  setTarget(e.target.value)
                }
              />
            </div>

            {/* Save */}
            <Button
              onClick={save}
              disabled={
                loadingProfile || saving
              }
            >
              <Save className="size-4" />

              {saving
                ? "Saving..."
                : "Save changes"}
            </Button>
          </div>
        </SectionCard>

        <div className="space-y-5">
          {/* ========================= */}
          {/* DEMO DATA */}
          {/* ========================= */}

          <SectionCard
            title="Demo data"
            description="Currently stored in this browser"
          >
            <p className="text-sm text-muted-foreground">
              Reset to reload the original
              sample expenses, budgets and goals.
              This clears changes made to the
              current demo data.
            </p>

            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                resetDemo();

                /*
                 * Reset only the local demo
                 * financial state.
                 *
                 * We intentionally do NOT reset
                 * the Supabase Auth user's name.
                 */
                setIncome("50000");
                setTarget("40");

                toast.success(
                  "Demo data reset",
                );
              }}
            >
              <RotateCcw className="size-4" />
              Reset demo data
            </Button>
          </SectionCard>

          {/* ========================= */}
          {/* SECURITY */}
          {/* ========================= */}

          <SectionCard
            title="Security"
            description="Manage your SmartSpend account"
          >
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" />

              <div>
                <p className="text-sm font-medium">
                  Your account is protected by
                  Supabase Authentication.
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  You can securely sign out of
                  your SmartSpend account from
                  here.
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              className="mt-5"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              <LogOut className="size-4" />

              {loggingOut
                ? "Logging out..."
                : "Logout"}
            </Button>
          </SectionCard>

          {/* ========================= */}
          {/* SCOPE AND SAFETY */}
          {/* ========================= */}

          <SectionCard
            title="Scope and safety"
            description="What SmartSpend does and doesn't do"
          >
            <div className="flex gap-3 text-sm text-muted-foreground">
              <ShieldCheck className="size-5 shrink-0 text-success" />

              <p>
                SmartSpend gives budgeting and
                savings guidance based on the data
                you enter. It does not provide
                investment, lending or other
                high-risk financial advice.
              </p>
            </div>
          </SectionCard>
        </div>
      </div>
    </AppShell>
  );
}