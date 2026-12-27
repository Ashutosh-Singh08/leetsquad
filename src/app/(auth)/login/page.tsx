import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { googleEnabled } from "@/lib/auth";
import { safeNextPath } from "@/lib/next-path";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  EmailInUse: "You already have an account with this email. Sign in with your password.",
  AccessDenied: "Google didn't confirm your email address, so we couldn't sign you in.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next: rawNext, error } = await searchParams;
  const next = safeNextPath(rawNext);
  if (await getCurrentUser()) redirect(next);
  return (
    <AuthForm
      mode="login"
      next={next}
      googleEnabled={googleEnabled}
      initialError={typeof error === "string" ? (ERRORS[error] ?? "Sign-in didn't work. Try again.") : null}
    />
  );
}
