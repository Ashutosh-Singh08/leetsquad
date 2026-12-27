"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Field, FormError } from "@/components/field";
import { TimezoneField } from "@/components/timezone-field";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { apiFetch, errorMessage } from "@/lib/api-client";

type DetailsProps = { groupId: string; name: string; timezone: string; timezones: string[] };

export function SquadDetailsForm({ groupId, timezones, ...saved }: DetailsProps) {
  const router = useRouter();
  const [name, setName] = useState(saved.name);
  const [timezone, setTimezone] = useState(saved.timezone);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const unchanged = name.trim() === saved.name && timezone === saved.timezone;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await apiFetch(`/api/groups/${groupId}`, { method: "PATCH", body: { name, timezone } });
      toast.success("Changes saved");
      router.refresh();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={save} className="grid gap-4">
      <Field label="Squad name" value={name} onChange={(event) => setName(event.target.value)} maxLength={50} required />
      <TimezoneField timezones={timezones} value={timezone} onChange={setTimezone} />
      <FormError>{error}</FormError>
      <Button type="submit" disabled={pending || unchanged} className="justify-self-start">
        {pending ? "Saving…" : "Save changes"}
      </Button>
    </form>
  );
}

type ConfirmProps = {
  trigger: string;
  title: string;
  description: string;
  action: string;
  variant?: "destructive" | "secondary";
  size?: "sm" | "default";
  className?: string;
  onConfirm: () => Promise<void>;
};

function ConfirmButton({ trigger, title, description, action, variant = "secondary", size, className, onConfirm }: ConfirmProps) {
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    try {
      await onConfirm();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant={variant} size={size} disabled={pending} className={className}>
          {trigger}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant={variant === "destructive" ? "destructive" : "default"} onClick={confirm}>
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function RegenerateCodeButton({ groupId }: { groupId: string }) {
  const router = useRouter();
  return (
    <ConfirmButton
      className="mt-4"
      trigger="Replace code"
      title="Replace the invite code?"
      description="The current code and link stop working. Existing members stay in the squad."
      action="Replace code"
      onConfirm={async () => {
        await apiFetch(`/api/groups/${groupId}/invite-code`, { method: "POST" });
        toast.success("New invite code created");
        router.refresh();
      }}
    />
  );
}

export function RemoveMemberButton({ groupId, userId, name }: { groupId: string; userId: string; name: string }) {
  const router = useRouter();
  return (
    <ConfirmButton
      size="sm"
      trigger="Remove"
      title={`Remove ${name}?`}
      description="They disappear from the leaderboard. They can rejoin with the invite code unless you replace it."
      action="Remove"
      onConfirm={async () => {
        await apiFetch(`/api/groups/${groupId}/members/${userId}`, { method: "DELETE" });
        toast.success(`${name} was removed`);
        router.refresh();
      }}
    />
  );
}

export function LeaveSquadButton({ groupId, userId, consequence }: { groupId: string; userId: string; consequence: string }) {
  const router = useRouter();
  return (
    <ConfirmButton
      trigger="Leave squad"
      title="Leave this squad?"
      description={consequence}
      action="Leave squad"
      onConfirm={async () => {
        await apiFetch(`/api/groups/${groupId}/members/${userId}`, { method: "DELETE" });
        router.push("/squads");
        router.refresh();
      }}
    />
  );
}

export function DeleteSquadButton({ groupId, name }: { groupId: string; name: string }) {
  const router = useRouter();
  return (
    <ConfirmButton
      variant="destructive"
      trigger="Delete squad"
      title={`Delete ${name}?`}
      description="The squad and its leaderboard are gone for everyone. This can't be undone."
      action="Delete squad"
      onConfirm={async () => {
        await apiFetch(`/api/groups/${groupId}`, { method: "DELETE" });
        router.push("/squads");
        router.refresh();
      }}
    />
  );
}
