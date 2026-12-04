import type { User } from "@/types";
import { apiClient } from "./client";

export const authApi = {
  register: (username: string, email: string, password: string) =>
    apiClient.post<{ user: User }>("/auth/register", { username, email, password }).then((r) => r.user),
  login: (username: string, password: string) =>
    apiClient.post<{ user: User }>("/auth/login", { username, password }).then((r) => r.user),
  logout: () => apiClient.post<void>("/auth/logout"),
  me: () => apiClient.get<{ user: User }>("/auth/me").then((r) => r.user),
  updateUsername: (currentPassword: string, newUsername: string) =>
    apiClient.patch<{ user: User }>("/auth/username", { currentPassword, newUsername })
      .then((r) => r.user),

  updatePassword: (currentPassword: string, newPassword: string) =>
    apiClient.patch<{ user: User }>("/auth/password", { currentPassword, newPassword })
      .then((r) => r.user),
};
