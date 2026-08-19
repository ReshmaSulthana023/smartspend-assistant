import { redirect } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";

export async function requireAuth() {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    console.error("Supabase session error:", error);

    throw redirect({
      to: "/login",
    });
  }

  if (!session?.user) {
    throw redirect({
      to: "/login",
    });
  }

  return session.user;
}