import { NextResponse } from "next/server";
import { z } from "zod";
import { LeetCodeUnavailableError } from "@/lib/leetcode/mcp-client";
import { getCurrentUser, type CurrentUser } from "@/lib/session";

/** An expected failure. The message is shown to the user. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

type Context<P> = { params: Promise<P> };

/** Wraps a route handler: the returned value becomes JSON, thrown errors become `{ error }`. */
export function route<P = object>(handler: (request: Request, params: P) => Promise<unknown>) {
  return async (request: Request, context: Context<P>): Promise<Response> => {
    try {
      return NextResponse.json((await handler(request, await context.params)) ?? { ok: true });
    } catch (error) {
      if (error instanceof ApiError) {
        return NextResponse.json({ error: error.message, ...error.extra }, { status: error.status });
      }
      if (error instanceof z.ZodError) {
        return NextResponse.json({ error: error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
      }
      if (error instanceof LeetCodeUnavailableError) {
        console.error("[api]", error);
        return NextResponse.json({ error: "LeetCode isn't responding right now. Try again in a minute." }, { status: 502 });
      }
      console.error("[api]", error);
      return NextResponse.json({ error: "Something went wrong on our side. Try again." }, { status: 500 });
    }
  };
}

/** Like `route`, for signed-in users only. */
export function userRoute<P = object>(handler: (request: Request, params: P, user: CurrentUser) => Promise<unknown>) {
  return route<P>(async (request, params) => {
    const user = await getCurrentUser();
    if (!user) throw new ApiError(401, "Sign in to continue.");
    return handler(request, params, user);
  });
}

/** Parses the JSON body; a malformed one reads as empty and fails validation. */
export async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  return schema.parse(await request.json().catch(() => ({})));
}

export function requireLeetCodeHandle(user: CurrentUser) {
  if (!user.leetcodeUsername) throw new ApiError(409, "Link your LeetCode username first.");
}
