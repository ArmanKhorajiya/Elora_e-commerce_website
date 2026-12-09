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
    <main className="flex min-h-[calc(100svh-90px)] items-center justify-center bg-[#FBF9F4] px-4 py-10 text-[#0A1124]">
      <div className="my-auto w-full max-w-5xl overflow-hidden rounded-3xl border border-[#C5A880]/35 bg-white shadow-[0_25px_80px_rgba(10,17,36,0.12)]">
        <div className="grid md:grid-cols-2">
          {/* Brand Section */}
          <section className="relative flex min-h-65 flex-col justify-between overflow-hidden bg-[#0A1124] p-8 text-[#FBF9F4] sm:p-10 md:min-h-155 md:p-12">
            <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-[#C5A880]/20" />
            <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full border border-[#C5A880]/20" />
            <div className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full border border-[#C5A880]/20" />

            <div className="relative z-10">
              <Link
                href="/"
                className="inline-block text-3xl font-semibold tracking-[0.3em] text-[#C5A880] transition hover:text-[#E0C9A5]"
              >
                ELORA
              </Link>

              <div className="mt-5 h-px w-16 bg-[#C5A880]" />
            </div>

            <div className="relative z-10 my-10">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-[#C5A880]">
                Welcome to ELORA
              </p>

              <h1 className="max-w-sm text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                Timeless style.
                <span className="mt-2 block font-normal text-[#C5A880]">
                  Effortless living.
                </span>
              </h1>

              <p className="mt-6 max-w-sm text-sm leading-7 text-[#FBF9F4]/65">
                Discover thoughtfully selected essentials and enjoy a seamless
                shopping experience, made around you.
              </p>
            </div>

            <p className="relative z-10 text-[10px] font-medium uppercase tracking-[0.25em] text-[#FBF9F4]/45">
              Elevated style. Everyday essentials.
            </p>
          </section>

          {/* Login Form */}
          <section className="flex items-center justify-center px-6 py-10 sm:px-10 md:px-12">
            <div className="w-full max-w-md">
              <div className="mb-8">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#9B784C]">
                  Your account
                </p>

                <h2 className="text-3xl font-semibold tracking-tight text-[#0A1124]">
                  Welcome Back
                </h2>

                <p className="mt-2 text-sm leading-6 text-[#74716A]">
                  Sign in to continue to your ELORA account.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-semibold text-[#0A1124]"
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
                    className="w-full rounded-xl border border-[#E8E1D5] bg-[#FBF9F4] px-4 py-3.5 text-sm text-[#0A1124] outline-none transition placeholder:text-[#74716A]/65 focus:border-[#C5A880] focus:ring-4 focus:ring-[#C5A880]/15"
                  />
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="block text-sm font-semibold text-[#0A1124]"
                    >
                      Password
                    </label>
                  </div>

                  <input
                    id="password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-[#E8E1D5] bg-[#FBF9F4] px-4 py-3.5 text-sm text-[#0A1124] outline-none transition placeholder:text-[#74716A]/65 focus:border-[#C5A880] focus:ring-4 focus:ring-[#C5A880]/15"
                  />
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || googleLoading}
                  className="w-full rounded-xl bg-[#0A1124] px-4 py-3.5 text-sm font-semibold tracking-wide text-[#FBF9F4] shadow-lg shadow-[#0A1124]/10 transition hover:bg-[#17243D] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Signing in..." : "Sign In"}
                </button>

                <div className="flex items-center gap-4 py-1">
                  <div className="h-px flex-1 bg-[#E8E1D5]" />
                  <span className="text-[10px] font-semibold tracking-[0.2em] text-[#9A9489]">
                    OR
                  </span>
                  <div className="h-px flex-1 bg-[#E8E1D5]" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loading || googleLoading}
                  className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#E8E1D5] bg-white px-4 py-3.5 text-sm font-semibold text-[#0A1124] transition hover:border-[#C5A880] hover:bg-[#FBF9F4] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#E8E1D5] text-sm font-bold">
                    G
                  </span>

                  {googleLoading
                    ? "Connecting to Google..."
                    : "Continue with Google"}
                </button>

                <p className="pt-3 text-center text-sm text-[#74716A]">
                  Don&apos;t have an account?{" "}
                  <Link
                    href="/register"
                    className="font-semibold text-[#9B784C] underline decoration-[#C5A880] underline-offset-4 transition hover:text-[#0A1124]"
                  >
                    Create Account
                  </Link>
                </p>
              </form>

              <div className="mt-8 flex items-center justify-center gap-2 text-[10px] font-medium uppercase tracking-[0.18em] text-[#A29B90]">
                <span className="h-px w-6 bg-[#C5A880]/60" />
                Secure account access
                <span className="h-px w-6 bg-[#C5A880]/60" />
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
