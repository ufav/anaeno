import { makeAutoObservable } from 'mobx';
import type { ProjectResponse, FileResponse, DirectoryResponse } from '../api.d';

export class AppStore {
  // Аутентификация
  isLoggedIn = false;
  currentPage: 'login' | 'register' | 'dashboard' | 'project-details' = 'login';
  
  // Проекты
  currentProjectId: string | null = null;
  projects: ProjectResponse[] = [];
  
  // Файлы и папки
  files: FileResponse[] = [];
  directories: DirectoryResponse[] = [];
  currentDirectoryId: string | null = null;
  
  // Поиск
  showSearch = false;
  searchResults: {
    files: FileResponse[];
    projects: ProjectResponse[];
    directories: DirectoryResponse[];
  } | null = null;
  
  // Выделение элементов
  highlightedFileId: string | null = null;
  highlightedDirectoryId: string | null = null;
  fileDirectoryId: string | null = null;
  
  // UI состояние
  loading = false;
  error: string | null = null;
  showCreateForm = false;

  constructor() {
    makeAutoObservable(this);
  }

  // Аутентификация
  setLoggedIn(value: boolean) {
    this.isLoggedIn = value;
  }

  setCurrentPage(page: 'login' | 'register' | 'dashboard' | 'project-details') {
    this.currentPage = page;
  }

  login() {
    this.isLoggedIn = true;
    this.currentPage = 'dashboard';
  }

  logout() {
    localStorage.removeItem('access_token');
    this.isLoggedIn = false;
    this.currentPage = 'login';
    this.clearAllData();
  }

  // Проекты
  setCurrentProjectId(projectId: string | null) {
    this.currentProjectId = projectId;
  }

  setProjects(projects: ProjectResponse[]) {
    this.projects = projects;
  }

  addProject(project: ProjectResponse) {
    this.projects.push(project);
  }

  // Файлы и папки
  setFiles(files: FileResponse[]) {
    this.files = files;
  }

  setDirectories(directories: DirectoryResponse[]) {
    this.directories = directories;
  }

  setCurrentDirectoryId(directoryId: string | null) {
    this.currentDirectoryId = directoryId;
  }

  addFile(file: FileResponse) {
    this.files.push(file);
  }

  removeFile(fileId: string) {
    this.files = this.files.filter(f => f.id !== fileId);
  }

  addDirectory(directory: DirectoryResponse) {
    this.directories.push(directory);
  }

  removeDirectory(directoryId: string) {
    this.directories = this.directories.filter(d => d.id !== directoryId);
  }

  // Поиск
  setShowSearch(show: boolean) {
    this.showSearch = show;
  }

  setSearchResults(results: {
    files: FileResponse[];
    projects: ProjectResponse[];
    directories: DirectoryResponse[];
  } | null) {
    this.searchResults = results;
  }

  // Выделение элементов
  setHighlightedFileId(fileId: string | null) {
    this.highlightedFileId = fileId;
  }

  setHighlightedDirectoryId(directoryId: string | null) {
    this.highlightedDirectoryId = directoryId;
  }

  setFileDirectoryId(directoryId: string | null) {
    this.fileDirectoryId = directoryId;
  }

  clearHighlight() {
    this.highlightedFileId = null;
    this.highlightedDirectoryId = null;
  }

  // UI состояние
  setLoading(loading: boolean) {
    this.loading = loading;
  }

  setError(error: string | null) {
    this.error = error;
  }

  setShowCreateForm(show: boolean) {
    this.showCreateForm = show;
  }

  // Навигация
  selectProject(projectId: string) {
    this.setCurrentProjectId(projectId);
    this.setCurrentPage('project-details');
  }

  backToDashboard() {
    this.setCurrentPage('dashboard');
    this.setCurrentProjectId(null);
    this.clearHighlight();
    this.setFileDirectoryId(null);
  }

  // Поиск и навигация
  handleFileClick(file: FileResponse) {
    this.setCurrentProjectId(file.project_id);
    this.setHighlightedFileId(file.id);
    this.setHighlightedDirectoryId(null);
    this.setFileDirectoryId(file.directory_id);
    this.setCurrentPage('project-details');
    this.setShowSearch(false);
  }

  handleProjectClick(project: ProjectResponse) {
    this.selectProject(project.id);
    this.setShowSearch(false);
  }

  handleDirectoryClick(directory: DirectoryResponse) {
    this.setCurrentProjectId(directory.project_id);
    this.setHighlightedDirectoryId(directory.id);
    this.setHighlightedFileId(null);
    this.setCurrentPage('project-details');
    this.setShowSearch(false);
  }

  // Очистка данных
  clearAllData() {
    this.projects = [];
    this.files = [];
    this.directories = [];
    this.currentDirectoryId = null;
    this.searchResults = null;
    this.clearHighlight();
    this.setFileDirectoryId(null);
  }

  // Геттеры
  get currentProject() {
    return this.projects.find(p => p.id === this.currentProjectId) || null;
  }

  get currentDirectoryFiles() {
    if (!this.currentDirectoryId) {
      return this.files.filter(f => !f.directory_id);
    }
    return this.files.filter(f => f.directory_id === this.currentDirectoryId);
  }

  get currentDirectorySubdirectories() {
    if (!this.currentDirectoryId) {
      return this.directories.filter(d => !d.parent_id);
    }
    return this.directories.filter(d => d.parent_id === this.currentDirectoryId);
  }
}

// Создаем единственный экземпляр store
export const appStore = new AppStore();
