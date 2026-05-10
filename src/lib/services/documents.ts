import type {
  DocumentDetailDto,
  ChunkQAInfor,
  DocumentLogEntry,
  OcrTriggerResponse,
  GenQaTriggerResponse,
} from "@/lib/types/document";
import type { DocumentMetadataDto, UpdateDocumentMetadataRequest } from "@/lib/types/template";
import { HttpError } from "./admin";

const BASE = process.env.NEXT_PUBLIC_AUTH_API_BASE_URL || "http://localhost:5184";
const DOC_BASE = `${BASE}/api/v1/documents`;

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

async function fetchText(url: string, options?: RequestInit): Promise<string> {
  const res = await fetch(url, { credentials: "include", ...options });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let body: unknown;
    try { body = text ? JSON.parse(text) : null; } catch { body = text; }
    throw new HttpError(res.status, res.statusText, body);
  }
  return res.text();
}

/** Content helpers: treat 404 as empty/no-content instead of error */
async function fetchTextSafe(url: string): Promise<string | null> {
  try {
    return await fetchText(url);
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) return null;
    throw e;
  }
}

async function fetchJsonArraySafe<T>(url: string): Promise<T[]> {
  try {
    return await fetchJson<T[]>(url);
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) return [];
    throw e;
  }
}

function getDownloadName(res: Response, scope: string, fileName?: string): string {
  const disposition = res.headers.get("Content-Disposition");
  if (disposition) {
    const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";\n]+)"?/);
    if (match?.[1]) {
      try { return decodeURIComponent(match[1]); } catch { return match[1]; }
    }
  }
  if (fileName) {
    const dot = fileName.lastIndexOf(".");
    const base = dot >= 0 ? fileName.slice(0, dot) : fileName;
    switch (scope) {
      case "original": return fileName;
      case "ocr-markdown": return `${base}_OCR.md`;
      case "qa-markdown": return `${base}_QAs.md`;
      case "all": return `${base}_All.zip`;
    }
  }
  return `download-${scope}`;
}

export const documentService = {
  // Detail
  getDetail: (id: string) =>
    fetchJson<DocumentDetailDto>(`${DOC_BASE}/${id}/detail`),

  // Content (404 → null/[] so UI shows empty state immediately)
  getOcr: (id: string) =>
    fetchTextSafe(`${DOC_BASE}/${id}/content/ocr`),

  getQa: (id: string) =>
    fetchJsonArraySafe<ChunkQAInfor>(`${DOC_BASE}/${id}/content/qa`),

  getSummary: (id: string) =>
    fetchTextSafe(`${DOC_BASE}/${id}/content/summary`),

  // Logs (404 → empty array)
  getLogs: (id: string, type: "ocr" | "gen-qa") =>
    fetchJsonArraySafe<DocumentLogEntry>(`${DOC_BASE}/${id}/logs?type=${type}`),

  // Trigger
  triggerOcr: (id: string, modelId = "chandraocr") =>
    fetchJson<OcrTriggerResponse>(`${DOC_BASE}/ocr/process/${id}?modelId=${modelId}`, {
      method: "POST",
    }),

  cancelOcr: (id: string) =>
    fetchJson<{ message: string }>(`${DOC_BASE}/ocr/cancel/${id}`, { method: "POST" }),

  triggerGenQa: (id: string) =>
    fetchJson<GenQaTriggerResponse>(`${DOC_BASE}/gen-qa/process/${id}`, { method: "POST" }),

  cancelGenQa: (id: string) =>
    fetchJson<{ message: string }>(`${DOC_BASE}/gen-qa/cancel/${id}`, { method: "POST" }),

  // Metadata
  getMetadata: (id: string) =>
    fetchJson<DocumentMetadataDto>(`${DOC_BASE}/${id}/metadata`),

  updateMetadata: (id: string, data: UpdateDocumentMetadataRequest) =>
    fetchJson<{ message: string }>(`${DOC_BASE}/${id}/metadata`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),

  // Download
  download: async (id: string, scope: "original" | "ocr-markdown" | "qa-markdown" | "all", fileName?: string) => {
    const res = await fetch(`${DOC_BASE}/${id}/download?scope=${scope}`, { credentials: "include" });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      let body: unknown;
      try { body = text ? JSON.parse(text) : null; } catch { body = text; }
      throw new HttpError(res.status, res.statusText, body);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = getDownloadName(res, scope, fileName);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },
};
