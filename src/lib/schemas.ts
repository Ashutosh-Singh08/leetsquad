import { z } from "zod";
import { LEETCODE_USERNAME } from "@/lib/leetcode/username";
import { isValidTimezone } from "@/lib/time";

export const registerSchema = z.object({
  name: z.string({ error: "Enter your name." }).trim().min(1, "Enter your name.").max(50, "Keep your name under 50 characters."),
  email: z.string({ error: "Enter your email." }).trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address.")),
  password: z
    .string({ error: "Choose a password." })
    .min(8, "Use at least 8 characters for your password.")
    // bcrypt ignores everything past 72 bytes.
    .refine((value) => new TextEncoder().encode(value).length <= 72, "Use a password under 72 characters."),
});

export const handleSchema = z.object({
  username: z
    .string({ error: "Enter your LeetCode username." })
    .trim()
    // People often paste their profile link.
    .transform((value) => value.replace(/^(https?:\/\/)?(www\.)?leetcode\.com\/(u\/)?/i, "").replace(/\/.*$/, ""))
    .pipe(z.string().regex(LEETCODE_USERNAME, "LeetCode usernames use only letters, numbers, _ and -.")),
});

const groupName = z
  .string({ error: "Name your squad." })
  .trim()
  .min(1, "Name your squad.")
  .max(50, "Keep the name under 50 characters.");
const timezone = z.string({ error: "Pick a timezone." }).refine(isValidTimezone, "Pick a timezone from the list.");

export const createGroupSchema = z.object({ name: groupName, timezone: timezone.default("UTC") });
export const updateGroupSchema = z
  .object({ name: groupName.optional(), timezone: timezone.optional() })
  .refine((value) => value.name !== undefined || value.timezone !== undefined, "Nothing to update.");

export const INVITE_CODE = /^[A-Z0-9]{6}$/;

export const joinGroupSchema = z.object({
  code: z
    .string({ error: "Enter an invite code." })
    .trim()
    .toUpperCase()
    .regex(INVITE_CODE, "Invite codes are 6 letters and numbers."),
});
