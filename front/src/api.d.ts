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
}

export interface DirectoryResponse {
  id: string;
  name: string;
  parent_id: string | null;
  project_id: string;
  created_at: string;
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