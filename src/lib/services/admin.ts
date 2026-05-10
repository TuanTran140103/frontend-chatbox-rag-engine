import type {
  OrgNode,
  OrgUserDto,
  SystemSummary,
  StorageChartItem,
  StorageTreeNode,
  DatasetDto,
  PaginatedResponse,
  DatasetItemDto,
  DatasetShareDto,
  AssignUserRequest,
  UserSearchResponse,
  UserDto,
  CursorResponse,
  MoveOrgRequest,
  TrashItemDto,
} from "@/lib/types/admin";

const BASE = process.env.NEXT_PUBLIC_AUTH_API_BASE_URL || "http://localhost:5184";
const ADMIN_BASE = `${BASE}/api/v1/admin`;

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { credentials: "include", ...options });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let body: unknown;
    try { body = text ? JSON.parse(text) : null; } catch { body = text; }
    throw new HttpError(res.status, res.statusText, body);
  }
  const text = await res.text();
  if (!text) return undefined as T;
  try { return JSON.parse(text) as T; } catch { return text as unknown as T; }
}

export class HttpError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, statusText: string, body?: unknown) {
    super(`Admin API error: ${status} ${statusText}`);
    this.name = "HttpError";
    this.status = status;
    this.body = body;
  }
}

export function getApiErrorMessage(err: unknown): string {
  if (err instanceof HttpError) {
    if (err.body && typeof err.body === "object") {
      const b = err.body as Record<string, unknown>;
      if (typeof b.error === "string") return b.error;
      if (typeof b.message === "string") return b.message;
      if (typeof b.title === "string") return b.detail ? `${b.title}: ${b.detail}` : b.title;
    }
    if (typeof err.body === "string") return err.body;
    return `Request failed (${err.status})`;
  }
  if (err instanceof Error) return err.message;
  return "An unexpected error occurred";
}

export const adminService = {
  // Organization
  getOrgTree: () => fetchJson<OrgNode[]>(`${ADMIN_BASE}/org/tree`),

  getOrgById: (ouId: string) => fetchJson<OrgNode>(`${ADMIN_BASE}/org/${ouId}`),

  getUsersInOU: (ouId: string) => fetchJson<OrgUserDto[]>(`${ADMIN_BASE}/org/${ouId}/users`),

  getUsersInOUAndChildren: (ouId: string) =>
    fetchJson<OrgUserDto[]>(`${ADMIN_BASE}/org/${ouId}/users/tree`),

  assignUserToOU: (userId: string, data: AssignUserRequest) =>
    fetchJson<void>(`${ADMIN_BASE}/users/${userId}/assign`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),

  removeUserFromOU: (userId: string, ouId: string) =>
    fetchJson<void>(`${ADMIN_BASE}/users/${userId}/ou/${ouId}`, { method: "DELETE" }),

  listUsers: (pageSize = 50, cursorCreatedAt?: string, cursorId?: string) => {
    const params = new URLSearchParams();
    params.set("pageSize", String(pageSize));
    if (cursorCreatedAt) params.set("cursorCreatedAt", cursorCreatedAt);
    if (cursorId) params.set("cursorId", cursorId);
    return fetchJson<CursorResponse<UserDto>>(`${ADMIN_BASE}/users?${params.toString()}`);
  },

  searchUsers: (email: string, signal?: AbortSignal) =>
    fetchJson<UserSearchResponse>(
      `${ADMIN_BASE}/users/search?email=${encodeURIComponent(email)}`,
      { signal }
    ),

  createOrg: (data: { name: string; code?: string; parentId?: string | null }) =>
    fetchJson<OrgNode>(`${ADMIN_BASE}/org`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),

  updateOrg: (ouId: string, data: { name: string; code?: string }) =>
    fetchJson<OrgNode>(`${ADMIN_BASE}/org/${ouId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),

  deleteOrg: (ouId: string) =>
    fetchJson<void>(`${ADMIN_BASE}/org/${ouId}`, { method: "DELETE" }),

  moveOrg: (ouId: string, data: MoveOrgRequest) =>
    fetchJson<OrgNode>(`${ADMIN_BASE}/org/${ouId}/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),

  // Statistics
  getSystemSummary: () => fetchJson<SystemSummary>(`${ADMIN_BASE}/stats/summary`),

  getStorageChart: () => fetchJson<StorageChartItem[]>(`${ADMIN_BASE}/stats/storage-chart`),

  getStorageTree: () => fetchJson<StorageTreeNode[]>(`${ADMIN_BASE}/stats/storage-tree`),

  getStatsByOU: (ouId: string) => fetchJson<unknown>(`${ADMIN_BASE}/stats/ou/${ouId}`),

  recalculateStats: () =>
    fetchJson<{ message: string }>(`${ADMIN_BASE}/stats/recalculate`, { method: "POST" }),

  // Datasets
  getDatasets: (page = 1, pageSize = 20) =>
    fetchJson<PaginatedResponse<DatasetDto>>(
      `${ADMIN_BASE}/datasets?page=${page}&pageSize=${pageSize}`
    ),

  getDatasetItems: (datasetId: string, parentId?: string | null) => {
    const params = parentId ? `?parentId=${parentId}` : "";
    return fetchJson<DatasetItemDto[]>(`${ADMIN_BASE}/datasets/${datasetId}/items${params}`);
  },

  transferDatasetOwnership: (datasetId: string, newOwnerUserId: string) =>
    fetchJson<void>(`${ADMIN_BASE}/datasets/${datasetId}/transfer-owner`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newOwnerUserId }),
    }),

  getDatasetShares: (datasetId: string) =>
    fetchJson<DatasetShareDto[]>(`${ADMIN_BASE}/datasets/${datasetId}/shares`),

  // Trash
  getTrashItems: () =>
    fetchJson<TrashItemDto[]>(`${ADMIN_BASE}/trash`),

  restoreTrashItem: (type: string, id: string) =>
    fetchJson<void>(`${ADMIN_BASE}/trash/restore/${type}/${id}`, { method: "POST" }),

  permanentlyDeleteTrashItem: (type: string, id: string) =>
    fetchJson<void>(`${ADMIN_BASE}/trash/${type}/${id}`, { method: "DELETE" }),

  emptyTrash: () =>
    fetchJson<void>(`${ADMIN_BASE}/trash/empty`, { method: "DELETE" }),
};
