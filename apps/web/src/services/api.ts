
import { useAuthStore } from "../store/authStore";

const API_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV
    ? "http://localhost:5001/api"
    : "https://ammas-foods-api.onrender.com/api")
).replace(/\/+$/, "");

interface ApiOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  retryOnAuth?: boolean;
  responseType?: "json" | "blob";
}

interface ApiResponse {
  success: boolean;
  message?: string;
  accessToken?: string;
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

let refreshPromise: Promise<boolean> | null = null;
const inFlightGetRequests = new Map<string, Promise<unknown>>();

const wait = (delay: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("The request was aborted.", "AbortError"));
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, delay);
    const abort = () => {
      window.clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      reject(new DOMException("The request was aborted.", "AbortError"));
    };
    signal?.addEventListener("abort", abort, { once: true });
  });

const retryAfterDelay = (response: Response, attempt: number): number => {
  const header = response.headers.get("retry-after");
  let serverDelay = 0;
  if (header) {
    const seconds = Number(header);
    if (Number.isFinite(seconds) && seconds >= 0) serverDelay = seconds * 1000;
    else {
      const retryAt = Date.parse(header);
      if (Number.isFinite(retryAt)) serverDelay = Math.max(0, retryAt - Date.now());
    }
  }
  return Math.max(serverDelay, 750 * 2 ** attempt);
};

const refreshAccessToken = async (): Promise<boolean> => {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(`${API_URL}/auth/refresh`, {
          method: "POST",
          credentials: "include",
        });

        if (!response.ok) {
          useAuthStore.getState().logout();
          return false;
        }

        const data: ApiResponse = await response.json();

        if (!data.accessToken) {
          useAuthStore.getState().logout();
          return false;
        }

        useAuthStore.setState({
          accessToken: data.accessToken,
        });

        return true;
      } catch {
        useAuthStore.getState().logout();
        return false;
      }
    })();
  }

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
};

const parseResponse = async (response: Response): Promise<unknown> => {
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type");

  if (contentType?.includes("application/json")) {
    return response.json();
  }

  return response.text();
};

const performApiRequest = async <T = unknown>(
  path: string,
  options: ApiOptions = {}
): Promise<T> => {
  const {
    body,
    retryOnAuth = true,
    responseType = "json",
    headers: customHeaders,
    ...requestOptions
  } = options;

  const url = `${API_URL}${path.startsWith("/") ? path : `/${path}`}`;

  const headers = new Headers(customHeaders);

  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  if (body !== undefined && !isFormData) {
    headers.set("Content-Type", "application/json");
  }

  const token = useAuthStore.getState().accessToken;

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const method = (requestOptions.method || "GET").toUpperCase();
  let response: Response;
  for (let attempt = 0; ; attempt += 1) {
    response = await fetch(url, {
      ...requestOptions,
      headers,
      credentials: "include",
      body:
        body === undefined
          ? undefined
          : isFormData
            ? (body as FormData)
            : JSON.stringify(body),
    });
    if (response.status !== 429 || method !== "GET" || attempt >= 2) break;
    await wait(retryAfterDelay(response, attempt), requestOptions.signal ?? undefined);
  }

  const data = response.ok && responseType === "blob"
    ? await response.blob()
    : await parseResponse(response);

  if (response.status === 401 && retryOnAuth) {
    const excludedPaths = [
      "/auth/customer/login",
      "/auth/admin/login",
      "/auth/refresh",
      "/auth/logout",
    ];

    if (!excludedPaths.includes(path)) {
      const refreshed = await refreshAccessToken();

      if (refreshed) {
        return performApiRequest<T>(path, {
          ...options,
          retryOnAuth: false,
        });
      }
    }
  }

  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof data.message === "string"
        ? data.message
        : "Something went wrong. Please try again.";

    throw new ApiError(message, response.status, data);
  }

  return data as T;
};

export const apiRequest = async <T = unknown>(
  path: string,
  options: ApiOptions = {}
): Promise<T> => {
  const { responseType = "json" } = options;
  const url = `${API_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const method = (options.method || "GET").toUpperCase();
  const token = useAuthStore.getState().accessToken;
  const key = `${method}:${url}:${responseType}:${token || "anonymous"}`;

  if (method !== "GET" || options.signal || inFlightGetRequests.has(key)) {
    const existing = method === "GET" && !options.signal ? inFlightGetRequests.get(key) : undefined;
    return (existing ?? performApiRequest<T>(path, options)) as Promise<T>;
  }

  const pending = performApiRequest<T>(path, options);
  inFlightGetRequests.set(key, pending);
  try {
    return await pending;
  } finally {
    if (inFlightGetRequests.get(key) === pending) inFlightGetRequests.delete(key);
  }
};
