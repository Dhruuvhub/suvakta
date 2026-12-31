/**
 * API client with automatic JWT token management and refresh.
 */

const TOKEN_KEY = "suvakta_access_token";
export const SESSION_ENDED = "suvakta:session-ended";

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearStoredToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

type FetchOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  responseType?: "page";
};

let refreshInFlight:
  { token: string; promise: Promise<string | null> } | undefined;
function refreshAccessToken(token: string): Promise<string | null> {
  // A page can load a member profile, ranking and activity in parallel.
  // Share one refresh so a slower response cannot undo a newer session.
  if (refreshInFlight?.token === token) return refreshInFlight.promise;
  const promise = renewSession(token).finally(() => {
    if (refreshInFlight?.promise === promise) refreshInFlight = undefined;
  });
  refreshInFlight = { token, promise };
  return promise;
}

async function renewSession(token: string): Promise<string | null> {
  try {
    const res = await fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "include",
    });
    if (res.status === 401 && getStoredToken() === token) {
      clearStoredToken();
      window.dispatchEvent(new Event(SESSION_ENDED));
    }
    if (!res.ok) return null;
    const data = await res.json();
    if (data.accessToken && getStoredToken() === token) {
      setStoredToken(data.accessToken);
      return data.accessToken;
    }
    return null;
  } catch {
    return null;
  }
}

async function request<T = unknown>(
  url: string,
  options: FetchOptions = {},
): Promise<T> {
  const { body, headers: customHeaders, responseType, ...rest } = options;
  const payload = body instanceof Blob ? body : body ? JSON.stringify(body) : undefined;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(customHeaders as Record<string, string>),
  };

  const token = getStoredToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  let res = await fetch(url, {
    ...rest,
    headers,
    credentials: "include",
    body: payload,
  });

  // If 401, try refreshing the token once
  if (res.status === 401 && token && url !== "/api/auth/signin") {
    const newToken = await refreshAccessToken(token);
    if (newToken) {
      headers["Authorization"] = `Bearer ${newToken}`;
      res = await fetch(url, {
        ...rest,
        headers,
        credentials: "include",
        body: payload,
      });
    }
  }

  if (res.ok && responseType === "page") {
    const count = Number(res.headers.get("X-Page-Count"));
    if (res.headers.get("Content-Type") !== "image/webp" || !Number.isInteger(count) || count < 1) {
      throw new ApiError("This page is unavailable.", res.status);
    }
    return { image: await res.blob(), count } as T;
  }

  let data: any;
  try {
    data = await res.json();
  } catch {
    const error =
      res.status === 413
        ? "The request is too large."
        : `The API returned an unexpected response (HTTP ${res.status}).`;
    throw new ApiError(error, res.status);
  }

  if (!res.ok) {
    throw new ApiError(data.error || "Request failed", res.status, data);
  }

  return data as T;
}

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export const api = {
  delete: <T = unknown>(url: string, body?: unknown) =>
    request<T>(url, { method: "DELETE", body }),
  get: <T = unknown>(url: string, options?: FetchOptions) =>
    request<T>(url, { ...options, method: "GET" }),

  post: <T = unknown>(url: string, body?: unknown, options?: FetchOptions) =>
    request<T>(url, { ...options, method: "POST", body }),

  put: <T = unknown>(url: string, body?: unknown, options?: FetchOptions) =>
    request<T>(url, { ...options, method: "PUT", body }),
};
