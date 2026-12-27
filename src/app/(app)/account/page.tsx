import type { Metadata } from "next";
import { HandleForm } from "@/components/handle-form";
import { requireOnboardedUser } from "@/lib/session";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await requireOnboardedUser("/account");
  return (
    <div className="grid max-w-md gap-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Account</h1>
        <p className="mt-1 text-muted-foreground">
          {user.name} · {user.email}
        </p>
      </div>
      <section className="grid gap-4">
        <div>
          <h2 className="font-medium">LeetCode profile</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Linked to{" "}
            <a
              href={`https://leetcode.com/u/${user.leetcodeUsername}/`}
              target="_blank"
              rel="noreferrer"
              className="text-foreground underline underline-offset-4"
            >
              @{user.leetcodeUsername}
            </a>
            . Look up another username to switch.
          </p>
        </div>
        <HandleForm
          next="/account"
          submitLabel="Link this profile"
          warning="Switching to a different profile removes the solves tracked from the current one."
        />
      </section>
    </div>
  );
}
