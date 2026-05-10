export interface TemplateMetadataDto {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
}

export interface TemplateMetadataDetailDto {
  id: string;
  name: string;
  description: string | null;
  jsonSchema: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
}

export interface CreateTemplateRequest {
  name: string;
  description?: string;
  jsonSchema: string;
}

export interface UpdateTemplateRequest {
  name?: string;
  description?: string;
  jsonSchema?: string;
}

export interface DocumentMetadataDto {
  isMetadataExtracted: boolean;
  metadataContent: string | null;
  metadataError: string | null;
}

export interface UpdateDocumentMetadataRequest {
  metadataContent: string;
  isExtracted: boolean;
}
