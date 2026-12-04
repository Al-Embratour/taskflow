"use client";

import { useCurrentUser } from "@/hooks/useCurrentUser";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ApiError, authApi } from "@/lib/api";
import ErrorAlert from "@/components/ui/ErrorAlert";
import { PASSWORD_MIN_LENGTH } from "@/lib/constants";

export default function SettingsPage() {
    const { user, signOut, refreshUser } = useCurrentUser();
    const [usernameBusy, setUsernameBusy] = useState(false);
    const [usernameError, setUsernameError] = useState<string | null>(null);
    const [usernameSuccess, setUsernameSuccess] = useState<string | null>(null);
    const [usernameFieldErrors, setUsernameFieldErrors] = useState<Record<string, string>>({});

    const [passwordBusy, setPasswordBusy] = useState(false);
    const [passwordError, setPasswordError] = useState<string | null>(null);
    const [passwordSuccess, setPasswordSuccess] = useState(false);
    const [passwordFieldErrors, setPasswordFieldErrors] = useState<Record<string, string>>({});

    async function handleUsernameUpdate(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const currentForm = event.currentTarget;
        const form = new FormData(currentForm);
        const currentPassword = String(form.get("currentPassword") ?? "");
        const newUsername = String(form.get("newUsername") ?? "");

        setUsernameBusy(true);
        setUsernameError(null);
        setUsernameSuccess(null);
        setUsernameFieldErrors({});

        try {
            await authApi.updateUsername(currentPassword, newUsername);
            await refreshUser();

            setUsernameSuccess("Username updated successfully.");
            currentForm.reset();
        } catch (err) {
            if (err instanceof ApiError) {
                setUsernameError(err.message);
                setUsernameFieldErrors(err.fields);
            } else {
                setUsernameError("Something went wrong. Please try again.");
            }
        } finally {
            setUsernameBusy(false);
        }
    }

    async function handlePasswordUpdate(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const currentForm = event.currentTarget;
        const form = new FormData(currentForm);

        const currentPassword = String(form.get("currentPassword") ?? "");
        const newPassword = String(form.get("newPassword") ?? "");
        const confirmPassword = String(form.get("confirmPassword") ?? "");

        setPasswordBusy(true);
        setPasswordError(null);
        setPasswordSuccess(false);
        setPasswordFieldErrors({});

        if (newPassword !== confirmPassword) {
            setPasswordFieldErrors({
                confirmPassword: "Passwords do not match.",
            });
            setPasswordBusy(false);
            return;
        }

        try {
            await authApi.updatePassword(currentPassword, newPassword);

            setPasswordSuccess(true);
            currentForm.reset();
        } catch (err) {
            if (err instanceof ApiError) {
                setPasswordError(err.message);
                setPasswordFieldErrors(err.fields);
            } else {
                setPasswordError("Something went wrong. Please try again.");
            }
        } finally {
            setPasswordBusy(false);
        }
    }

    if (!user) {
        return (
            <main className="mx-auto max-w-3xl px-6 py-10">
                <p className="text-slate">Loading settings...</p>
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-3xl space-y-8 px-6 py-10">
            <nav className="flex items-center justify-between">
                <Link href="/" className="text-lg font-bold tracking-tight">
                    Taskflow
                </Link>

                <div className="flex items-center gap-3 text-sm">
                    <span className="text-slate">{user.username.toUpperCase()}</span>

                    <button onClick={signOut} className="btn-secondary px-3 py-1.5">
                        Sign out
                    </button>
                </div>
            </nav>

            <header>
                <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                <p className="mt-2 text-slate">
                    Manage your profile and account security.
                </p>
            </header>

            <section className="border-border space-y-4 rounded-xl border p-6">
                <div>
                    <h2 className="text-xl font-semibold">Profile</h2>
                    <p className="mt-1 text-sm text-slate">
                        Manage your public account information.
                    </p>
                </div>

                <div>
                    <label className="block text-sm font-medium">Email</label>
                    <p className="mt-1 text-sm text-slate">{user.email}</p>
                </div>

                <form onSubmit={handleUsernameUpdate} className="space-y-4">
                    <div>
                        <label htmlFor="newUsername" className="block text-sm font-medium">
                            New username
                        </label>
                        <input
                            id="newUsername"
                            name="newUsername"
                            type="text"
                            required
                            minLength={3}
                            maxLength={30}
                            autoComplete="username"
                            className="input mt-1 w-full"
                        />
                        {usernameFieldErrors.newUsername && (
                            <p role="alert" className="mt-1 text-sm text-danger">
                                {usernameFieldErrors.newUsername}
                            </p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="currentPassword" className="block text-sm font-medium">
                            Current password
                        </label>
                        <input
                            id="currentPassword"
                            name="currentPassword"
                            type="password"
                            required
                            autoComplete="current-password"
                            className="input mt-1 w-full"
                        />
                        {usernameFieldErrors.currentPassword && (
                            <p role="alert" className="mt-1 text-sm text-danger">
                                {usernameFieldErrors.currentPassword}
                            </p>
                        )}
                    </div>

                    <ErrorAlert message={usernameError} />

                    {usernameSuccess && (
                        <p role="status" className="text-sm text-green-600">
                            {usernameSuccess}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={usernameBusy}
                        className="btn-primary px-4 py-2"
                    >

                        {usernameBusy ? "Updating..." : "Update username"}
                    </button>
                </form>
            </section>

            <section className="border-border space-y-4 rounded-xl border p-6">
                <div>
                    <h2 className="text-xl font-semibold">Security</h2>
                    <p className="mt-1 text-sm text-slate">
                        Update your account password.
                    </p>
                </div>

                <form onSubmit={handlePasswordUpdate} className="space-y-4">
                    <div>
                        <label htmlFor="passwordCurrentPassword" className="block text-sm font-medium">
                            Current password
                        </label>
                        <input
                            id="passwordCurrentPassword"
                            name="currentPassword"
                            type="password"
                            required
                            autoComplete="current-password"
                            className="input mt-1 w-full"
                        />
                        {passwordFieldErrors.currentPassword && (
                            <p role="alert" className="mt-1 text-sm text-danger">
                                {passwordFieldErrors.currentPassword}
                            </p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="newPassword" className="block text-sm font-medium">
                            New password
                        </label>
                        <input
                            id="newPassword"
                            name="newPassword"
                            type="password"
                            required
                            minLength={PASSWORD_MIN_LENGTH}
                            autoComplete="new-password"
                            className="input mt-1 w-full"
                        />
                        {passwordFieldErrors.newPassword ? (
                            <p role="alert" className="mt-1 text-sm text-danger">
                                {passwordFieldErrors.newPassword}
                            </p>
                        ) : (
                            <p className="mt-1 text-sm text-slate">
                                At least {PASSWORD_MIN_LENGTH} characters.
                            </p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="confirmPassword" className="block text-sm font-medium">
                            Confirm new password
                        </label>
                        <input
                            id="confirmPassword"
                            name="confirmPassword"
                            type="password"
                            required
                            autoComplete="new-password"
                            className="input mt-1 w-full"
                        />
                        {passwordFieldErrors.confirmPassword && (
                            <p role="alert" className="mt-1 text-sm text-danger">
                                {passwordFieldErrors.confirmPassword}
                            </p>
                        )}
                    </div>

                    <ErrorAlert message={passwordError} />

                    {passwordSuccess && (
                        <div className="space-y-3">
                            <p role="status" className="text-sm text-green-600">
                                Password changed successfully. All sessions have been signed out.
                            </p>

                            <button
                                type="button"
                                onClick={signOut}
                                className="btn-primary px-4 py-2"
                            >
                                Sign in again
                            </button>
                        </div>
                    )}

                    {!passwordSuccess && (
                        <button
                            type="submit"
                            disabled={passwordBusy}
                            className="btn-primary px-4 py-2"
                        >
                            {passwordBusy ? "Updating..." : "Update password"}
                        </button>
                    )}

                </form>

            </section>

        </main>
    );
}