import { hash } from "bcryptjs";
import { ApiError, readBody, route } from "@/lib/api";
import { db } from "@/lib/db";
import { isUniqueViolation } from "@/lib/groups";
import { registerSchema } from "@/lib/schemas";

export const POST = route(async (request) => {
  const { name, email, password } = await readBody(request, registerSchema);
  try {
    const user = await db.user.create({
      data: { name, email, passwordHash: await hash(password, 12) },
      select: { id: true },
    });
    return { id: user.id };
  } catch (error) {
    if (isUniqueViolation(error)) throw new ApiError(409, "An account with this email already exists. Sign in instead.");
    throw error;
  }
});
