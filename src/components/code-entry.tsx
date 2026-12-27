"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CodeEntry() {
  const router = useRouter();
  const [code, setCode] = useState("");
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        router.push(`/join/${code}`);
      }}
    >
      <Input
        value={code}
        onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
        aria-label="Invite code"
        placeholder="Invite code"
        required
        minLength={6}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="h-10 w-32 font-mono placeholder:font-sans"
      />
      <Button type="submit" variant="secondary" size="lg">
        Join
      </Button>
    </form>
  );
}
