"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { authApi } from "@/lib/api";
import type { User } from "@/types";

/** Loads the signed-in user and provides a sign-out action. */
export function useCurrentUser() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const refreshUser = useCallback(async () => {
  const currentUser = await authApi.me();
  setUser(currentUser);
}, []);

  useEffect(() => {
    authApi.me().then(setUser).catch(() => router.replace("/login")); // expired or invalid session
  }, [router]);

  const signOut = useCallback(async () => {
    await authApi.logout().catch(() => undefined);
    router.replace("/login");
    router.refresh();
  }, [router]);

  return { user, signOut, refreshUser };
}
