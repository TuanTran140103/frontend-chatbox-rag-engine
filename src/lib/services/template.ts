import type { TemplateMetadataDto, TemplateMetadataDetailDto, CreateTemplateRequest, UpdateTemplateRequest } from "@/lib/types/template";
import { HttpError } from "./admin";

const BASE = process.env.NEXT_PUBLIC_AUTH_API_BASE_URL || "http://localhost:5184";
const TEMPLATE_BASE = `${BASE}/api/v1/templates`;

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

export const templateService = {
  getTemplates: () =>
    fetchJson<TemplateMetadataDto[]>(TEMPLATE_BASE),

  getTemplate: (id: string) =>
    fetchJson<TemplateMetadataDetailDto>(`${TEMPLATE_BASE}/${id}`),

  createTemplate: (data: CreateTemplateRequest) =>
    fetchJson<TemplateMetadataDetailDto>(TEMPLATE_BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),

  updateTemplate: (id: string, data: UpdateTemplateRequest) =>
    fetchJson<TemplateMetadataDetailDto>(`${TEMPLATE_BASE}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),

  deleteTemplate: (id: string) =>
    fetchJson<void>(`${TEMPLATE_BASE}/${id}`, { method: "DELETE" }),
};
