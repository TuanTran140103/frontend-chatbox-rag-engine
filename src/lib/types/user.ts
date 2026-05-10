export interface UserPositionDto {
  id: string;
  userId: string;
  userName: string;
  email: string;
  ouId: string;
  ouName: string;
  role: "Staff" | "Manager";
  isPrimary: boolean;
  joinedAt: string;
  managerId?: string | null;
  managerName?: string | null;
  managerEmail?: string | null;
}

export interface UserManagerDto {
  managerId: string;
  managerName: string;
  managerEmail: string;
  ouId: string;
  ouName: string;
}

export interface ManagerInfoDto {
  userId: string;
  userName: string;
  email: string;
}

export interface MyProfileDto {
  userId: string;
  email: string;
  userName: string;
  emailConfirmed: boolean;
  positions: UserPositionDto[];
  managers: UserManagerDto[];
}

export interface UserOuDto {
  ouId: string;
  ouName: string;
}

export interface UserOrgNode {
  id: string;
  name: string;
  code: string | null;
  level: number;
  totalUsers: number;
  totalDatasets: number;
  isMember: boolean;
  isManager: boolean;
  children: UserOrgNode[];
}

export interface UserDatasetDto {
  id: string;
  name: string;
  ouName: string | null;
  ouId: string | null;
  itemCount: number;
  documentCount: number;
  isPublicToUnit: boolean;
  templateMetadataId: string | null;
  templateMetadataName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedUserDatasetsResponse {
  items: UserDatasetDto[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface UserCreateDatasetRequest {
  name: string;
  description?: string;
  ouId?: string | null;
  isPublicToUnit?: boolean;
  templateMetadataId: string;
}

export interface UserUpdateDatasetRequest {
  name?: string;
  description?: string;
  isPublicToUnit?: boolean;
}

export interface UserDatasetDetailDto {
  id: string;
  name: string;
  description?: string;
  ownerName: string;
  ouName: string | null;
  ouId: string | null;
  itemCount: number;
  documentCount: number;
  isPublicToUnit: boolean;
  templateMetadataId: string | null;
  templateMetadataName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentJobBriefDto {
  ocrJobId: string | null;
  genQaJobId: string | null;
  statusOcr: string | null;
  statusGenQa: string | null;
}

export interface UserDatasetItemDocument {
  fileName: string;
  status: string;
  isOcred: boolean;
  isQaGenerated: boolean;
  job?: DocumentJobBriefDto | null;
}

export interface UserCreateItemResponse {
  itemId: string;
  documentId: string | null;
  name: string;
  itemType: "Folder" | "Document";
  path: string;
  level: number;
  sortOrder: number;
  createdAt: string;
  item: UserDatasetItemDocument | null;
}

export interface UserDatasetItemChild {
  id: string;
  name: string;
  itemType: "Folder" | "Document";
  documentId: string | null;
  createdAt: string;
  item: UserDatasetItemDocument | null;
}

export interface UserDatasetFolderContents {
  path: string;
  level: number;
  hasChildren: boolean;
  childCount: number;
  items: UserDatasetItemChild[];
}
