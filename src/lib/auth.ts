import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";

import connectDB from "@/lib/mongodb";
import { getClientIp, loginRateLimit } from "@/lib/auth/rate-limit";
import { isPasswordWithinLimit, verifyPassword } from "@/lib/auth/password";
import User from "@/models/User";

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,

  session: {
    strategy: "jwt",
  },

  pages: {
    signIn: "/login",
  },

  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
    }),

    Credentials({
      name: "Credentials",

      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },

      async authorize(credentials, request) {
        const rateLimit = await loginRateLimit.limit(
          getClientIp(request.headers),
        );

        if (!rateLimit.success) {
          return null;
        }

        const email = credentials?.email;
        const password = credentials?.password;

        if (
          typeof email !== "string" ||
          typeof password !== "string" ||
          !email.trim() ||
          !password ||
          !isPasswordWithinLimit(password)
        ) {
          return null;
        }

        await connectDB();

        const user = await User.findOne({
          email: email.trim().toLowerCase(),
        }).select("+password");

        if (!user || !user.password) {
          return null;
        }

        const isValid = await verifyPassword(password, user.password);

        if (!isValid) {
          return null;
        }

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],

  callbacks: {
    async signIn({ account, user, profile }) {
      if (account?.provider !== "google") {
        return true;
      }

      if (!user.email || profile?.email_verified !== true) {
        return false;
      }

      await connectDB();

      const email = user.email.trim().toLowerCase();

      let dbUser = await User.findOne({ email });

      if (!dbUser) {
        dbUser = await User.create({
          name: user.name || "Google User",
          email,
          role: "user",
        });
      }

      return true;
    },

    async jwt({ token, user }) {
      if (user?.email) {
        await connectDB();

        const dbUser = await User.findOne({
          email: user.email.trim().toLowerCase(),
        }).select("_id role");

        if (dbUser) {
          token.sub = dbUser._id.toString();

          (token as typeof token & { role?: "user" | "admin" }).role =
            dbUser.role;
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        const sessionUser = session.user as typeof session.user & {
          id?: string;
          role?: "user" | "admin";
        };

        if (token.sub) {
          sessionUser.id = token.sub;
        }

        const role = (token as typeof token & { role?: "user" | "admin" }).role;

        if (role) {
          sessionUser.role = role;
        }
      }

      return session;
    },
  },
});
