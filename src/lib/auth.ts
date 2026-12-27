import "server-only";
import { compare } from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider, { type GoogleProfile } from "next-auth/providers/google";
import { db } from "@/lib/db";
import { allowRequest } from "@/lib/rate-limit";

declare module "next-auth" {
  interface Session {
    user: { id: string };
  }
}

const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env;
export const googleEnabled = Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET);

// Compared against when the email is unknown, so response time doesn't reveal which emails exist.
const DUMMY_HASH = "$2b$12$nNVTMP2XD0SOtsPptvI.5uDvEouTHAeYuF8WYrwTQavF4VlhZY3Ri";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login", error: "/login" },
  providers: [
    CredentialsProvider({
      name: "Email",
      credentials: { email: { type: "email" }, password: { type: "password" } },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;
        if (!email || !password) return null;
        if (!allowRequest(`login:${email}`, 10, 5 * 60_000)) return null;

        const user = await db.user.findUnique({ where: { email } });
        const matches = await compare(password, user?.passwordHash ?? DUMMY_HASH);
        return user && matches ? { id: user.id } : null;
      },
    }),
    ...(googleEnabled
      ? [GoogleProvider({ clientId: GOOGLE_CLIENT_ID!, clientSecret: GOOGLE_CLIENT_SECRET! })]
      : []),
  ],
  callbacks: {
    async signIn({ account, profile, user }) {
      if (account?.provider !== "google") return true;

      const google = profile as GoogleProfile;
      if (!google.email_verified) return false;
      const existing = await db.user.findUnique({ where: { googleId: google.sub } });
      if (existing) {
        user.id = existing.id;
        return true;
      }
      // Password sign-up doesn't prove who owns the email, so accounts are never merged by email.
      const email = google.email.toLowerCase();
      if (await db.user.findUnique({ where: { email } })) return "/login?error=EmailInUse";
      const created = await db.user.create({
        data: { googleId: google.sub, email, name: google.name || email.split("@")[0], avatarUrl: google.picture },
      });
      user.id = created.id;
      return true;
    },
    jwt({ token, user }) {
      if (user) token.sub = user.id;
      return token;
    },
    session({ session, token }) {
      session.user = { id: token.sub ?? "" };
      return session;
    },
  },
};
