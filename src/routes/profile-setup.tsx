import {
  createFileRoute,
  useNavigate,
} from "@tanstack/react-router";

import { useEffect, useState } from "react";

import {
  User,
  Briefcase,
  Wallet,
  PiggyBank,
} from "lucide-react";

import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { SectionCard } from "@/components/cards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { requireAuth } from "@/lib/auth-guard";
import { supabase } from "@/lib/supabase";

export const Route =
  createFileRoute("/profile-setup")({

    beforeLoad: async () => {
      await requireAuth();
    },

    head: () => ({
      meta: [
        {
          title:
            "Complete Your Profile – SmartSpend",
        },
        {
          name: "description",
          content:
            "Set up your SmartSpend financial profile.",
        },
      ],
    }),

    component: ProfileSetupPage,
  });

function ProfileSetupPage() {
  const navigate = useNavigate();

  const [name, setName] =
    useState("");

  const [profession, setProfession] =
    useState("");

  const [monthlyIncome, setMonthlyIncome] =
    useState("");

  const [savingsTarget, setSavingsTarget] =
    useState("20");

  const [loading, setLoading] =
    useState(false);

  const [checkingProfile, setCheckingProfile] =
    useState(true);

  /*
   * =========================================================
   * LOAD USER
   * =========================================================
   */
  useEffect(() => {
    let mounted = true;

    const loadUser = async () => {
      try {
        const {
          data: { user },
          error: userError,
        } =
          await supabase.auth.getUser();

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

        /*
         * Check whether profile setup was
         * already completed.
         */
        const {
          data: profile,
          error: profileError,
        } =
          await supabase
            .from("profiles")
            .select(
              "name, profession, monthly_income, savings_rate_target, onboarding_completed",
            )
            .eq("id", user.id)
            .maybeSingle();

        if (profileError) {
          throw profileError;
        }

        /*
         * If profile is already completed,
         * don't show setup again.
         */
        if (
          profile?.onboarding_completed === true
        ) {
          await navigate({
            to: "/dashboard",
            replace: true,
          });

          return;
        }

        /*
         * Pre-fill name from Google/Auth metadata.
         */
        const metadataName =
          user.user_metadata?.[
            "full_name"
          ] ??
          user.user_metadata?.[
            "name"
          ] ??
          profile?.name ??
          "";

        if (!mounted) {
          return;
        }

        setName(
          typeof metadataName ===
            "string"
            ? metadataName
            : "",
        );

        /*
         * If a partially completed profile
         * exists, restore its values.
         */
        if (profile) {
          setProfession(
            profile.profession ?? "",
          );

          if (
            profile.monthly_income !==
              null &&
            profile.monthly_income !==
              undefined
          ) {
            setMonthlyIncome(
              String(
                profile.monthly_income,
              ),
            );
          }

          if (
            profile.savings_rate_target !==
              null &&
            profile.savings_rate_target !==
              undefined
          ) {
            setSavingsTarget(
              String(
                profile.savings_rate_target,
              ),
            );
          }
        }
      } catch (error) {
        console.error(
          "Unable to load profile:",
          error,
        );

        toast.error(
          "Unable to load your profile.",
        );
      } finally {
        if (mounted) {
          setCheckingProfile(false);
        }
      }
    };

    loadUser();

    return () => {
      mounted = false;
    };
  }, [navigate]);

  /*
   * =========================================================
   * SAVE PROFILE
   * =========================================================
   */
  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const income =
      Number(monthlyIncome);

    const savings =
      Number(savingsTarget);

    if (!name.trim()) {
      toast.error(
        "Please enter your name.",
      );

      return;
    }

    if (
      !Number.isFinite(income) ||
      income <= 0
    ) {
      toast.error(
        "Please enter a valid monthly income.",
      );

      return;
    }

    if (
      !Number.isFinite(savings) ||
      savings < 0 ||
      savings > 100
    ) {
      toast.error(
        "Savings target must be between 0% and 100%.",
      );

      return;
    }

    setLoading(true);

    try {
      const {
        data: { user },
        error: userError,
      } =
        await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        throw new Error(
          "You are not signed in.",
        );
      }

      /*
       * Save name into Supabase Auth metadata.
       *
       * This allows the Dashboard and other
       * components to access the user's name.
       */
      const {
        error: authUpdateError,
      } =
        await supabase.auth.updateUser({
          data: {
            full_name: name.trim(),
          },
        });

      if (authUpdateError) {
        throw authUpdateError;
      }

      /*
       * Save complete profile into
       * public.profiles.
       */
      const {
        error: profileError,
      } =
        await supabase
          .from("profiles")
          .upsert(
            {
              id: user.id,

              name: name.trim(),

              profession:
                profession.trim() ||
                "Not specified",

              monthly_income:
                income,

              savings_rate_target:
                savings,

              onboarding_completed:
                true,

              updated_at:
                new Date().toISOString(),
            },
            {
              onConflict: "id",
            },
          );

      if (profileError) {
        throw profileError;
      }

      toast.success(
        "Profile completed successfully!",
      );

      /*
       * Only after the profile has been
       * successfully stored do we go to Dashboard.
       */
      await navigate({
        to: "/dashboard",
        replace: true,
      });
    } catch (error) {
      console.error(
        "Profile setup error:",
        error,
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save your profile.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (checkingProfile) {
    return (
      <AppShell
        title="Setting up your profile"
        description="Checking your SmartSpend account..."
      >
        <div className="mx-auto max-w-2xl">
          <SectionCard
            title="Loading profile..."
            description="Please wait a moment."
          >
            <div className="py-10 text-center text-sm text-muted-foreground">
              Loading your profile...
            </div>
          </SectionCard>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Complete your profile"
      description="Tell SmartSpend about yourself so we can personalize your financial dashboard."
    >
      <div className="mx-auto max-w-2xl">

        <SectionCard
          title="Let's personalize SmartSpend"
          description="This information is used to personalize your dashboard, budgets and financial guidance."
        >

          <form
            onSubmit={handleSubmit}
            className="space-y-6"
          >

            {/* NAME */}

            <div className="space-y-2">

              <Label htmlFor="name">
                Full name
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
                  placeholder="Enter your full name"
                  className="pl-10"
                  required
                />

              </div>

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

              <Label htmlFor="monthly-income">
                Monthly income (₹)
              </Label>

              <div className="relative">

                <Wallet className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  id="monthly-income"
                  type="number"
                  min="1"
                  step="0.01"
                  value={monthlyIncome}
                  onChange={(event) =>
                    setMonthlyIncome(
                      event.target.value,
                    )
                  }
                  placeholder="Example: 25000"
                  className="pl-10"
                  required
                />

              </div>

              <p className="text-xs text-muted-foreground">
                Enter your average monthly
                income after taxes or deductions.
              </p>

            </div>

            {/* SAVINGS TARGET */}

            <div className="space-y-2">

              <Label htmlFor="savings-target">
                Savings target (%)
              </Label>

              <div className="relative">

                <PiggyBank className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  id="savings-target"
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={savingsTarget}
                  onChange={(event) =>
                    setSavingsTarget(
                      event.target.value,
                    )
                  }
                  placeholder="20"
                  className="pl-10"
                  required
                />

              </div>

              <p className="text-xs text-muted-foreground">
                Percentage of your income you
                want to save every month.
              </p>

            </div>

            {/* SUBMIT */}

            <Button
              type="submit"
              className="w-full"
              disabled={loading}
            >
              {loading
                ? "Saving profile..."
                : "Save Profile & Continue"}
            </Button>

          </form>

        </SectionCard>

      </div>
    </AppShell>
  );
}