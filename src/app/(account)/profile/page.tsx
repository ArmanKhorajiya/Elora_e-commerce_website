"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

interface Profile {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  createdAt: string;
  hasPassword: boolean;
}

export default function ProfilePage() {
  const { status, update } = useSession();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [showChangePassword, setShowChangePassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);

  const fetchProfile = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load your profile.");
      }

      setProfile(data.user);
      setName(data.user.name);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load your profile.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (status === "authenticated") {
        void fetchProfile();
      } else if (status === "unauthenticated") {
        setLoading(false);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [status, fetchProfile]);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();

    if (trimmedName.length < 2 || trimmedName.length > 50) {
      setError("Name must contain between 2 and 50 characters.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch("/api/auth/me", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: trimmedName }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update your profile.");
      }

      setProfile((previous) =>
        previous ? { ...previous, ...data.user } : data.user,
      );
      setName(data.user.name);
      setEditing(false);
      setMessage("Your profile has been updated successfully.");

      await update({ name: data.user.name });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update your profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (newPassword.length < 8) {
      setError("New password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    try {
      setPasswordSaving(true);

      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to change your password.");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowChangePassword(false);
      setMessage("Your password has been changed successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to change your password.",
      );
    } finally {
      setPasswordSaving(false);
    }
  }

  const initials =
    profile?.name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "U";

  if (status === "loading" || (status === "authenticated" && loading)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-950 text-gray-400">
        Loading your profile...
      </main>
    );
  }

  if (status === "unauthenticated") {
    return (
      <main className="flex min-h-[80vh] flex-col items-center justify-center bg-gray-950 px-6 text-center text-white">
        <h1 className="text-2xl font-bold">Login Required</h1>
        <p className="mt-2 text-gray-400">Please login to view your profile.</p>
        <Link
          href="/login"
          className="mt-6 rounded-lg bg-white px-6 py-3 font-semibold text-gray-900 transition hover:bg-gray-200"
        >
          Login
        </Link>
      </main>
    );
  }

  if (error && !profile) {
    return (
      <main className="flex min-h-[80vh] flex-col items-center justify-center bg-gray-950 px-6 text-center text-white">
        <p className="text-red-400">{error}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setError("");
            void fetchProfile();
          }}
          className="mt-5 rounded-lg bg-white px-5 py-2.5 font-semibold text-gray-900 hover:bg-gray-200"
        >
          Try Again
        </button>
      </main>
    );
  }

  if (!profile) return null;

  return (
    <main className="min-h-screen bg-gray-950 px-4 pt-0 pb-10 text-white sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link
          href={profile.role === "admin" ? "/admin" : "/products"}
          className="inline-flex text-sm text-gray-400 transition hover:text-white"
        >
          ← Back
        </Link>

        <div className="mb-8 mt-7">
          <h1 className="text-3xl font-bold">My Profile</h1>
          <p className="mt-2 text-gray-400">
            View and manage your account information.
          </p>
        </div>

        {message && (
          <div className="mb-5 rounded-lg border border-green-800 bg-green-950/30 px-4 py-3 text-sm text-green-400">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-lg border border-red-800 bg-red-950/30 px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-gray-800 bg-gray-900">
          <div className="flex flex-col items-center gap-4 border-b border-gray-800 px-6 py-8 sm:flex-row sm:px-8">
            <div className="flex h-20 w-20 items-center justify-center rounded-full border border-gray-700 bg-gray-800 text-2xl font-bold text-white">
              {initials}
            </div>

            <div className="text-center sm:text-left">
              <h2 className="text-xl font-semibold">{profile.name}</h2>
              <p className="mt-1 text-sm text-gray-400">{profile.email}</p>
              <span className="mt-3 inline-block rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-semibold capitalize text-indigo-400">
                {profile.role} Account
              </span>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-semibold">Personal Information</h3>

              {!editing && (
                <button
                  type="button"
                  onClick={() => {
                    setName(profile.name);
                    setError("");
                    setMessage("");
                    setEditing(true);
                  }}
                  className="rounded-lg border border-gray-700 px-4 py-2 text-sm font-medium text-gray-200 transition hover:border-gray-500 hover:bg-gray-800"
                >
                  Edit Name
                </button>
              )}
            </div>

            {editing ? (
              <form onSubmit={handleSave} className="space-y-5">
                <div>
                  <label
                    htmlFor="profile-name"
                    className="mb-2 block text-sm font-medium text-gray-300"
                  >
                    Full Name
                  </label>

                  <input
                    id="profile-name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    minLength={2}
                    maxLength={50}
                    required
                    autoComplete="name"
                    className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white outline-none transition focus:border-indigo-500"
                  />
                  <p className="mt-2 text-xs text-gray-500">
                    Enter between 2 and 50 characters.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setName(profile.name);
                      setEditing(false);
                      setError("");
                    }}
                    className="rounded-lg border border-gray-700 px-5 py-2.5 text-sm font-semibold text-gray-300 transition hover:bg-gray-800"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-5">
                <div>
                  <p className="text-sm text-gray-500">Full Name</p>
                  <p className="mt-1 font-medium">{profile.name}</p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Email Address</p>
                  <p className="mt-1 break-all font-medium">{profile.email}</p>
                  <p className="mt-1 text-xs text-gray-500">
                    Email address cannot be changed here.
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Account Type</p>
                  <p className="mt-1 font-medium capitalize">{profile.role}</p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Member Since</p>
                  <p className="mt-1 font-medium">
                    {new Date(profile.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                </div>
              </div>
            )}
          </div>

          {profile.hasPassword && (
            <div className="border-t border-gray-800 p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold">Password & Security</h3>
                  <p className="mt-1 text-sm text-gray-400">
                    Update the password used to sign in to your account.
                  </p>
                </div>

                {!showChangePassword && (
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setMessage("");
                      setShowChangePassword(true);
                    }}
                    className="rounded-lg border border-gray-700 px-4 py-2 text-sm font-medium text-gray-200 transition hover:border-gray-500 hover:bg-gray-800"
                  >
                    Change Password
                  </button>
                )}
              </div>

              {showChangePassword && (
                <form
                  onSubmit={handleChangePassword}
                  className="mt-6 space-y-5"
                >
                  <div>
                    <label
                      htmlFor="current-password"
                      className="mb-2 block text-sm font-medium text-gray-300"
                    >
                      Current Password
                    </label>
                    <input
                      id="current-password"
                      type="password"
                      value={currentPassword}
                      onChange={(event) =>
                        setCurrentPassword(event.target.value)
                      }
                      required
                      autoComplete="current-password"
                      className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white outline-none transition focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="new-password"
                      className="mb-2 block text-sm font-medium text-gray-300"
                    >
                      New Password
                    </label>
                    <input
                      id="new-password"
                      type="password"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      minLength={8}
                      maxLength={72}
                      required
                      autoComplete="new-password"
                      className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white outline-none transition focus:border-indigo-500"
                    />
                    <p className="mt-2 text-xs text-gray-500">
                      Use at least 8 characters.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-new-password"
                      className="mb-2 block text-sm font-medium text-gray-300"
                    >
                      Confirm New Password
                    </label>
                    <input
                      id="confirm-new-password"
                      type="password"
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      minLength={8}
                      maxLength={72}
                      required
                      autoComplete="new-password"
                      className="w-full rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-white outline-none transition focus:border-indigo-500"
                    />
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={passwordSaving}
                      className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {passwordSaving ? "Changing..." : "Update Password"}
                    </button>

                    <button
                      type="button"
                      disabled={passwordSaving}
                      onClick={() => {
                        setCurrentPassword("");
                        setNewPassword("");
                        setConfirmPassword("");
                        setShowChangePassword(false);
                        setError("");
                      }}
                      className="rounded-lg border border-gray-700 px-5 py-2.5 text-sm font-semibold text-gray-300 transition hover:bg-gray-800"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
