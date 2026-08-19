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
      { title: "Sign In – SmartSpend" },
      {
        name: "description",
        content: "Sign in to your SmartSpend account.",
      },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] =
    useState(false);

  /*
   * IMPORTANT:
   * Handle the session returned from Google OAuth.
   */
  useEffect(() => {
    let mounted = true;

    const handleExistingSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user && mounted) {
        await navigate({
          to: "/dashboard",
          replace: true,
        });
      }
    };

    handleExistingSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log(
          "Supabase auth event:",
          event,
        );

        if (
          mounted &&
          session?.user &&
          (event === "SIGNED_IN" ||
            event === "INITIAL_SESSION")
        ) {
          setGoogleLoading(false);
          setLoading(false);

          await navigate({
            to: "/dashboard",
            replace: true,
          });
        }
      },
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [navigate]);

  /*
   * Email/password login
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
      const { error } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (error) {
        throw error;
      }

      toast.success("Welcome back!");

      await navigate({
        to: "/dashboard",
        replace: true,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to sign in.";

      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  /*
   * Google OAuth login
   */
  const handleGoogleLogin = async () => {
    setGoogleLoading(true);

    try {
      const redirectTo =
        `${window.location.origin}/dashboard`;

      console.log(
        "Starting Google OAuth...",
      );

      console.log(
        "Redirect URL:",
        redirectTo,
      );

      const { data, error } =
        await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo,
          },
        });

      if (error) {
        console.error(
          "Google OAuth error:",
          error,
        );

        throw error;
      }

      console.log(
        "Google OAuth started:",
        data,
      );

      /*
       * Supabase will redirect the browser
       * to Google automatically.
       */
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
                      setEmail(event.target.value)
                    }
                    className="pl-10"
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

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
                      setPassword(event.target.value)
                    }
                    className="pl-10"
                    autoComplete="current-password"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={
                  loading || googleLoading
                }
              >
                {loading
                  ? "Signing in..."
                  : "Sign In"}

                {!loading && (
                  <ArrowRight className="size-4" />
                )}
              </Button>
            </form>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />

              <span className="text-xs text-muted-foreground">
                OR
              </span>

              <div className="h-px flex-1 bg-border" />
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleGoogleLogin}
              disabled={
                loading || googleLoading
              }
            >
              {googleLoading
                ? "Connecting..."
                : "Continue with Google"}
            </Button>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Don't have an account?{" "}
              <Link
                to="/signup"
                className="font-medium text-primary hover:underline"
              >
                Create an account
              </Link>
            </p>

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