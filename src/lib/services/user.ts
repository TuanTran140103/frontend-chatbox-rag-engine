import type {
  UserPositionDto,
  UserManagerDto,
  ManagerInfoDto,
  MyProfileDto,
  UserOuDto,
  UserOrgNode,
  PaginatedUserDatasetsResponse,
  UserCreateDatasetRequest,
  UserUpdateDatasetRequest,
  UserDatasetDetailDto,
  UserDatasetFolderContents,
  UserCreateItemResponse,
} from "@/lib/types/user";
import { HttpError } from "./admin";

const BASE = process.env.NEXT_PUBLIC_AUTH_API_BASE_URL || "http://localhost:5184";
const USER_BASE = `${BASE}/api/v1/user`;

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

export const userService = {
  getMyProfile: () =>
    fetchJson<MyProfileDto>(`${USER_BASE}/me`),

  getMyPositions: () =>
    fetchJson<UserPositionDto[]>(`${USER_BASE}/me/positions`),

  getMyManagers: () =>
    fetchJson<UserManagerDto[]>(`${USER_BASE}/me/managers`),

  getMyOUs: () =>
    fetchJson<UserOuDto[]>(`${USER_BASE}/me/ous`),

  getUserManagers: (userId: string) =>
    fetchJson<UserManagerDto[]>(`${USER_BASE}/users/${userId}/managers`),

  getUserPositions: (userId: string) =>
    fetchJson<UserPositionDto[]>(`${USER_BASE}/users/${userId}/positions`),

  getManagersInOU: (ouId: string) =>
    fetchJson<ManagerInfoDto[]>(`${USER_BASE}/org/${ouId}/managers`),

  getMyOrgTree: () =>
    fetchJson<UserOrgNode[]>(`${USER_BASE}/org/tree`),

  getMyDatasets: (page = 1, pageSize = 100) =>
    fetchJson<PaginatedUserDatasetsResponse>(
      `${USER_BASE}/me/datasets?page=${page}&pageSize=${pageSize}`
    ),

  getMyDatasetById: (id: string) =>
    fetchJson<UserDatasetDetailDto>(`${USER_BASE}/me/datasets/${id}`),

  createMyDataset: (data: UserCreateDatasetRequest) =>
    fetchJson<UserDatasetDetailDto>(`${USER_BASE}/me/datasets`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),

  updateMyDataset: (id: string, data: UserUpdateDatasetRequest) =>
    fetchJson<UserDatasetDetailDto>(`${USER_BASE}/me/datasets/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),

  deleteMyDataset: (id: string) =>
    fetchJson<void>(`${USER_BASE}/me/datasets/${id}`, { method: "DELETE" }),

  getMyDatasetItems: (datasetId: string, parentId?: string) => {
    const params = parentId ? `?parentId=${parentId}` : "";
    return fetchJson<UserDatasetFolderContents>(`${USER_BASE}/me/datasets/${datasetId}/items${params}`);
  },

  createMyDatasetItem: (datasetId: string, formData: FormData) =>
    fetchJson<UserCreateItemResponse>(`${USER_BASE}/me/datasets/${datasetId}/create-item`, {
      method: "POST",
      body: formData,
    }),

  deleteMyDatasetItem: (datasetId: string, itemId: string) =>
    fetchJson<void>(`${USER_BASE}/me/datasets/${datasetId}/items/${itemId}`, { method: "DELETE" }),
};
