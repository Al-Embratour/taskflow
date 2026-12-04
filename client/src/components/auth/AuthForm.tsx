"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import ErrorAlert from "@/components/ui/ErrorAlert";
import { ApiError, authApi } from "@/lib/api";
import { PASSWORD_MIN_LENGTH } from "@/lib/constants";
import { Eye, EyeOff } from "lucide-react";

const COPY = {
  login: {
    title: "Sign in to Taskflow",
    subtitle: "Pick up where you left off.",
    submit: "Sign in",
    switchText: "New here?",
    switchLink: "Create an account",
    switchHref: "/register",
  },
  register: {
    title: "Create your account",
    subtitle: "Your tasks stay private to you.",
    submit: "Create account",
    switchText: "Already have an account?",
    switchLink: "Sign in",
    switchHref: "/login",
  },
} as const;

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const copy = COPY[mode];
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const username = String(form.get("username") ?? "");
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");

    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      await (mode === "login" ? authApi.login(username, password) : authApi.register(username, email, password));
      router.replace("/");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(err.fields);
      } else setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <h1 className="text-3xl font-bold tracking-tight">{copy.title}</h1>
      <p className="mt-2 text-slate">{copy.subtitle}</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
        <label className="block text-sm font-medium">
          Username
          <input name="username" type="text" required autoComplete="username" minLength={3} maxLength={30}
            aria-invalid={!!fieldErrors.username} className="input mt-1 w-full" />
          {fieldErrors.username && <span role="alert" className="mt-1 block text-sm text-danger">{fieldErrors.username}</span>}
        </label>

        {mode === "register" && (
          <label className="block text-sm font-medium">
            Email
            <input name="email" type="email" required autoComplete="email" maxLength={254}
              aria-invalid={!!fieldErrors.email} className="input mt-1 w-full" />
            {fieldErrors.email && <span role="alert" className="mt-1 block text-sm text-danger">{fieldErrors.email}</span>}
          </label>
        )}


        <label className="block text-sm font-medium">
          Password
          <div className="relative mt-1">
            <input name="password" type={showPassword ? "text" : "password"} required
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              aria-invalid={!!fieldErrors.password} className="input w-full pr-11" />
            <button type="button" onClick={() => setShowPassword((prev) => !prev)}
              className="absolute inset-y-0 right-3 flex items-center text-slate hover:text-accent"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
          {fieldErrors.password ? (
            <span role="alert" className="mt-1 block text-sm text-danger">{fieldErrors.password}</span>
          ) : (
            mode === "register" && (
              <span className="mt-1 block text-sm font-normal text-slate">At least {PASSWORD_MIN_LENGTH} characters.</span>
            )
          )}
        </label>

        <ErrorAlert message={error} />

        <button disabled={busy} className="btn-primary w-full py-2.5">
          {busy ? "Please wait…" : copy.submit}
        </button>
      </form>

      <p className="mt-6 text-sm text-slate">
        {copy.switchText}{" "}
        <Link href={copy.switchHref} className="font-semibold text-accent underline">{copy.switchLink}</Link>
      </p>
    </main>
  );
}
