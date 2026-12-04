// The single place that talks to the backend. Every request goes through `request`, so the
// URL prefix, headers, cookie handling and error format are defined once.

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number, // 0 means the server could not be reached
    public readonly fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
}

async function request<T>(path: string, { method = "GET", body }: RequestOptions = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: "same-origin", // sends the HttpOnly login cookie
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest", // required by the server's CSRF protection
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }

  if (response.status === 204) return undefined as T;
  const data: { error?: string; fields?: Record<string, string> } | null = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(data?.error ?? "Something went wrong", response.status, data?.fields);
  return data as T;
}

export const apiClient = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: "POST", body }),
  patch: <T>(path: string, body: unknown) => request<T>(path, { method: "PATCH", body }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
