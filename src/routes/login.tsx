import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router";

import { useEffect, useState } from "react";

import {
  Mail,
  Lock,
  ArrowRight,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BrandMark } from "@/components/app-shell";

import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      {
        title: "Sign In – SmartSpend",
      },
      {
        name: "description",
        content:
          "Sign in to your SmartSpend account.",
      },
    ],
  }),

  component: LoginPage,
});

/*
 * =========================================================
 * CHECK WHERE THE USER SHOULD GO AFTER AUTHENTICATION
 * =========================================================
 *
 * New user:
 *   /profile-setup
 *
 * Existing user:
 *   /dashboard
 */
async function redirectAfterAuthentication(
  navigate: ReturnType<typeof useNavigate>,
) {
  try {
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

    /*
     * Check whether this user has completed
     * the SmartSpend profile.
     */
    const {
      data: profile,
      error: profileError,
    } = await supabase
      .from("profiles")
      .select(
        "id, onboarding_completed",
      )
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      throw profileError;
    }

    /*
     * No profile OR onboarding not completed
     * means this is a first-time setup.
     */
    if (
      !profile ||
      profile.onboarding_completed !== true
    ) {
      await navigate({
        to: "/profile-setup",
        replace: true,
      });

      return;
    }

    /*
     * Existing user who already completed
     * profile setup.
     */
    await navigate({
      to: "/dashboard",
      replace: true,
    });
  } catch (error) {
    console.error(
      "Authentication redirect error:",
      error,
    );

    toast.error(
      "Unable to load your profile. Please try again.",
    );
  }
}

function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [googleLoading, setGoogleLoading] =
    useState(false);

  /*
   * =========================================================
   * HANDLE EXISTING SESSION / GOOGLE LOGIN
   * =========================================================
   */
  useEffect(() => {
    let mounted = true;

    const handleExistingSession =
      async () => {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (
          session?.user &&
          mounted
        ) {
          await redirectAfterAuthentication(
            navigate,
          );
        }
      };

    handleExistingSession();

    /*
     * Listen for Supabase authentication
     * changes, especially Google OAuth.
     */
    const {
      data: { subscription },
    } =
      supabase.auth.onAuthStateChange(
        (event, session) => {
          console.log(
            "Supabase auth event:",
            event,
          );

          if (
            mounted &&
            session?.user &&
            (event ===
              "SIGNED_IN" ||
              event ===
                "INITIAL_SESSION")
          ) {
            setGoogleLoading(false);
            setLoading(false);

            /*
             * Wait until the current auth
             * event finishes before querying
             * the profiles table.
             */
            setTimeout(() => {
              if (mounted) {
                redirectAfterAuthentication(
                  navigate,
                );
              }
            }, 0);
          }
        },
      );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [navigate]);

  /*
   * =========================================================
   * EMAIL / PASSWORD LOGIN
   * =========================================================
   */
  const handleLogin = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!email || !password) {
      toast.error(
        "Please enter your email and password.",
      );

      return;
    }

    setLoading(true);

    try {
      const {
        error,
      } =
        await supabase.auth.signInWithPassword(
          {
            email: email.trim(),
            password,
          },
        );

      if (error) {
        throw error;
      }

      toast.success(
        "Login successful!",
      );

      /*
       * IMPORTANT:
       * Do NOT directly navigate to Dashboard.
       *
       * First check whether the user
       * completed profile setup.
       */
      await redirectAfterAuthentication(
        navigate,
      );
    } catch (error) {
      console.error(
        "Login error:",
        error,
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to sign in.",
      );
    } finally {
      setLoading(false);
    }
  };

  /*
   * =========================================================
   * GOOGLE LOGIN
   * =========================================================
   */
  const handleGoogleLogin =
    async () => {
      setGoogleLoading(true);

      try {
        /*
         * IMPORTANT:
         * Google returns to Login first.
         *
         * Then the auth-state listener above
         * checks the profiles table and decides
         * between Profile Setup and Dashboard.
         */
        const redirectTo =
          `${window.location.origin}/login`;

        console.log(
          "Starting Google OAuth...",
        );

        console.log(
          "Redirect URL:",
          redirectTo,
        );

        const {
          data,
          error,
        } =
          await supabase.auth.signInWithOAuth(
            {
              provider: "google",

              options: {
                redirectTo,
              },
            },
          );

        if (error) {
          throw error;
        }

        console.log(
          "Google OAuth started:",
          data,
        );
      } catch (error) {
        console.error(
          "Google sign-in failed:",
          error,
        );

        toast.error(
          error instanceof Error
            ? error.message
            : "Unable to sign in with Google.",
        );

        setGoogleLoading(false);
      }
    };

  return (
    <div className="min-h-screen bg-background">

      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
          <BrandMark />
        </div>
      </header>

      <main className="flex min-h-[calc(100vh-73px)] items-center justify-center px-4 py-10">

        <div className="w-full max-w-md">

          <div className="card-surface p-6 sm:p-8">

            <div className="text-center">

              <h1 className="text-2xl font-semibold tracking-tight">
                Welcome back
              </h1>

              <p className="mt-2 text-sm text-muted-foreground">
                Sign in to continue to SmartSpend.
              </p>

            </div>

            <form
              onSubmit={handleLogin}
              className="mt-8 space-y-5"
            >

              {/* EMAIL */}

              <div className="space-y-2">

                <Label htmlFor="email">
                  Email
                </Label>

                <div className="relative">

                  <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) =>
                      setEmail(
                        event.target.value,
                      )
                    }
                    className="pl-10"
                    autoComplete="email"
                    required
                  />

                </div>

              </div>

              {/* PASSWORD */}

              <div className="space-y-2">

                <Label htmlFor="password">
                  Password
                </Label>

                <div className="relative">

                  <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) =>
                      setPassword(
                        event.target.value,
                      )
                    }
                    className="pl-10"
                    autoComplete="current-password"
                    required
                  />

                </div>

              </div>

              {/* LOGIN BUTTON */}

              <Button
                type="submit"
                className="w-full"
                disabled={
                  loading ||
                  googleLoading
                }
              >

                {loading
                  ? "Checking profile..."
                  : "Sign In"}

                {!loading && (
                  <ArrowRight className="size-4" />
                )}

              </Button>

            </form>

            {/* DIVIDER */}

            <div className="my-6 flex items-center gap-3">

              <div className="h-px flex-1 bg-border" />

              <span className="text-xs text-muted-foreground">
                OR
              </span>

              <div className="h-px flex-1 bg-border" />

            </div>

            {/* GOOGLE */}

            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={
                handleGoogleLogin
              }
              disabled={
                loading ||
                googleLoading
              }
            >

              {googleLoading
                ? "Checking account..."
                : "Continue with Google"}

            </Button>

            {/* SIGNUP */}

            <p className="mt-6 text-center text-sm text-muted-foreground">

              Don't have an account?{" "}

              <Link
                to="/signup"
                className="font-medium text-primary hover:underline"
              >
                Create an account
              </Link>

            </p>

            {/* BACK */}

            <div className="mt-4 text-center">

              <Link
                to="/"
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                ← Back to SmartSpend
              </Link>

            </div>

          </div>

        </div>

      </main>

    </div>
  );
}