"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useOrigin } from "@/hooks/use-browser";

function CopyRow({ label, value, large = false }: { label: string; value: string; large?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Your browser blocked copying. Select the text and copy it instead.");
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="flex items-center gap-2 rounded-lg border bg-background py-1.5 pr-1.5 pl-3">
        <span className={large ? "flex-1 font-mono text-xl tracking-[0.25em]" : "min-w-0 flex-1 truncate font-mono text-sm"}>
          {value}
        </span>
        <Button variant="secondary" size="sm" onClick={copy} aria-label={`Copy ${label.toLowerCase()}`}>
          {copied ? <CheckIcon /> : <CopyIcon />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </div>
  );
}

export function InviteDetails({ inviteCode }: { inviteCode: string }) {
  const origin = useOrigin();
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <CopyRow label="Invite code" value={inviteCode} large />
      <CopyRow label="Invite link" value={`${origin}/join/${inviteCode}`} />
    </div>
  );
}
