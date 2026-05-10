const AUTH_API_BASE = process.env.NEXT_PUBLIC_AUTH_API_BASE_URL ?? "";

export interface AuthUser {
  user: string;
  email?: string;
  isAuthenticated: boolean;
  roles?: string[];
}

export interface AuthResponse {
  message: string;
}

export interface AuthError {
  error: string;
  message?: string;
}

type AuthResult = AuthUser | AuthError;

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    if (res.status === 401) {
      throw { error: "Authentication failed" };
    }
    const error = await res.json().catch(() => ({ error: "Unknown error" }));
    throw error;
  }
  return res.json();
}

async function fetchWithCredentials(url: string, options?: RequestInit): Promise<Response> {
  return fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });
}

export const authService = {
  getLoginUrl(returnUrl?: string): string {
    const base = `${AUTH_API_BASE}/api/auth/login-oidc`;
    const target = returnUrl ?? window.location.pathname;
    return `${base}?returnUrl=${encodeURIComponent(target)}`;
  },

  async login(credentials: Record<string, any>): Promise<AuthResponse> {
    const res = await fetchWithCredentials(`${AUTH_API_BASE}/api/auth/login`, {
      method: "POST",
      body: JSON.stringify(credentials),
    });
    return handleResponse<AuthResponse>(res);
  },

  async register(data: Record<string, any>): Promise<AuthResponse> {
    const res = await fetchWithCredentials(`${AUTH_API_BASE}/api/auth/register`, {
      method: "POST",
      body: JSON.stringify(data),
    });
    return handleResponse<AuthResponse>(res);
  },

  async logout(): Promise<string> {
    return `${AUTH_API_BASE}/api/auth/logout`;
  },

  async getCurrentUser(): Promise<AuthResult> {
    const res = await fetchWithCredentials(`${AUTH_API_BASE}/api/auth/me`);
    return handleResponse<AuthResult>(res);
  },

  isAuthError(result: unknown): result is AuthError {
    return typeof result === "object" && result !== null && "error" in result;
  },

  isAuthUser(result: unknown): result is AuthUser {
    return typeof result === "object" && result !== null && "isAuthenticated" in result;
  },
};