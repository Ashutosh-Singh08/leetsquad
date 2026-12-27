"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckIcon, ChevronsUpDownIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { GroupSummary } from "@/lib/groups";

export function GroupSwitcher({ groups }: { groups: GroupSummary[] }) {
  const { id } = useParams<{ id?: string }>();
  if (groups.length === 0) return null;
  const current = groups.find((group) => group.id === id);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="min-w-0 shrink justify-start px-2">
          <span className="truncate">{current?.name ?? "Your squads"}</span>
          <ChevronsUpDownIcon className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        {groups.map((group) => (
          <DropdownMenuItem key={group.id} asChild className="py-2">
            <Link href={`/squads/${group.id}`} aria-current={group.id === id ? "page" : undefined}>
              <span className="flex-1 truncate">{group.name}</span>
              {group.id === id && <CheckIcon className="text-primary" />}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="py-2">
          <Link href="/squads">
            <PlusIcon />
            Create or join a squad
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
