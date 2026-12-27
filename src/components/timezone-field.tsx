"use client";

import { useId } from "react";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { formatTimezone } from "@/lib/format";

type Props = { timezones: string[]; value: string; onChange: (timezone: string) => void };

export function TimezoneField({ timezones, value, onChange }: Props) {
  const id = useId();
  // Browsers and servers can know the same zone by different names (Asia/Calcutta, Asia/Kolkata).
  const options = timezones.includes(value) ? timezones : [value, ...timezones];
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>Timezone</Label>
      <NativeSelect
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={`${id}-hint`}
        className="w-full"
      >
        {options.map((tz) => (
          <NativeSelectOption key={tz} value={tz}>
            {formatTimezone(tz)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <p id={`${id}-hint`} className="text-sm text-muted-foreground">
        The leaderboard resets at midnight here.
      </p>
    </div>
  );
}
