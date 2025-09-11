import { makeAutoObservable } from 'mobx';
import { auth, users, projects, files, directories, fileVersions, search, permissions } from '../api';
import type { 
  UserResponse, ProjectResponse, FileResponse, DirectoryResponse, FileVersionResponse,
  UserPermissionResponse, PermissionResponse, PermissionCreate, PermissionUpdate, PermissionCheckResponse
} from '../api.d';

export class ApiStore {
  // Пользователь
  user: UserResponse | null = null;
  
  // Состояние загрузки
  loading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  setLoading(loading: boolean) {
    this.loading = loading;
  }

  setError(error: string | null) {
    this.error = error;
  }

  setUser(user: UserResponse | null) {
    this.user = user;
  }

  // Аутентификация
  async login(email: string, password: string) {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await auth.login({ email, password });
      localStorage.setItem('access_token', response.data.access_token);
      
      // Получаем данные пользователя
      await this.getMe();
      
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка входа';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async register(email: string, password: string, full_name: string) {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await auth.register({ 
        email, 
        password, 
        full_name 
      });
      
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка регистрации';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async getMe() {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await users.getMe();
      this.setUser(response.data);
      
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка получения данных пользователя';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  // Проекты
  async getProjects(): Promise<ProjectResponse[]> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await projects.getProjects();
      return response.data.projects;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка получения проектов';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async createProject(name: string, description: string): Promise<ProjectResponse> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await projects.createProject({ name, description });
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка создания проекта';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async getProject(projectId: string): Promise<ProjectResponse> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await projects.getProjectDetails(projectId);
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка получения проекта';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  // Файлы
  async getProjectFiles(projectId: string, directoryId?: string): Promise<FileResponse[]> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await files.getProjectFiles(projectId, directoryId);
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка получения файлов';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async uploadFile(projectId: string, file: File, directoryId?: string): Promise<FileResponse> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await files.uploadFile(projectId, file, directoryId);
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка загрузки файла';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async downloadFile(projectId: string, fileId: string): Promise<Blob> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await files.downloadFile(projectId, fileId);
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка скачивания файла';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async deleteFile(projectId: string, fileId: string): Promise<void> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      await files.deleteFile(projectId, fileId);
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка удаления файла';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  // Папки
  async getProjectDirectories(projectId: string): Promise<DirectoryResponse[]> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await directories.getProjectDirectories(projectId);
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка получения папок';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async createDirectory(projectId: string, name: string, parentId?: string): Promise<DirectoryResponse> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await directories.createDirectory(projectId, { name, parent_id: parentId });
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка создания папки';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async deleteDirectory(projectId: string, directoryId: string): Promise<void> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      await directories.deleteDirectory(projectId, directoryId);
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка удаления папки';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  // Поиск
  async search(query: string): Promise<{
    files: FileResponse[];
    projects: ProjectResponse[];
    directories: DirectoryResponse[];
  }> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await search.searchAll(query);
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка поиска';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  // Версии файлов
  async getFileVersions(projectId: string, fileId: string): Promise<FileVersionResponse[]> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await fileVersions.getFileVersions(projectId, fileId);
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка получения версий файла';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async createFileVersion(projectId: string, fileId: string, file: File): Promise<FileVersionResponse> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await fileVersions.createFileVersion(projectId, fileId, file);
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка создания версии файла';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async downloadFileVersion(projectId: string, fileId: string, versionId: string): Promise<Blob> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await fileVersions.downloadFileVersion(projectId, fileId, versionId);
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка скачивания версии файла';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async restoreFileVersion(projectId: string, fileId: string, versionId: string): Promise<FileResponse> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await fileVersions.restoreFileVersion(projectId, fileId, versionId);
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка восстановления версии файла';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  // Массовые операции
  async bulkUploadFiles(projectId: string, filesToUpload: File[], directoryId?: string): Promise<void> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      // Загружаем файлы последовательно для лучшего контроля
      for (const file of filesToUpload) {
        await files.uploadFile(projectId, file, directoryId);
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка массовой загрузки файлов';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async bulkDeleteFiles(projectId: string, fileIds: string[]): Promise<void> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      // Удаляем файлы параллельно для ускорения
      await Promise.all(
        fileIds.map(fileId => files.deleteFile(projectId, fileId))
      );
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка массового удаления файлов';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async bulkMoveFiles(projectId: string, fileIds: string[], targetDirectoryId: string | null): Promise<void> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      
      // Перемещаем файлы параллельно
      const results = await Promise.all(
        fileIds.map(async (fileId) => {
          const result = await files.moveFile(projectId, fileId, targetDirectoryId);
          return result;
        })
      );
      
    } catch (error: any) {
      console.error(`❌ API: Ошибка при перемещении файлов:`, error);
      const errorMessage = error.response?.data?.detail || 'Ошибка массового перемещения файлов';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async bulkDownloadFiles(projectId: string, fileIds: string[]): Promise<void> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      // Скачиваем файлы последовательно
      for (const fileId of fileIds) {
        const response = await files.downloadFile(projectId, fileId);
        const blob = response.data;
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `file_${fileId}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка массового скачивания файлов';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  // Права доступа
  async getResourcePermissions(resourceType: string, resourceId: string): Promise<UserPermissionResponse[]> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await permissions.getResourcePermissions(resourceType, resourceId);
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка получения прав доступа';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async grantPermission(permissionData: PermissionCreate): Promise<PermissionResponse> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await permissions.grantPermission(permissionData);
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка предоставления прав доступа';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async updatePermission(permissionId: string, permissionData: PermissionUpdate): Promise<PermissionResponse> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await permissions.updatePermission(permissionId, permissionData);
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка обновления прав доступа';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async revokePermission(permissionId: string): Promise<void> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      await permissions.revokePermission(permissionId);
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка отзыва прав доступа';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async revokeUserPermission(resourceType: string, resourceId: string, userId: string): Promise<void> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      await permissions.revokeUserPermission(resourceType, resourceId, userId);
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка отзыва прав доступа пользователя';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async checkPermission(resourceType: string, resourceId: string): Promise<PermissionCheckResponse> {
    try {
      this.setLoading(true);
      this.setError(null);
      
      const response = await permissions.checkPermission(resourceType, resourceId);
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.detail || 'Ошибка проверки прав доступа';
      this.setError(errorMessage);
      throw error;
    } finally {
      this.setLoading(false);
    }
  }
}

// Создаем единственный экземпляр store
export const apiStore = new ApiStore();
