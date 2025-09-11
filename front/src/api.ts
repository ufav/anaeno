import axios from 'axios';
import type { 
  ProjectResponse, UserResponse, FileResponse, DirectoryResponse, FileVersionResponse,
  UserPermissionResponse, PermissionResponse, PermissionCreate, PermissionUpdate, PermissionCheckResponse,
  FileMetadataUpdate, ActivityLogResponse, ActivityLogListResponse, ActivityLogSummary
} from './api.d';

const API_URL = 'http://127.0.0.1:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const auth = {
  login: (data: any) => api.post('/auth/login', data),
  register: (data: any) => api.post('/auth/register', data),
};

export const users = {
  getMe: () => api.get<UserResponse>('/auth/users/me'),
  getUserByEmail: (email: string) => api.get<UserResponse>(`/users/by-email/${email}`),
  searchUsers: (query: string, limit: number = 10) => api.get<UserResponse[]>(`/users/search?query=${encodeURIComponent(query)}&limit=${limit}`),
};

export const projects = {
  createProject: (data: { name: string; description?: string }) =>
    api.post<ProjectResponse>('/projects/', data),
  getProjects: () => api.get<{ projects: ProjectResponse[] }>('/projects/'),
  getProjectDetails: (id: string) => api.get<ProjectResponse>(`/projects/${id}`),
};

export const files = {
  uploadFile: (projectId: string, file: File, directoryId?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    const params = directoryId ? { directory_id: directoryId } : {};
    return api.post(`/projects/${projectId}/files/`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      params
    });
  },
  getProjectFiles: (projectId: string, directoryId?: string) => {
    const params = directoryId ? { directory_id: directoryId } : {};
    return api.get<FileResponse[]>(`/projects/${projectId}/files/`, { params });
  },
  downloadFile: (projectId: string, fileId: string) => 
    api.get(`/projects/${projectId}/files/${fileId}/download`, {
      responseType: 'blob'
    }),
  deleteFile: (projectId: string, fileId: string) => 
    api.delete(`/projects/${projectId}/files/${fileId}`),
  moveFile: (projectId: string, fileId: string, targetDirectoryId: string | null) =>
    api.patch(`/projects/${projectId}/files/${fileId}`, { 
      directory_id: targetDirectoryId 
    }),
  updateMetadata: (projectId: string, fileId: string, metadata: FileMetadataUpdate) =>
    api.patch<FileResponse>(`/projects/${projectId}/files/${fileId}/metadata`, metadata),
};

export const fileVersions = {
  getFileVersions: (projectId: string, fileId: string) => 
    api.get<FileVersionResponse[]>(`/projects/${projectId}/files/${fileId}/versions`),
  createFileVersion: (projectId: string, fileId: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<FileVersionResponse>(`/projects/${projectId}/files/${fileId}/versions`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  downloadFileVersion: (projectId: string, fileId: string, versionId: string) => 
    api.get(`/projects/${projectId}/files/${fileId}/versions/${versionId}/download`, {
      responseType: 'blob'
    }),
  restoreFileVersion: (projectId: string, fileId: string, versionId: string) => 
    api.post(`/projects/${projectId}/files/${fileId}/versions/${versionId}/restore`),
};

export const directories = {
  createDirectory: (projectId: string, data: { name: string; parent_id?: string }) =>
    api.post<DirectoryResponse>(`/projects/${projectId}/directories/`, data),
  getProjectDirectories: (projectId: string) =>
    api.get<DirectoryResponse[]>(`/projects/${projectId}/directories/`),
  getDirectoryFiles: (projectId: string, directoryId: string) =>
    api.get<FileResponse[]>(`/projects/${projectId}/directories/${directoryId}/files/`),
  deleteDirectory: (projectId: string, directoryId: string) =>
    api.delete(`/projects/${projectId}/directories/${directoryId}`),
};

export const search = {
  searchAll: (query: string, fileTypes?: string, dateFrom?: string, dateTo?: string) => {
    const params = new URLSearchParams({ q: query });
    if (fileTypes) params.append('file_types', fileTypes);
    if (dateFrom) params.append('date_from', dateFrom);
    if (dateTo) params.append('date_to', dateTo);
    return api.get(`/search/search?${params.toString()}`);
  },
  searchFiles: (query: string, projectId?: string, fileTypes?: string) => {
    const params = new URLSearchParams({ q: query });
    if (projectId) params.append('project_id', projectId);
    if (fileTypes) params.append('file_types', fileTypes);
    return api.get<FileResponse[]>(`/search/search/files?${params.toString()}`);
  },
  searchProjects: (query: string) =>
    api.get<ProjectResponse[]>(`/search/search/projects?q=${encodeURIComponent(query)}`),
  searchDirectories: (query: string, projectId?: string) => {
    const params = new URLSearchParams({ q: query });
    if (projectId) params.append('project_id', projectId);
    return api.get<DirectoryResponse[]>(`/search/search/directories?${params.toString()}`);
  },
};

// API для работы с правами доступа
export const permissions = {
  getResourcePermissions: (resourceType: string, resourceId: string) =>
    api.get<UserPermissionResponse[]>(`/permissions/${resourceType}/${resourceId}/users`),
  
  grantPermission: (permissionData: PermissionCreate) =>
    api.post<PermissionResponse>('/permissions/grant', permissionData),
  
  updatePermission: (permissionId: string, permissionData: PermissionUpdate) =>
    api.put<PermissionResponse>(`/permissions/${permissionId}`, permissionData),
  
  revokePermission: (permissionId: string) =>
    api.delete(`/permissions/${permissionId}`),
  
  revokeUserPermission: (resourceType: string, resourceId: string, userId: string) =>
    api.delete(`/permissions/${resourceType}/${resourceId}/users/${userId}`),
  
  checkPermission: (resourceType: string, resourceId: string) =>
    api.get<PermissionCheckResponse>(`/permissions/check/${resourceType}/${resourceId}`),
};

export const activityLogs = {
  getActivityLogs: (params?: {
    page?: number;
    page_size?: number;
    user_id?: string;
    resource_type?: string;
    action_type?: string;
    resource_id?: string;
  }) => api.get<ActivityLogListResponse>('/activity-logs', { params }),
  
  getMyActivityLogs: (params?: {
    page?: number;
    page_size?: number;
    resource_type?: string;
    action_type?: string;
  }) => api.get<ActivityLogListResponse>('/activity-logs/my', { params }),
  
  getActivitySummary: (days?: number) =>
    api.get<ActivityLogSummary>('/activity-logs/summary', { 
      params: { days } 
    }),
  
  getResourceActivityLogs: (resourceType: string, resourceId: string, params?: {
    page?: number;
    page_size?: number;
  }) => api.get<ActivityLogListResponse>(`/activity-logs/resource/${resourceType}/${resourceId}`, { params }),
};

export default api;