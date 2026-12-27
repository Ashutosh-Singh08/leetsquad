import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { HandleForm } from "@/components/handle-form";
import { safeNextPath, withNext } from "@/lib/next-path";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Link LeetCode" };

export default async function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  const next = safeNextPath((await searchParams).next);
  const user = await getCurrentUser();
  if (!user) redirect(withNext("/login", next));
  if (user.leetcodeUsername) redirect(next);

  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Link your LeetCode profile</h1>
        <p className="text-muted-foreground">
          LeetSquad reads your public accepted submissions. It never asks for your LeetCode password.
        </p>
      </div>
      <HandleForm next={next} submitLabel="Yes, that's me" />
    </div>
  );
}
