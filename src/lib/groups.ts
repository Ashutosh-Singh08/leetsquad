import "server-only";
import { randomInt } from "node:crypto";
import { cache } from "react";
import { Prisma } from "@/generated/prisma/client";
import { ApiError } from "@/lib/api";
import { db, type Tx } from "@/lib/db";

export const MAX_MEMBERS = 50;

// No 0/O or 1/I/L, so codes survive being read out loud.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generateInviteCode(): string {
  return Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
}

export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

/** Runs `write` with fresh codes until one isn't taken. */
async function withInviteCode<T>(write: (inviteCode: string) => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await write(generateInviteCode());
    } catch (error) {
      if (!isUniqueViolation(error) || attempt === 5) throw error;
    }
  }
}

export function createGroup(userId: string, input: { name: string; timezone: string }) {
  return withInviteCode((inviteCode) =>
    db.group.create({
      data: { ...input, inviteCode, members: { create: { userId, role: "OWNER" } } },
    }),
  );
}

export function regenerateInviteCode(groupId: string) {
  return withInviteCode((inviteCode) => db.group.update({ where: { id: groupId }, data: { inviteCode } }));
}

/** Serialises membership changes, so counts and ownership can't race. */
async function lockGroup(tx: Tx, groupId: string) {
  await tx.$queryRaw`SELECT 1 FROM "Group" WHERE "id" = ${groupId} FOR UPDATE`;
}

/** Joining a group twice is fine and changes nothing. */
export async function joinGroup(userId: string, inviteCode: string) {
  const group = await db.group.findUnique({ where: { inviteCode } });
  if (!group) throw new ApiError(404, "No squad uses that code. Check it with whoever invited you.");

  await db.$transaction(async (tx) => {
    await lockGroup(tx, group.id);
    const members = await tx.groupMember.findMany({ where: { groupId: group.id }, select: { userId: true } });
    if (members.length === 0) throw new ApiError(404, "That squad no longer exists.");
    if (members.some((member) => member.userId === userId)) return;
    if (members.length >= MAX_MEMBERS) throw new ApiError(409, `This squad is full (${MAX_MEMBERS} members).`);
    await tx.groupMember.create({ data: { userId, groupId: group.id } });
  });
  return group;
}

/** Leaving passes ownership to the longest-standing member; the last one out deletes the group. */
export async function removeMember(groupId: string, userId: string) {
  await db.$transaction(async (tx) => {
    await lockGroup(tx, groupId);
    const members = await tx.groupMember.findMany({ where: { groupId }, orderBy: { joinedAt: "asc" } });
    const leaving = members.find((member) => member.userId === userId);
    if (!leaving) throw new ApiError(404, "That person isn't in this squad.");

    const [heir] = members.filter((member) => member !== leaving);
    if (!heir) {
      await tx.group.delete({ where: { id: groupId } });
      return;
    }
    await tx.groupMember.delete({ where: { id: leaving.id } });
    if (leaving.role === "OWNER") {
      await tx.groupMember.update({ where: { id: heir.id }, data: { role: "OWNER" } });
    }
  });
}

/** The group with its members, or null when the user isn't one of them. */
export const getGroupForMember = cache(async (groupId: string, userId: string) => {
  const group = await db.group.findFirst({
    where: { id: groupId, members: { some: { userId } } },
    include: {
      members: {
        orderBy: { joinedAt: "asc" },
        select: {
          userId: true,
          role: true,
          joinedAt: true,
          user: {
            select: {
              name: true,
              avatarUrl: true,
              leetcodeUsername: true,
              lastSyncedAt: true,
              lastSyncError: true,
            },
          },
        },
      },
    },
  });
  if (!group) return null;
  return { ...group, myRole: group.members.find((member) => member.userId === userId)!.role };
});

export type GroupWithMembers = NonNullable<Awaited<ReturnType<typeof getGroupForMember>>>;

export async function requireMembership(groupId: string, userId: string): Promise<GroupWithMembers> {
  const group = await getGroupForMember(groupId, userId);
  if (!group) throw new ApiError(404, "Squad not found.");
  return group;
}

export async function requireOwnership(groupId: string, userId: string): Promise<GroupWithMembers> {
  const group = await requireMembership(groupId, userId);
  if (group.myRole !== "OWNER") throw new ApiError(403, "Only the squad owner can do that.");
  return group;
}

export const listGroups = cache(async (userId: string) => {
  const memberships = await db.groupMember.findMany({
    where: { userId },
    orderBy: { joinedAt: "asc" },
    select: { group: { select: { id: true, name: true, timezone: true, _count: { select: { members: true } } } } },
  });
  return memberships.map(({ group: { _count, ...group } }) => ({ ...group, memberCount: _count.members }));
});

export type GroupSummary = Awaited<ReturnType<typeof listGroups>>[number];
