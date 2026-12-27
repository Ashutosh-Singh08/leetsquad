"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Field, FormError } from "@/components/field";
import { Button } from "@/components/ui/button";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { withNext } from "@/lib/next-path";

type Props = { mode: "login" | "signup"; next: string; googleEnabled: boolean; initialError?: string | null };

export function AuthForm({ mode, next, googleEnabled, initialError = null }: Props) {
  const router = useRouter();
  const [error, setError] = useState(initialError);
  const [pending, setPending] = useState(false);
  const isSignup = mode === "signup";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { name, email, password } = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setPending(true);
    setError(null);
    try {
      if (isSignup) await apiFetch("/api/auth/register", { method: "POST", body: { name, email, password } });
      const result = await signIn("credentials", { email, password, redirect: false });
      if (!result?.ok) throw new Error("That email and password don't match. Check both and try again.");
      router.push(next);
      router.refresh();
    } catch (cause) {
      setError(errorMessage(cause));
      setPending(false);
    }
  }

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">{isSignup ? "Create your account" : "Sign in"}</h1>

      {googleEnabled && (
        <>
          <Button variant="outline" size="lg" onClick={() => signIn("google", { callbackUrl: next })}>
            Continue with Google
          </Button>
          <div className="flex items-center gap-3 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
            or use your email
          </div>
        </>
      )}

      <form onSubmit={submit} className="grid gap-4">
        {isSignup && (
          <Field label="Name" name="name" autoComplete="name" required maxLength={50} hint="Your squad sees this on the leaderboard." />
        )}
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete={isSignup ? "new-password" : "current-password"}
          required
          minLength={isSignup ? 8 : undefined}
          hint={isSignup ? "At least 8 characters." : undefined}
        />
        <FormError>{error}</FormError>
        <Button type="submit" size="lg" disabled={pending}>
          {isSignup ? (pending ? "Creating account…" : "Create account") : pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="text-sm text-muted-foreground">
        {isSignup ? "Already have an account? " : "New to LeetSquad? "}
        <Link
          href={withNext(isSignup ? "/login" : "/signup", next)}
          className="text-foreground underline underline-offset-4 hover:text-primary"
        >
          {isSignup ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
