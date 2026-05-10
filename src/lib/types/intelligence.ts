export type DocStatus = 'pending' | 'processing' | 'completed';

export interface LogItem {
  id: number;
  title: string;
  description: string;
  time: string;
  source: string;
  color: string;
}

export interface DocumentItem {
  id: string;
  name: string;
  type: 'pdf' | 'docx' | 'xlsx';
  ocrStatus: DocStatus;
  genQaStatus: DocStatus;
  latestLog: string;
  logs: LogItem[];
  folderId: string;
  datasetId: string;
  createdAt: Date;
}

export interface FolderItem {
  id: string;
  name: string;
  datasetId: string;
  parentId?: string;
  createdAt: Date;
  documents: DocumentItem[];
  folders: FolderItem[];
}

export interface DatasetItem {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
  folders: FolderItem[];
}