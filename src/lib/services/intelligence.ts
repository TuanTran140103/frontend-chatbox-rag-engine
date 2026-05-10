import type { DatasetItem, FolderItem, DocumentItem } from "@/lib/types/intelligence";

const INITIAL_DATASETS: DatasetItem[] = [
  {
    id: "ds-001",
    name: "Financial Reports 2024",
    description: "Annual and quarterly financial documents",
    createdAt: new Date("2024-01-15"),
    folders: [
      {
        id: "f-001",
        name: "Q1 Documents",
        datasetId: "ds-001",
        createdAt: new Date("2024-01-20"),
        folders: [],
        documents: [
          {
            id: "DOC-001",
            name: "Annual_Report_2023_Final.pdf",
            type: "pdf",
            ocrStatus: "completed",
            genQaStatus: "completed",
            latestLog: "QA Schema Validated: Intelligence successfully extracted.",
            logs: [
              {
                id: 1,
                title: "Upload Successful",
                description: "User uploaded Annual_Report_2023.pdf",
                time: "10:05:32",
                source: "USER",
                color: "text-blue-500",
              },
            ],
            folderId: "f-001",
            datasetId: "ds-001",
            createdAt: new Date("2024-01-15"),
          },
          {
            id: "DOC-002",
            name: "Q1_Budget_Analysis.xlsx",
            type: "xlsx",
            ocrStatus: "pending",
            genQaStatus: "pending",
            latestLog: "Document uploaded, waiting for OCR.",
            logs: [],
            folderId: "f-001",
            datasetId: "ds-001",
            createdAt: new Date("2024-01-18"),
          },
        ],
      },
      {
        id: "f-002",
        name: "Q2 Documents",
        datasetId: "ds-001",
        createdAt: new Date("2024-04-10"),
        folders: [],
        documents: [
          {
            id: "DOC-003",
            name: "Technical_Specs_V4_Scanned.pdf",
            type: "pdf",
            ocrStatus: "processing",
            genQaStatus: "completed",
            latestLog: "OCR Engine Triggered: Processing...",
            logs: [],
            folderId: "f-002",
            datasetId: "ds-001",
            createdAt: new Date("2024-04-12"),
          },
        ],
      },
    ],
  },
  {
    id: "ds-002",
    name: "Legal Contracts",
    description: "Client agreements and legal documentation",
    createdAt: new Date("2024-02-10"),
    folders: [
      {
        id: "f-003",
        name: "Active Agreements",
        datasetId: "ds-002",
        createdAt: new Date("2024-02-15"),
        folders: [],
        documents: [
          {
            id: "DOC-004",
            name: "Market_Research_Analysis.docx",
            type: "docx",
            ocrStatus: "completed",
            genQaStatus: "pending",
            latestLog: "OCR processing completed.",
            logs: [],
            folderId: "f-003",
            datasetId: "ds-002",
            createdAt: new Date("2024-02-20"),
          },
        ],
      },
    ],
  },
  {
    id: "ds-003",
    name: "Research Papers",
    createdAt: new Date("2024-03-01"),
    folders: [],
  },
];

// Helper to find folder recursively
const findFolderRecursive = (folders: FolderItem[], id: string): FolderItem | null => {
  for (const f of folders) {
    if (f.id === id) return f;
    const sub = findFolderRecursive(f.folders, id);
    if (sub) return sub;
  }
  return null;
};

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const intelligenceService = {
  async fetchDatasets(): Promise<DatasetItem[]> {
    await delay(1000); // Simulate network delay
    return INITIAL_DATASETS;
  },

  async fetchDatasetDetails(id: string): Promise<DatasetItem | null> {
    await delay(1200);
    const dataset = INITIAL_DATASETS.find(ds => ds.id === id);
    return dataset ? { ...dataset } : null;
  },

  async fetchFolderDocuments(datasetId: string, folderId: string): Promise<DocumentItem[]> {
    await delay(1500);
    const dataset = INITIAL_DATASETS.find(ds => ds.id === datasetId);
    if (!dataset) return [];
    const folder = findFolderRecursive(dataset.folders, folderId);
    return folder ? folder.documents : [];
  }
};
