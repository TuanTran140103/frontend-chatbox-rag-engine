export interface ChunkInfo {
  type: "Text" | "Table" | "Summary";
  tokens_count: number;
  title?: string | null;
  tittle_hirarchy?: string | null;
  content: string;
  content_summary?: string | null;
  table_chunks: ChunkInfo[];
}

export interface ChunkQA {
  question: string;
  answer: string;
  category?: string | null;
  qa_type?: string | null;
}

export interface ChunkQAInfor {
  chunk_infor: ChunkInfo;
  qas: ChunkQA[];
}

export interface DocumentContentDto {
  ocrMarkdown: string | null;
  qas: ChunkQAInfor[] | null;
  summary: string | null;
}

import type { DocumentMetadataDto } from "./template";

export interface DocumentDetailDto {
  id: string;
  fileName: string;
  status: string;
  processingTimeOcr: number;
  processingTimeGenQa: number;
  isOcred: boolean;
  isQaGenerated: boolean;
  ocrCount: number;
  genQaCount: number;
  userId: string | null;
  categoryId: string | null;
  categoryName: string | null;
  createdAt: string;
  content: DocumentContentDto;
  metadata?: DocumentMetadataDto | null;
}

export interface DocumentLogEntry {
  documentId: string;
  timestamp: string;
  message: string;
  status: string;
  processType?: string | null;
  processingTime?: number | null;
  stage: string;
}

export interface OcrTriggerResponse {
  taskId: string;
  message: string;
}

export interface GenQaTriggerResponse {
  message: string;
}
