"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Field, FormError } from "@/components/field";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/user-avatar";
import { apiFetch, errorMessage } from "@/lib/api-client";
import type { LeetCodeProfile } from "@/lib/leetcode/normalize";

type Props = {
  next: string;
  submitLabel: string;
  /** Shown before confirming, e.g. what switching handles does to existing data. */
  warning?: string;
};

/** Two steps: look the username up on LeetCode, then confirm the profile that came back. */
export function HandleForm({ next, submitLabel, warning }: Props) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [profile, setProfile] = useState<LeetCodeProfile | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setPending(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setPending(false);
    }
  }

  const verify = () =>
    run(async () => {
      const result = await apiFetch<{ profile: LeetCodeProfile }>("/api/leetcode/verify", {
        method: "POST",
        body: { username },
      });
      setProfile(result.profile);
    });

  const confirm = () =>
    run(async () => {
      await apiFetch("/api/me/leetcode", { method: "PUT", body: { username: profile!.username } });
      toast.success(`Linked to ${profile!.username}`);
      setProfile(null);
      setUsername("");
      router.push(next);
      router.refresh();
    });

  if (profile) {
    return (
      <div className="grid gap-4">
        <div className="flex items-center gap-4 rounded-lg border bg-card p-4">
          <UserAvatar name={profile.realName ?? profile.username} src={profile.avatarUrl} size="lg" />
          <div className="min-w-0">
            <p className="truncate font-medium">{profile.realName ?? profile.username}</p>
            <p className="truncate text-sm text-muted-foreground">
              @{profile.username} · {profile.totalSolved.toLocaleString("en-US")} solved
            </p>
          </div>
        </div>
        {warning && <p className="text-sm text-muted-foreground">{warning}</p>}
        <FormError>{error}</FormError>
        <div className="flex flex-wrap gap-2">
          <Button size="lg" onClick={confirm} disabled={pending}>
            {pending ? "Importing recent solves…" : submitLabel}
          </Button>
          <Button size="lg" variant="ghost" onClick={() => setProfile(null)} disabled={pending}>
            Use another username
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void verify();
      }}
      className="grid gap-4"
    >
      <Field
        label="LeetCode username"
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        required
        hint="Or paste your profile link: leetcode.com/u/username"
        error={error}
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Looking you up…" : "Find my profile"}
      </Button>
    </form>
  );
}
