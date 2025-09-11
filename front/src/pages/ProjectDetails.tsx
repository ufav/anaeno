import React, { useState, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { appStore, apiStore } from '../stores';
import type { ProjectResponse, FileResponse, DirectoryResponse, FileVersionResponse, PermissionCheckResponse, ResourceType } from '../api.d';
import FilePreview from '../components/FilePreview';
import BulkOperations from '../components/BulkOperations';
import BulkUpload from '../components/BulkUpload';
import PermissionManager from '../components/PermissionManager';
import FileMetadataEditor from '../components/FileMetadataEditor';
import ActivityLogModal from '../components/ActivityLogModal';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  Paper,
  Button,
  IconButton,
  Chip,
  TextField,
  Breadcrumbs,
  Link,
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
} from '@mui/material';
import { 
  Download, 
  Delete, 
  CloudUpload, 
  ArrowBack, 
  FolderOpen, 
  Folder, 
  InsertDriveFile,
  ExpandMore,
  ChevronRight,
  CreateNewFolder,
  History,
  RestoreFromTrash,
  Visibility,
  Security,
  Edit,
  Timeline
} from '@mui/icons-material';

interface ProjectDetailsProps {
  projectId: string;
  onBack: () => void;
  highlightedFileId?: string | null;
  highlightedDirectoryId?: string | null;
  fileDirectoryId?: string | null;
  onClearHighlight?: () => void;
}

const ProjectDetails: React.FC<ProjectDetailsProps> = observer(({ 
  projectId, 
  onBack, 
  highlightedFileId, 
  highlightedDirectoryId,
  fileDirectoryId,
  onClearHighlight 
}) => {
  const [projectData, setProjectData] = useState<ProjectResponse | null>(null);
  const [projectFiles, setProjectFiles] = useState<FileResponse[] | null>(null);
  const [projectDirectories, setProjectDirectories] = useState<DirectoryResponse[] | null>(null);
  const [currentDirectoryId, setCurrentDirectoryId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [showCreateDirectory, setShowCreateDirectory] = useState(false);
  const [newDirectoryName, setNewDirectoryName] = useState('');
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [selectedFileVersions, setSelectedFileVersions] = useState<FileVersionResponse[]>([]);
  const [showVersions, setShowVersions] = useState<string | null>(null);
  const [versionFile, setVersionFile] = useState<File | null>(null);
  const [previewFile, setPreviewFile] = useState<FileResponse | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  
  // Состояние для прав доступа
  const [permissions, setPermissions] = useState<PermissionCheckResponse | null>(null);
  const [filePermissions, setFilePermissions] = useState<Map<string, PermissionCheckResponse>>(new Map());
  const [showPermissionManager, setShowPermissionManager] = useState(false);
  
  // Состояние для редактора метаданных
  const [showMetadataEditor, setShowMetadataEditor] = useState(false);
  const [editingFile, setEditingFile] = useState<FileResponse | null>(null);
  
  // Состояние для журнала активности
  const [showActivityLog, setShowActivityLog] = useState(false);
  
  // Состояние для сортировки файлов
  const [sortField, setSortField] = useState<keyof FileResponse | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  
  // Состояние для поиска файлов
  const [fileSearchQuery, setFileSearchQuery] = useState('');
  const [permissionResourceType, setPermissionResourceType] = useState<ResourceType>('project');
  const [permissionResourceId, setPermissionResourceId] = useState<string>('');
  const [permissionResourceName, setPermissionResourceName] = useState<string>('');

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      
      const [projectData, files, directories, projectPermissions] = await Promise.all([
        apiStore.getProject(projectId),
        apiStore.getProjectFiles(projectId, currentDirectoryId || undefined),
        apiStore.getProjectDirectories(projectId),
        apiStore.checkPermission('project', projectId)
      ]);
      
      
      setProjectData(projectData);
      setProjectFiles(files);
      setProjectDirectories(directories);
      setPermissions(projectPermissions);
      
      // Загружаем права доступа для каждого файла
      const filePermissionsMap = new Map<string, PermissionCheckResponse>();
      for (const file of files) {
        try {
          const filePermission = await apiStore.checkPermission('file', file.id);
          filePermissionsMap.set(file.id, filePermission);
        } catch (error) {
          console.warn(`Не удалось загрузить права для файла ${file.id}:`, error);
        }
      }
      setFilePermissions(filePermissionsMap);
      
      // Обновляем данные в store
      appStore.setFiles(files);
      appStore.setDirectories(directories);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Не удалось загрузить данные проекта.');
      console.error('Ошибка при получении данных проекта:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [projectId, currentDirectoryId]);

  // Автоматически сбрасываем выделение через 3 секунды
  useEffect(() => {
    if ((highlightedFileId || highlightedDirectoryId) && onClearHighlight) {
      const timer = setTimeout(() => {
        onClearHighlight();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [highlightedFileId, highlightedDirectoryId, onClearHighlight]);

  // Автоматически переключаемся на найденную папку
  useEffect(() => {
    if (highlightedDirectoryId && projectDirectories) {
      // Находим папку в дереве и разворачиваем родительские папки
      const findAndExpandParent = (dirs: any[], targetId: string, parentIds: string[] = []): string[] => {
        for (const dir of dirs) {
          if (dir.id === targetId) {
            return parentIds;
          }
          if (dir.children && dir.children.length > 0) {
            const found = findAndExpandParent(dir.children, targetId, [...parentIds, dir.id]);
            if (found.length > 0) {
              return found;
            }
          }
        }
        return [];
      };

      const parentIds = findAndExpandParent(buildFolderTree(), highlightedDirectoryId);
      if (parentIds.length > 0) {
        setExpandedFolders(prev => new Set([...prev, ...parentIds]));
      }
    }
  }, [highlightedDirectoryId, projectDirectories]);

  // Автоматически переходим в папку файла
  useEffect(() => {
    if (fileDirectoryId && fileDirectoryId !== currentDirectoryId) {
      setCurrentDirectoryId(fileDirectoryId);
    }
  }, [fileDirectoryId, currentDirectoryId]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      setSelectedFile(event.target.files[0]);
    }
  };

  const handleFileUpload = async () => {
    if (!selectedFile) {
      setUploadMessage('Пожалуйста, выберите файл.');
      return;
    }
    
    // Проверяем права на запись
    if (!permissions?.can_write) {
      setUploadMessage('У вас нет прав на загрузку файлов в этот проект.');
      return;
    }
    
    setUploadMessage(null);
    try {
      await apiStore.uploadFile(projectId, selectedFile, currentDirectoryId || undefined);
      setUploadMessage('Файл успешно загружен!');
      setSelectedFile(null);
      fetchData(); // Обновляем список файлов
    } catch (error: any) {
      setUploadMessage(`Ошибка загрузки файла: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
      console.error('Ошибка при загрузке файла:', error);
    }
  };

  const handleCreateDirectory = async () => {
    if (!newDirectoryName.trim()) {
      setUploadMessage('Пожалуйста, введите название директории.');
      return;
    }
    setUploadMessage(null);
    try {
      await apiStore.createDirectory(projectId, newDirectoryName.trim(), currentDirectoryId || undefined);
      setUploadMessage('Директория успешно создана!');
      setNewDirectoryName('');
      setShowCreateDirectory(false);
      
      // Автоматически разворачиваем родительскую папку, если создаем подпапку
      if (currentDirectoryId) {
        setExpandedFolders(prev => new Set([...prev, currentDirectoryId]));
      }
      
      fetchData(); // Обновляем список директорий
    } catch (error: any) {
      setUploadMessage(`Ошибка создания директории: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
      console.error('Ошибка при создании директории:', error);
    }
  };

  // const handleDirectoryClick = (directoryId: string) => {
  //   setCurrentDirectoryId(directoryId);
  //   // fetchData() будет вызван автоматически через useEffect
  // };

  const handleBackToRoot = () => {
    setCurrentDirectoryId(null);
    // fetchData() будет вызван автоматически через useEffect
  };

  const toggleFolder = (folderId: string) => {
    setExpandedFolders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(folderId)) {
        newSet.delete(folderId);
      } else {
        newSet.add(folderId);
      }
      return newSet;
    });
  };

  const handleFolderClick = (folderId: string) => {
    setCurrentDirectoryId(folderId);
  };

  // Компонент для отображения дерева папок
  const renderFolderTree = (folders: any[]) => {
    return folders.map(folder => (
      <Box key={folder.id}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            py: 0.5,
            px: 1,
            cursor: 'pointer',
            borderRadius: 1,
            '&:hover': {
              backgroundColor: 'action.hover',
            },
            backgroundColor: currentDirectoryId === folder.id ? 'primary.light' : 
                            highlightedDirectoryId === folder.id ? 'warning.light' : 'transparent',
            color: currentDirectoryId === folder.id ? 'primary.contrastText' : 
                   highlightedDirectoryId === folder.id ? 'warning.contrastText' : 'text.primary',
            border: highlightedDirectoryId === folder.id ? '2px solid' : 'none',
            borderColor: highlightedDirectoryId === folder.id ? 'warning.main' : 'transparent',
            animation: highlightedDirectoryId === folder.id ? 'pulse 1s ease-in-out' : 'none',
            '@keyframes pulse': {
              '0%': { transform: 'scale(1)' },
              '50%': { transform: 'scale(1.02)' },
              '100%': { transform: 'scale(1)' }
            },
          }}
          onClick={() => handleFolderClick(folder.id)}
        >
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              toggleFolder(folder.id);
            }}
            sx={{ mr: 0.5, p: 0.25 }}
          >
            {folder.children.length > 0 ? (
              folder.isExpanded ? <ExpandMore fontSize="small" /> : <ChevronRight fontSize="small" />
            ) : (
              <Box sx={{ width: 20, height: 20 }} />
            )}
          </IconButton>
          <Box sx={{ ml: folder.level * 2 }}>
            {folder.isExpanded ? <FolderOpen fontSize="small" /> : <Folder fontSize="small" />}
          </Box>
          <Typography variant="body2" sx={{ ml: 1, flex: 1 }}>
            {folder.name}
          </Typography>
        </Box>
        {folder.isExpanded && folder.children.length > 0 && (
          <Box sx={{ ml: 2 }}>
            {renderFolderTree(folder.children)}
          </Box>
        )}
      </Box>
    ));
  };

  // Функция для построения дерева папок
  const buildFolderTree = () => {
    if (!projectDirectories) return [];

    const rootFolders = projectDirectories.filter(dir => dir.parent_id === null);
    
    const buildTree = (folders: DirectoryResponse[], level: number = 0): any[] => {
      return folders.map(folder => {
        const children = projectDirectories.filter(dir => dir.parent_id === folder.id);
        return {
          ...folder,
          level,
          children: buildTree(children, level + 1),
          isExpanded: expandedFolders.has(folder.id)
        };
      });
    };

    return buildTree(rootFolders);
  };

  // Функция для получения пути к текущей директории
  const getCurrentPath = () => {
    if (!currentDirectoryId || !projectDirectories) {
      return [{ name: 'Корневая директория', id: null }];
    }

    const path = [];
    let currentDir = projectDirectories.find(dir => dir.id === currentDirectoryId);
    
    // Строим путь от текущей директории к корню
    while (currentDir) {
      path.unshift({ name: currentDir.name, id: currentDir.id });
      currentDir = projectDirectories.find(dir => dir.id === currentDir?.parent_id);
    }
    
    // Добавляем корневую директорию в начало
    path.unshift({ name: 'Корневая директория', id: null });
    
    return path;
  };

  const handleFileDownload = async (fileId: string, fileName: string) => {
    try {
      const blob = await apiStore.downloadFile(projectId, fileId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error: any) {
      console.error('Ошибка при скачивании файла:', error);
      setUploadMessage(`Ошибка скачивания файла: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
    }
  };

  const handleFileDelete = async (fileId: string) => {
    if (!window.confirm('Вы уверены, что хотите удалить этот файл?')) {
      return;
    }
    
    // Проверяем права на удаление файла
    const filePermission = filePermissions.get(fileId);
    if (!filePermission?.can_delete) {
      setUploadMessage('У вас нет прав на удаление этого файла.');
      return;
    }
    
    try {
      await apiStore.deleteFile(projectId, fileId);
      setUploadMessage('Файл успешно удален!');
      fetchData(); // Обновляем список файлов
    } catch (error: any) {
      setUploadMessage(`Ошибка удаления файла: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
      console.error('Ошибка при удалении файла:', error);
    }
  };

  const handleShowVersions = async (fileId: string) => {
    try {
      const versions = await apiStore.getFileVersions(projectId, fileId);
      setSelectedFileVersions(versions);
      setShowVersions(fileId);
    } catch (error: any) {
      console.error('Ошибка при получении версий файла:', error);
      setUploadMessage(`Ошибка загрузки версий: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
    }
  };

  const handleVersionFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      setVersionFile(event.target.files[0]);
    }
  };

  const handleCreateVersion = async () => {
    if (!versionFile || !showVersions) {
      setUploadMessage('Пожалуйста, выберите файл для новой версии.');
      return;
    }
    setUploadMessage(null);
    try {
      await apiStore.createFileVersion(projectId, showVersions, versionFile);
      setUploadMessage('Новая версия файла успешно создана!');
      setVersionFile(null);
      // Обновляем список версий
      const versions = await apiStore.getFileVersions(projectId, showVersions);
      setSelectedFileVersions(versions);
      // Обновляем список файлов
      fetchData();
    } catch (error: any) {
      setUploadMessage(`Ошибка создания версии: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
      console.error('Ошибка при создании версии файла:', error);
    }
  };

  const handleDownloadVersion = async (versionId: string, fileName: string, versionNumber: number) => {
    try {
      const blob = await apiStore.downloadFileVersion(projectId, showVersions!, versionId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `v${versionNumber}_${fileName}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error: any) {
      console.error('Ошибка при скачивании версии файла:', error);
      setUploadMessage(`Ошибка скачивания версии: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
    }
  };

  const handleRestoreVersion = async (versionId: string, versionNumber: number) => {
    if (window.confirm(`Вы уверены, что хотите восстановить файл до версии ${versionNumber}?`)) {
      try {
        await apiStore.restoreFileVersion(projectId, showVersions!, versionId);
        setUploadMessage(`Файл успешно восстановлен до версии ${versionNumber}!`);
        // Обновляем список версий
        const versions = await apiStore.getFileVersions(projectId, showVersions!);
        setSelectedFileVersions(versions);
        // Обновляем список файлов
        fetchData();
      } catch (error: any) {
        setUploadMessage(`Ошибка восстановления версии: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
        console.error('Ошибка при восстановлении версии файла:', error);
      }
    }
  };

  const handlePreviewFile = (file: FileResponse) => {
    setPreviewFile(file);
    setShowPreview(true);
  };

  const handleClosePreview = () => {
    setShowPreview(false);
    setPreviewFile(null);
  };

  // Массовые операции
  const handleFileSelect = (fileId: string, selected: boolean) => {
    setSelectedFiles(prev => {
      const newSet = new Set(prev);
      if (selected) {
        newSet.add(fileId);
      } else {
        newSet.delete(fileId);
      }
      return newSet;
    });
  };

  const handleClearSelection = () => {
    setSelectedFiles(new Set());
  };

  const handleBulkUpload = async (files: File[], directoryId?: string) => {
    // Проверяем права на запись
    if (!permissions?.can_write) {
      setUploadMessage('У вас нет прав на загрузку файлов в этот проект.');
      return;
    }
    
    try {
      await apiStore.bulkUploadFiles(projectId, files, directoryId);
      setUploadMessage(`Успешно загружено ${files.length} файл(ов)!`);
      fetchData();
    } catch (error: any) {
      setUploadMessage(`Ошибка массовой загрузки: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
    }
  };

  const handleBulkDelete = async (fileIds: string[]) => {
    // Проверяем права на удаление для каждого файла
    for (const fileId of fileIds) {
      const filePermission = filePermissions.get(fileId);
      if (!filePermission?.can_delete) {
        setUploadMessage(`У вас нет прав на удаление файла ${fileId}.`);
        return;
      }
    }
    
    try {
      await apiStore.bulkDeleteFiles(projectId, fileIds);
      setUploadMessage(`Успешно удалено ${fileIds.length} файл(ов)!`);
      fetchData();
    } catch (error: any) {
      setUploadMessage(`Ошибка массового удаления: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
    }
  };

  const handleBulkMove = async (fileIds: string[], targetDirectoryId: string | null) => {
    // Проверяем права на запись для каждого файла
    for (const fileId of fileIds) {
      const filePermission = filePermissions.get(fileId);
      if (!filePermission?.can_write) {
        setUploadMessage(`У вас нет прав на перемещение файла ${fileId}.`);
        return;
      }
    }
    
    try {
      await apiStore.bulkMoveFiles(projectId, fileIds, targetDirectoryId);
      setUploadMessage(`Успешно перемещено ${fileIds.length} файл(ов)!`);
      
      // Очищаем выделение
      setSelectedFiles(new Set());
      
      // Обновляем данные
      await fetchData();
    } catch (error: any) {
      setUploadMessage(`Ошибка массового перемещения: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
    }
  };

  const handleBulkDownload = async (fileIds: string[]) => {
    // Проверяем права на чтение для каждого файла
    for (const fileId of fileIds) {
      const filePermission = filePermissions.get(fileId);
      if (!filePermission?.can_read) {
        setUploadMessage(`У вас нет прав на скачивание файла ${fileId}.`);
        return;
      }
    }
    
    try {
      await apiStore.bulkDownloadFiles(projectId, fileIds);
      setUploadMessage(`Начинается скачивание ${fileIds.length} файл(ов)!`);
    } catch (error: any) {
      setUploadMessage(`Ошибка массового скачивания: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
    }
  };

  // Функции для управления правами доступа
  const handleOpenPermissionManager = (resourceType: ResourceType, resourceId: string, resourceName: string) => {
    setPermissionResourceType(resourceType);
    setPermissionResourceId(resourceId);
    setPermissionResourceName(resourceName);
    setShowPermissionManager(true);
  };

  const handleClosePermissionManager = () => {
    setShowPermissionManager(false);
    setPermissionResourceType('project');
    setPermissionResourceId('');
    setPermissionResourceName('');
  };

  const handleEditMetadata = (file: FileResponse) => {
    setEditingFile(file);
    setShowMetadataEditor(true);
  };

  const handleCloseMetadataEditor = () => {
    setShowMetadataEditor(false);
    setEditingFile(null);
  };

  const handleMetadataUpdate = (updatedFile: FileResponse) => {
    if (projectFiles) {
      const updatedFiles = projectFiles.map(f => 
        f.id === updatedFile.id ? updatedFile : f
      );
      setProjectFiles(updatedFiles);
    }
  };

  const handleShowActivityLog = () => {
    setShowActivityLog(true);
  };

  const handleCloseActivityLog = () => {
    setShowActivityLog(false);
  };

  const handleSort = (field: keyof FileResponse) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const getFilteredAndSortedFiles = () => {
    if (!projectFiles) return [];
    
    let filteredFiles = projectFiles;
    
    // Фильтрация по поисковому запросу
    if (fileSearchQuery.trim()) {
      const query = fileSearchQuery.toLowerCase();
      filteredFiles = projectFiles.filter(file => 
        file.name.toLowerCase().includes(query) ||
        (file.author && file.author.toLowerCase().includes(query)) ||
        (file.description && file.description.toLowerCase().includes(query)) ||
        (file.tags && file.tags.toLowerCase().includes(query)) ||
        (file.file_type && file.file_type.toLowerCase().includes(query))
      );
    }
    
    // Сортировка
    if (sortField) {
      filteredFiles = [...filteredFiles].sort((a, b) => {
        const aValue = a[sortField];
        const bValue = b[sortField];
        
        if (aValue === null || aValue === undefined) return 1;
        if (bValue === null || bValue === undefined) return -1;
        
        if (typeof aValue === 'string' && typeof bValue === 'string') {
          return sortDirection === 'asc' 
            ? aValue.localeCompare(bValue)
            : bValue.localeCompare(aValue);
        }
        
        if (typeof aValue === 'number' && typeof bValue === 'number') {
          return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
        }
        
        return 0;
      });
    }
    
    return filteredFiles;
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ mt: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ 
      display: 'flex', 
      flexDirection: 'column', 
      gap: 4,
      minHeight: '100%',
      width: '100%',
      maxWidth: '100%'
    }}>
      {/* Заголовок проекта */}
      <Box sx={{ 
        bgcolor: 'white', 
        p: 4, 
        borderRadius: 2, 
        boxShadow: 1 
      }}>
        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          flexWrap: 'wrap',
          gap: 2,
          mb: 2
        }}>
          <Button
            startIcon={<ArrowBack />}
            onClick={onBack}
            variant="outlined"
            size="large"
          >
            Назад к проектам
          </Button>
          <Box sx={{ flex: 1, minWidth: 200 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Typography variant="h4" component="h1" color="primary">
                {projectData?.name}
              </Typography>
              {permissions?.can_manage_permissions && (
                <IconButton
                  onClick={() => handleOpenPermissionManager('project', projectId, projectData?.name || 'Проект')}
                  color="primary"
                  title="Управление правами доступа"
                >
                  <Security />
                </IconButton>
              )}
              <IconButton
                onClick={handleShowActivityLog}
                color="info"
                title="Журнал активности"
              >
                <Timeline />
              </IconButton>
            </Box>
            {currentDirectoryId && (
              <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
                📁 В папке: {projectDirectories?.find(dir => dir.id === currentDirectoryId)?.name}
              </Typography>
            )}
          </Box>
          {(highlightedFileId || highlightedDirectoryId) && onClearHighlight && (
            <Chip
              label={highlightedFileId ? "Найденный файл выделен" : "Найденная папка выделена"}
              color="warning"
              onDelete={onClearHighlight}
              variant="outlined"
            />
          )}
        </Box>
        <Typography variant="body1" color="text.secondary">
          {projectData?.description || 'Нет описания'}
      </Typography>
      </Box>
      
      {/* Навигация по директориям - хлебные крошки */}
      <Paper elevation={1} sx={{ p: 2, mb: 3, bgcolor: 'grey.50' }}>
        <Typography variant="h6" gutterBottom>
          📁 Текущее расположение:
      </Typography>
        <Breadcrumbs aria-label="breadcrumb" sx={{ mb: 1 }}>
          {getCurrentPath().map((item, index) => (
            <Link
              key={item.id || 'root'}
              component="button"
              variant="body2"
              onClick={() => {
                if (item.id === null) {
                  handleBackToRoot();
                } else {
                  setCurrentDirectoryId(item.id);
                }
              }}
              sx={{
                textDecoration: 'none',
                '&:hover': {
                  textDecoration: 'underline',
                },
                color: index === getCurrentPath().length - 1 ? 'text.primary' : 'primary.main',
                fontWeight: index === getCurrentPath().length - 1 ? 'bold' : 'normal',
              }}
            >
              {item.name}
            </Link>
          ))}
        </Breadcrumbs>
        {currentDirectoryId && (
          <Button 
            variant="outlined" 
            size="small"
            onClick={handleBackToRoot}
            startIcon={<ArrowBack />}
          >
            Назад к корневой директории
          </Button>
        )}
      </Paper>
      {/* Секция загрузки файлов */}
      <Box sx={{ 
        bgcolor: 'white', 
        p: 4, 
        borderRadius: 2, 
        boxShadow: 1 
      }}>
        <Typography variant="h5" component="h2" gutterBottom color="primary">
          📤 Загрузить файл
        </Typography>
        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 2, 
          flexWrap: 'wrap',
          mb: 2
        }}>
          <Button
            variant="outlined"
            component="label"
            startIcon={<CloudUpload />}
            size="large"
          >
            Выбрать файл
          <input
            type="file"
              hidden
            onChange={handleFileChange}
          />
          </Button>
          <Button
            variant="contained"
            onClick={handleFileUpload}
            disabled={!selectedFile || !permissions?.can_write}
            startIcon={<CloudUpload />}
            size="large"
            title={!permissions?.can_write ? 'У вас нет прав на загрузку файлов' : 'Загрузить файл'}
          >
            Загрузить
          </Button>
          <Button
            variant="outlined"
            onClick={() => setShowBulkUpload(true)}
            color="primary"
            size="large"
            startIcon={<CloudUpload />}
            disabled={!permissions?.can_write}
            title={!permissions?.can_write ? 'У вас нет прав на загрузку файлов' : 'Массовая загрузка файлов'}
          >
            Массовая загрузка
          </Button>
          <Button
            variant="outlined"
            onClick={() => setShowCreateDirectory(true)}
            color="secondary"
            size="large"
            startIcon={<CreateNewFolder />}
          >
            Создать папку
          </Button>
        </Box>
        {selectedFile && (
          <Chip 
            label={selectedFile.name} 
            onDelete={() => setSelectedFile(null)}
            color="primary"
            sx={{ mb: 2 }}
          />
        )}
        {uploadMessage && (
          <Alert severity={uploadMessage.includes('Ошибка') ? 'error' : 'success'}>
            {uploadMessage}
          </Alert>
        )}
      </Box>
      {/* Древовидное отображение папок и файлов */}
      <Box sx={{ 
        bgcolor: 'white', 
        p: 4, 
        borderRadius: 2, 
        boxShadow: 1 
      }}>
        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 2, 
          mb: 3,
          flexWrap: 'wrap'
        }}>
          <Typography variant="h5" component="h2" color="primary">
            📁 Структура проекта
          </Typography>
          <Chip 
            label={`${projectDirectories?.length || 0} папок, ${projectFiles?.length || 0} файлов`}
            color="primary"
            size="medium"
          />
        </Box>
        
        <Box sx={{ 
          display: 'flex', 
          gap: 3,
          minHeight: 400
        }}>
          {/* Левая панель - дерево папок */}
          <Box sx={{ 
            flex: '0 0 300px',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 1,
            p: 2,
            bgcolor: 'grey.50'
          }}>
            <Box sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              mb: 2,
              pb: 1,
              borderBottom: '1px solid',
              borderColor: 'divider'
            }}>
              <CreateNewFolder fontSize="small" sx={{ mr: 1 }} />
              <Typography variant="subtitle2" color="text.secondary">
                Папки
              </Typography>
            </Box>
            
            {/* Корневая папка */}
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                py: 0.5,
                px: 1,
                cursor: 'pointer',
                borderRadius: 1,
                '&:hover': {
                  backgroundColor: 'action.hover',
                },
                backgroundColor: currentDirectoryId === null ? 'primary.light' : 'transparent',
                color: currentDirectoryId === null ? 'primary.contrastText' : 'text.primary',
                mb: 1
              }}
              onClick={() => handleBackToRoot()}
            >
              <Box sx={{ width: 20, height: 20, mr: 0.5 }} />
              <Folder fontSize="small" />
              <Typography variant="body2" sx={{ ml: 1, flex: 1 }}>
                Корневая директория
              </Typography>
            </Box>
            
            {/* Дерево папок */}
            {projectDirectories && projectDirectories.length > 0 ? (
              renderFolderTree(buildFolderTree())
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                Папок нет
              </Typography>
            )}
          </Box>
          
          {/* Правая панель - файлы текущей директории */}
          <Box sx={{ 
            flex: 1,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 1,
            p: 2
          }}>
            <Box sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              mb: 2,
              pb: 1,
              borderBottom: '1px solid',
              borderColor: 'divider'
            }}>
              <InsertDriveFile fontSize="small" sx={{ mr: 1 }} />
              <Typography variant="subtitle2" color="text.secondary">
                Файлы {currentDirectoryId ? 'в выбранной папке' : 'в корневой директории'}
        </Typography>
            </Box>
            
            {/* Массовые операции */}
            <BulkOperations
              selectedFiles={selectedFiles}
              files={projectFiles || []}
              directories={projectDirectories || []}
              onClearSelection={handleClearSelection}
              onBulkDelete={handleBulkDelete}
              onBulkMove={handleBulkMove}
              onBulkDownload={handleBulkDownload}
              onRefresh={fetchData}
            />
            
        {/* Поиск файлов */}
        {projectFiles && projectFiles.length > 0 && (
          <Box sx={{ mt: 2, mb: 1 }}>
            <TextField
              fullWidth
              placeholder="Поиск файлов по названию, автору, описанию, тегам..."
              value={fileSearchQuery}
              onChange={(e) => setFileSearchQuery(e.target.value)}
              size="small"
              sx={{ maxWidth: 600 }}
            />
          </Box>
        )}
            
        {projectFiles && projectFiles.length > 0 ? (
          <TableContainer component={Paper} sx={{ mt: 2 }}>
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell padding="checkbox">
                    <Checkbox
                      indeterminate={selectedFiles.size > 0 && selectedFiles.size < (projectFiles?.length || 0)}
                      checked={(projectFiles?.length || 0) > 0 && selectedFiles.size === (projectFiles?.length || 0)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          projectFiles?.forEach(file => selectedFiles.add(file.id));
                        } else {
                          selectedFiles.clear();
                        }
                        setSelectedFiles(new Set(selectedFiles));
                      }}
                    />
                  </TableCell>
                  <TableCell 
                    sx={{ cursor: 'pointer', userSelect: 'none' }}
                    onClick={() => handleSort('name')}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      Название
                      {sortField === 'name' && (
                        <Typography variant="caption">
                          {sortDirection === 'asc' ? '↑' : '↓'}
                        </Typography>
                      )}
                    </Box>
                  </TableCell>
                  <TableCell 
                    sx={{ cursor: 'pointer', userSelect: 'none' }}
                    onClick={() => handleSort('size_bytes')}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      Размер
                      {sortField === 'size_bytes' && (
                        <Typography variant="caption">
                          {sortDirection === 'asc' ? '↑' : '↓'}
                        </Typography>
                      )}
                    </Box>
                  </TableCell>
                  <TableCell>Тип</TableCell>
                  <TableCell 
                    sx={{ cursor: 'pointer', userSelect: 'none' }}
                    onClick={() => handleSort('author')}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      Автор
                      {sortField === 'author' && (
                        <Typography variant="caption">
                          {sortDirection === 'asc' ? '↑' : '↓'}
                        </Typography>
                      )}
                    </Box>
                  </TableCell>
                  <TableCell>Теги</TableCell>
                  <TableCell>Описание</TableCell>
                  <TableCell 
                    sx={{ cursor: 'pointer', userSelect: 'none' }}
                    onClick={() => handleSort('created_at')}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      Дата создания
                      {sortField === 'created_at' && (
                        <Typography variant="caption">
                          {sortDirection === 'asc' ? '↑' : '↓'}
                        </Typography>
                      )}
                    </Box>
                  </TableCell>
                  <TableCell align="center">Действия</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {getSortedFiles()?.map((file) => (
                  <TableRow
                    key={file.id}
                    hover
                    selected={highlightedFileId === file.id}
                    sx={{
                      bgcolor: highlightedFileId === file.id ? 'warning.light' : 'inherit',
                      animation: highlightedFileId === file.id ? 'pulse 1s ease-in-out' : 'none',
                      '@keyframes pulse': {
                        '0%': { transform: 'scale(1)' },
                        '50%': { transform: 'scale(1.01)' },
                        '100%': { transform: 'scale(1)' }
                      }
                    }}
                  >
                    <TableCell padding="checkbox">
                      <Checkbox
                        checked={selectedFiles.has(file.id)}
                        onChange={(e) => handleFileSelect(file.id, e.target.checked)}
                      />
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <InsertDriveFile color="primary" />
                        <Typography variant="body2" fontWeight="medium">
                          {file.name}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {(file.size_bytes / 1024).toFixed(1)} КБ
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {file.file_type || 'Неизвестно'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {file.author || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {file.tags ? (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          {file.tags.split(',').slice(0, 3).map((tag, index) => (
                            <Chip
                              key={index}
                              label={tag.trim()}
                              size="small"
                              variant="outlined"
                              sx={{ fontSize: '0.7rem', height: 20 }}
                            />
                          ))}
                          {file.tags.split(',').length > 3 && (
                            <Typography variant="caption" color="text.secondary">
                              +{file.tags.split(',').length - 3}
                            </Typography>
                          )}
                        </Box>
                      ) : (
                        <Typography variant="body2" color="text.secondary">-</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Tooltip title={file.description || ''} arrow>
                        <Typography 
                          variant="body2" 
                          color="text.secondary"
                          sx={{
                            maxWidth: 200,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {file.description || '-'}
                        </Typography>
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {new Date(file.created_at).toLocaleDateString('ru-RU')}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                        <Tooltip title="Предварительный просмотр">
                          <IconButton
                            onClick={() => handlePreviewFile(file)}
                            color="info"
                            size="small"
                          >
                            <Visibility fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Скачать файл">
                          <IconButton
                            onClick={() => handleFileDownload(file.id, file.name)}
                            color="primary"
                            size="small"
                          >
                            <Download fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="История версий">
                          <IconButton
                            onClick={() => handleShowVersions(file.id)}
                            color="secondary"
                            size="small"
                          >
                            <History fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {filePermissions.get(file.id)?.can_manage_permissions && (
                          <Tooltip title="Права доступа к файлу">
                            <IconButton
                              onClick={() => handleOpenPermissionManager('file', file.id, file.name)}
                              color="warning"
                              size="small"
                            >
                              <Security fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Редактировать метаданные">
                          <IconButton
                            onClick={() => handleEditMetadata(file)}
                            color="info"
                            size="small"
                          >
                            <Edit fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Удалить файл">
                          <IconButton
                            onClick={() => handleFileDelete(file.id)}
                            color="error"
                            size="small"
                          >
                            <Delete fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <Box sx={{ 
            textAlign: 'center', 
            py: 6,
            bgcolor: 'grey.50',
            borderRadius: 1,
            border: '2px dashed',
            borderColor: 'grey.300',
            mt: 2
          }}>
            <InsertDriveFile sx={{ fontSize: 48, color: 'grey.400', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">
              В этой папке нет файлов
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Загрузите файлы с помощью формы выше
            </Typography>
          </Box>
        )}
          </Box>
        </Box>
      </Box>


      {/* Модальное окно создания директории */}
      {showCreateDirectory && (
        <Box sx={{ 
          bgcolor: 'white', 
          p: 4, 
          borderRadius: 2, 
          boxShadow: 3,
          border: '2px solid', 
          borderColor: 'primary.main' 
        }}>
          <Typography variant="h5" gutterBottom color="primary">
            📁 Создать новую папку
          </Typography>
          <Box sx={{ 
            display: 'flex', 
            gap: 2, 
            mt: 3,
            flexWrap: 'wrap',
            alignItems: 'center'
          }}>
            <TextField
              fullWidth
              label="Название папки"
              value={newDirectoryName}
              onChange={(e) => setNewDirectoryName(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  handleCreateDirectory();
                }
              }}
              sx={{ minWidth: 300 }}
            />
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button
                variant="contained"
                onClick={handleCreateDirectory}
                disabled={!newDirectoryName.trim()}
                size="large"
              >
                Создать
              </Button>
              <Button
                variant="outlined"
                onClick={() => {
                  setShowCreateDirectory(false);
                  setNewDirectoryName('');
                }}
                size="large"
              >
                Отмена
              </Button>
            </Box>
          </Box>
        </Box>
      )}

      {/* Модальное окно версий файла */}
      {showVersions && (
        <Box sx={{ 
          bgcolor: 'white', 
          p: 4, 
          borderRadius: 2, 
          boxShadow: 3,
          border: '2px solid', 
          borderColor: 'secondary.main',
          mt: 4
        }}>
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            mb: 3
          }}>
            <Typography variant="h5" color="secondary">
              📋 История версий файла
            </Typography>
            <Button
              variant="outlined"
              onClick={() => {
                setShowVersions(null);
                setSelectedFileVersions([]);
                setVersionFile(null);
              }}
            >
              Закрыть
            </Button>
          </Box>

          {/* Создание новой версии */}
          <Box sx={{ 
            bgcolor: 'grey.50', 
            p: 3, 
            borderRadius: 1, 
            mb: 3 
          }}>
            <Typography variant="h6" gutterBottom>
              Создать новую версию
            </Typography>
            <Box sx={{ 
              display: 'flex', 
              gap: 2, 
              alignItems: 'center',
              flexWrap: 'wrap'
            }}>
              <Button
                variant="outlined"
                component="label"
                startIcon={<CloudUpload />}
              >
                Выбрать файл
                <input
                  type="file"
                  hidden
                  onChange={handleVersionFileChange}
                />
              </Button>
              <Button
                variant="contained"
                onClick={handleCreateVersion}
                disabled={!versionFile}
                startIcon={<CloudUpload />}
              >
                Загрузить версию
              </Button>
              {versionFile && (
                <Chip 
                  label={versionFile.name} 
                  onDelete={() => setVersionFile(null)}
                  color="primary"
                />
              )}
            </Box>
          </Box>

          {/* Список версий */}
          <Box sx={{ maxHeight: 400, overflow: 'auto' }}>
            {selectedFileVersions.length > 0 ? (
              selectedFileVersions.map((version) => (
                <Paper
                  key={version.id}
                  elevation={1}
                  sx={{
                    p: 2,
                    mb: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Typography variant="h6" color="primary">
                      v{version.version_number}
                    </Typography>
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        {(version.size_bytes / 1024).toFixed(1)} КБ
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(version.created_at).toLocaleString()}
                      </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <IconButton
                      onClick={() => handleDownloadVersion(version.id, 'file', version.version_number)}
                      color="primary"
                      size="small"
                      title="Скачать версию"
                    >
                      <Download fontSize="small" />
                    </IconButton>
                    <IconButton
                      onClick={() => handleRestoreVersion(version.id, version.version_number)}
                      color="secondary"
                      size="small"
                      title="Восстановить до этой версии"
                    >
                      <RestoreFromTrash fontSize="small" />
                    </IconButton>
                  </Box>
                </Paper>
              ))
            ) : (
              <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                Версий файла пока нет
              </Typography>
            )}
          </Box>
        </Box>
      )}

      {/* Предварительный просмотр файла */}
      <FilePreview
        open={showPreview}
        onClose={handleClosePreview}
        file={previewFile}
        projectId={projectId}
      />

      {/* Массовая загрузка файлов */}
      <BulkUpload
        open={showBulkUpload}
        onClose={() => setShowBulkUpload(false)}
        onUpload={handleBulkUpload}
        projectId={projectId}
        currentDirectoryId={currentDirectoryId}
      />

      {/* Управление правами доступа */}
      <PermissionManager
        open={showPermissionManager}
        onClose={handleClosePermissionManager}
        resourceType={permissionResourceType}
        resourceId={permissionResourceId}
        resourceName={permissionResourceName}
      />
      
      <FileMetadataEditor
        open={showMetadataEditor}
        onClose={handleCloseMetadataEditor}
        file={editingFile}
        projectId={projectId}
        onUpdate={handleMetadataUpdate}
      />
      
      <ActivityLogModal
        open={showActivityLog}
        onClose={handleCloseActivityLog}
        resourceType="project"
        resourceId={projectId}
        resourceName={projectData?.name}
      />
    </Box>
  );
});

export default ProjectDetails;