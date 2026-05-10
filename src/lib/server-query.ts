import { QueryClient } from "@tanstack/react-query";
import { cookies } from "next/headers";

const BASE = process.env.NEXT_PUBLIC_AUTH_API_BASE_URL || "http://localhost:5184";

async function serverFetchJson<T>(path: string): Promise<T> {
  const cookieStore = await cookies();
  const allCookies = cookieStore.getAll();
  const cookieHeader = allCookies
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const res = await fetch(`${BASE}${path}`, {
    headers: cookieHeader ? { Cookie: cookieHeader } : {},
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let body: unknown;
    try { body = text ? JSON.parse(text) : null; } catch { body = text; }
    throw Object.assign(new Error(`API ${res.status}: ${res.statusText}`), { status: res.status, body });
  }

  const text = await res.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

export function getServerQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        refetchOnWindowFocus: false,
      },
    },
  });
}

export { serverFetchJson };
