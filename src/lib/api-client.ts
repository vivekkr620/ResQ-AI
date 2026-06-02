export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

function resolveInput(input: RequestInfo | URL) {
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "");

  if (!baseUrl) {
    return input;
  }

  if (typeof input === "string" && input.startsWith("/")) {
    return `${baseUrl}${input}`;
  }

  if (input instanceof URL && input.pathname.startsWith("/")) {
    return new URL(`${baseUrl}${input.pathname}${input.search}`);
  }

  return input;
}

export async function apiClient<T>(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  const isFormData =
    typeof FormData !== "undefined" && init.body instanceof FormData;

  if (!isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (typeof window !== "undefined" && !headers.has("Authorization")) {
    const raw = window.localStorage.getItem("resq:auth-session:v1");
    if (raw) {
      try {
        const session = JSON.parse(raw) as { token?: string };
        if (session.token) {
          headers.set("Authorization", `Bearer ${session.token}`);
        }
      } catch {
        // Invalid session payload should not block API requests.
      }
    }
  }

  const response = await fetch(resolveInput(input), {
    cache: "no-store",
    credentials: "include",
    ...init,
    headers,
  });

  const payload = await response
    .json()
    .catch(() => ({ message: "Unable to parse server response" }));

  if (!response.ok) {
    throw new ApiError(
      payload?.message || `API request failed with status ${response.status}`,
      response.status,
      payload?.details,
    );
  }

  return payload as T;
}
