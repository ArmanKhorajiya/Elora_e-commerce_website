"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";

export default function LoginForm() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (!result || result.error) {
        setError("Invalid email or password");
        return;
      }

      router.push("/auth-redirect");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError("");
    setGoogleLoading(true);

    try {
      await signIn("google", {
        callbackUrl: "/auth-redirect",
      });
    } catch {
      setError("Google login failed. Please try again.");
      setGoogleLoading(false);
    }
  }

  return (
    <main className="flex min-h-[80vh] items-center justify-center bg-[#FBF9F4] px-4 py-12 text-[#0A1124]">
      <div className="w-full max-w-md">
        <div className="overflow-hidden rounded-2xl border border-[#C5A880]/40 bg-white shadow-[0_20px_60px_rgba(10,17,36,0.10)]">
          <div className="bg-[#0A1124] px-8 py-8 text-center">
            <p className="text-3xl font-semibold tracking-[0.28em] text-[#C5A880]">
              ELORA
            </p>

            <div className="mx-auto mt-4 h-px w-16 bg-[#C5A880]/60" />

            <h1 className="mt-5 text-2xl font-semibold text-[#FBF9F4]">
              Welcome Back
            </h1>

            <p className="mt-2 text-sm text-[#FBF9F4]/65">
              Sign in to continue to your account.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-8">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-[#0A1124]"
              >
                Email Address
              </label>

              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-[#E8E1D5] bg-[#FBF9F4] px-4 py-3 text-sm text-[#0A1124] outline-none transition placeholder:text-[#74716A]/70 focus:border-[#C5A880] focus:ring-2 focus:ring-[#C5A880]/20"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-[#0A1124]"
              >
                Password
              </label>

              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-[#E8E1D5] bg-[#FBF9F4] px-4 py-3 text-sm text-[#0A1124] outline-none transition placeholder:text-[#74716A]/70 focus:border-[#C5A880] focus:ring-2 focus:ring-[#C5A880]/20"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full rounded-lg bg-[#0A1124] px-4 py-3 font-semibold text-[#FBF9F4] transition hover:bg-[#17243D] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E8E1D5]" />
              <span className="text-xs font-medium tracking-wider text-[#74716A]">
                OR
              </span>
              <div className="h-px flex-1 bg-[#E8E1D5]" />
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading || googleLoading}
              className="flex w-full items-center justify-center gap-3 rounded-lg border border-[#E8E1D5] bg-white px-4 py-3 font-medium text-[#0A1124] transition hover:border-[#C5A880] hover:bg-[#FBF9F4] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#E8E1D5] text-sm font-bold">
                G
              </span>

              {googleLoading
                ? "Connecting to Google..."
                : "Continue with Google"}
            </button>

            <p className="pt-2 text-center text-sm text-[#74716A]">
              Don't have an account?{" "}
              <Link
                href="/register"
                className="font-semibold text-[#9B784C] underline decoration-[#C5A880] underline-offset-4 transition hover:text-[#0A1124]"
              >
                Create Account
              </Link>
            </p>
          </form>
        </div>

        <p className="mt-6 text-center text-xs tracking-wide text-[#74716A]">
          ELEVATED STYLE. EVERYDAY ESSENTIALS.
        </p>
      </div>
    </main>
  );
}
