"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Field, FormError } from "@/components/field";
import { TimezoneField } from "@/components/timezone-field";
import { Button } from "@/components/ui/button";
import { useBrowserTimezone } from "@/hooks/use-browser";
import { apiFetch, errorMessage } from "@/lib/api-client";

/** Posts to a groups endpoint and opens the squad it returns. */
function useOpenSquad() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(url: string, body: unknown) {
    setPending(true);
    setError(null);
    try {
      const { group } = await apiFetch<{ group: { id: string } }>(url, { method: "POST", body });
      router.push(`/squads/${group.id}`);
      router.refresh();
    } catch (cause) {
      setError(errorMessage(cause));
      setPending(false);
    }
  }
  return { pending, error, submit };
}

export function CreateSquadForm({ timezones }: { timezones: string[] }) {
  const { pending, error, submit } = useOpenSquad();
  const browserTimezone = useBrowserTimezone();
  const [name, setName] = useState("");
  const [timezone, setTimezone] = useState<string | null>(null);

  return (
    <form
      className="grid content-start gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit("/api/groups", { name, timezone: timezone ?? browserTimezone });
      }}
    >
      <Field
        label="Squad name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="FAANG Prep Crew"
        maxLength={50}
        required
        autoComplete="off"
      />
      <TimezoneField timezones={timezones} value={timezone ?? browserTimezone} onChange={setTimezone} />
      <FormError>{error}</FormError>
      <Button type="submit" size="lg" disabled={pending} className="justify-self-start">
        {pending ? "Creating…" : "Create squad"}
      </Button>
    </form>
  );
}

export function JoinSquadForm() {
  const { pending, error, submit } = useOpenSquad();
  const [code, setCode] = useState("");

  return (
    <form
      className="grid content-start gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit("/api/groups/join", { code });
      }}
    >
      <Field
        label="Invite code"
        value={code}
        onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
        className="font-mono tracking-[0.3em] uppercase"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        required
        minLength={6}
        hint="6 letters and numbers, from whoever invited you."
        error={error}
      />
      <Button type="submit" size="lg" variant="secondary" disabled={pending} className="justify-self-start">
        {pending ? "Joining…" : "Join squad"}
      </Button>
    </form>
  );
}

export function JoinButton({ code }: { code: string }) {
  const { pending, error, submit } = useOpenSquad();
  return (
    <div className="grid gap-3">
      <Button size="lg" disabled={pending} onClick={() => submit("/api/groups/join", { code })}>
        {pending ? "Joining…" : "Join squad"}
      </Button>
      <FormError>{error}</FormError>
    </div>
  );
}
