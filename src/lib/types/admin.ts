export interface OrgNode {
  id: string;
  name: string;
  code: string | null;
  level: number;
  totalUsers: number;
  totalDatasets: number;
  children: OrgNode[];
}

export interface OrgUserDto {
  id: string;
  userId: string;
  email: string;
  userName: string;
  ouId: string;
  ouName: string;
  role: "Staff" | "Manager";
  isPrimary: boolean;
  joinedAt: string;
  managerName?: string | null;
}

export interface SystemSummary {
  totalDatasets: number;
  totalDocuments: number;
  totalStorageDisplay: string;
  totalOUs: number;
  totalUsers: number;
}

export interface StorageChartItem {
  ouId: string | null;
  ouName: string;
  datasetCount: number;
  documentCount: number;
  storageDisplay: string;
  storageBytes: number;
  percentage: number;
}

export interface StorageTreeNode {
  id: string;
  name: string;
  code: string | null;
  level: number;
  totalDatasets: number;
  totalDocuments: number;
  totalStorageBytes: number;
  storageDisplay: string;
  children: StorageTreeNode[];
}

export interface DatasetDto {
  id: string;
  name: string;
  ownerName: string;
  ouName: string | null;
  itemCount: number;
  documentCount: number;
  storageDisplay: string;
  isPublicToUnit: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface DatasetItemDto {
  id: string;
  name: string;
  itemType: "Folder" | "Document";
  hasChildren: boolean;
  sizeDisplay: string | null;
  sizeBytes: number;
  childCount: number;
}

export interface DatasetShareDto {
  id: string;
  datasetId: string;
  datasetItemId: string | null;
  shareToUserId: string | null;
  shareToUserName: string | null;
  shareToOUId: string | null;
  shareToOUName: string | null;
  permissionMask: number;
  permissionDisplay: string;
  grantedBy: string;
  grantorName: string;
  grantedAt: string;
}

export interface AssignUserRequest {
  ouId: string;
  role: "Staff" | "Manager";
  isPrimary: boolean;
  managerId?: string | null;
}

export interface CreateOrgRequest {
  name: string;
  code?: string;
  parentId?: string | null;
}

export interface UpdateOrgRequest {
  name: string;
  code?: string;
}

export interface MoveOrgRequest {
  parentId: string | null;
}

export interface UserSearchResult {
  userId: string;
  email: string;
  userName: string;
  emailConfirmed: boolean;
  organizationUnitNames: string[];
}

export interface UserSearchResponse {
  items: UserSearchResult[];
}

export interface TransferOwnerRequest {
  newOwnerUserId: string;
}

export interface UserDto {
  userId: string;
  email: string;
  userName: string;
  emailConfirmed: boolean;
  organizationUnitNames: string[];
}

export interface CursorResponse<T> {
  items: T[];
  nextCursorCreatedAt?: string;
  nextCursorId?: string;
  hasMore: boolean;
}

export type TrashItemType = "OrganizationUnit" | "Dataset" | "Folder" | "Document";

export interface TrashItemDto {
  id: string;
  type: TrashItemType;
  name: string;
  parentInfo: string | null;
  deletedAt: string;
  deletedBy: string | null;
}
