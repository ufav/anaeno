// Описание типов данных для ответов API
export interface UserResponse {
  id: string;
  username: string;
  email: string;
  role: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  created_by_user_id: string;
}

export interface FileResponse {
  id: string;
  name: string;
  directory_id: string | null;
  project_id: string;
  size_bytes: number;
  current_version: number;
  created_at: string;
  created_by_user_id: string;
  
  // Метаданные файла
  description?: string | null;
  tags?: string | null;
  file_type?: string | null;
  author?: string | null;
  modified_at?: string | null;
  modified_by_user_id?: string | null;
}

export interface DirectoryResponse {
  id: string;
  name: string;
  parent_id: string | null;
  project_id: string;
  created_at: string;
}

export interface FileMetadataUpdate {
  description?: string | null;
  tags?: string | null;
  author?: string | null;
}

export interface FileVersionResponse {
  id: string;
  file_id: string;
  version_number: number;
  file_path: string;
  size_bytes: number;
  created_at: string;
  created_by_user_id: string;
}

export interface SearchResults {
  query: string;
  files: FileResponse[];
  projects: ProjectResponse[];
  directories: DirectoryResponse[];
  total_results: number;
}

// Типы для прав доступа
export type PermissionLevel = 'owner' | 'editor' | 'viewer' | 'no_access';
export type ResourceType = 'project' | 'directory' | 'file';

export interface PermissionResponse {
  id: string;
  user_id: string;
  resource_type: ResourceType;
  resource_id: string;
  permission_level: PermissionLevel;
  granted_by_user_id: string;
  granted_at: string;
  expires_at: string | null;
}

export interface UserPermissionResponse {
  user_id: string;
  username: string;
  email: string;
  permission_level: PermissionLevel;
  granted_at: string;
  expires_at: string | null;
}

export interface PermissionCreate {
  user_id: string;
  resource_type: ResourceType;
  resource_id: string;
  permission_level: PermissionLevel;
  expires_at?: string | null;
}

export interface PermissionUpdate {
  permission_level: PermissionLevel;
  expires_at?: string | null;
}

export interface PermissionCheckResponse {
  user_id: string;
  resource_type: ResourceType;
  resource_id: string;
  permission_level: PermissionLevel;
  can_read: boolean;
  can_write: boolean;
  can_delete: boolean;
  can_manage_permissions: boolean;
}

export interface ActivityLogResponse {
  id: string;
  user_id: string;
  username: string;
  action_type: string;
  resource_type: string;
  resource_id: string;
  resource_name: string;
  description?: string | null;
  details?: string | null;
  ip_address?: string | null;
  created_at: string;
}

export interface ActivityLogListResponse {
  activities: ActivityLogResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ActivityLogSummary {
  total_activities: number;
  period_days: number;
  action_breakdown: Record<string, number>;
  resource_breakdown: Record<string, number>;
  most_active_day?: string | null;
}