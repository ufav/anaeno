import React, { useState, useEffect } from 'react';
import { projects, files, directories, fileVersions } from '../api';
import type { ProjectResponse, FileResponse, DirectoryResponse, FileVersionResponse } from '../api.d';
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
  RestoreFromTrash
} from '@mui/icons-material';

interface ProjectDetailsProps {
  projectId: string;
  onBack: () => void;
  highlightedFileId?: string | null;
  highlightedDirectoryId?: string | null;
  onClearHighlight?: () => void;
}

const ProjectDetails: React.FC<ProjectDetailsProps> = ({ 
  projectId, 
  onBack, 
  highlightedFileId, 
  highlightedDirectoryId,
  onClearHighlight 
}) => {
  console.log('🎯 ProjectDetails рендерится с highlightedFileId:', highlightedFileId, 'highlightedDirectoryId:', highlightedDirectoryId);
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

  const fetchData = async () => {
    try {
      const projectRes = await projects.getProjectDetails(projectId);
      setProjectData(projectRes.data);
      const filesRes = await files.getProjectFiles(projectId, currentDirectoryId || undefined);
      setProjectFiles(filesRes.data);
      const directoriesRes = await directories.getProjectDirectories(projectId);
      setProjectDirectories(directoriesRes.data);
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
    setUploadMessage(null);
    try {
      await files.uploadFile(projectId, selectedFile, currentDirectoryId || undefined);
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
      await directories.createDirectory(projectId, { 
        name: newDirectoryName.trim(),
        parent_id: currentDirectoryId || undefined
      });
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
      const response = await files.downloadFile(projectId, fileId);
      const url = window.URL.createObjectURL(new Blob([response.data]));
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
    try {
      await files.deleteFile(projectId, fileId);
      setUploadMessage('Файл успешно удален!');
      fetchData(); // Обновляем список файлов
    } catch (error: any) {
      setUploadMessage(`Ошибка удаления файла: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
      console.error('Ошибка при удалении файла:', error);
    }
  };

  const handleShowVersions = async (fileId: string) => {
    try {
      const response = await fileVersions.getFileVersions(projectId, fileId);
      setSelectedFileVersions(response.data);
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
      await fileVersions.createFileVersion(projectId, showVersions, versionFile);
      setUploadMessage('Новая версия файла успешно создана!');
      setVersionFile(null);
      // Обновляем список версий
      const response = await fileVersions.getFileVersions(projectId, showVersions);
      setSelectedFileVersions(response.data);
      // Обновляем список файлов
      fetchData();
    } catch (error: any) {
      setUploadMessage(`Ошибка создания версии: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
      console.error('Ошибка при создании версии файла:', error);
    }
  };

  const handleDownloadVersion = async (versionId: string, fileName: string, versionNumber: number) => {
    try {
      const response = await fileVersions.downloadFileVersion(projectId, showVersions!, versionId);
      const url = window.URL.createObjectURL(new Blob([response.data]));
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
        await fileVersions.restoreFileVersion(projectId, showVersions!, versionId);
        setUploadMessage(`Файл успешно восстановлен до версии ${versionNumber}!`);
        // Обновляем список версий
        const response = await fileVersions.getFileVersions(projectId, showVersions!);
        setSelectedFileVersions(response.data);
        // Обновляем список файлов
        fetchData();
      } catch (error: any) {
        setUploadMessage(`Ошибка восстановления версии: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
        console.error('Ошибка при восстановлении версии файла:', error);
      }
    }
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
            <Typography variant="h4" component="h1" color="primary">
              {projectData?.name}
            </Typography>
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
                  fetchData();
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
            disabled={!selectedFile}
            startIcon={<CloudUpload />}
            size="large"
          >
            Загрузить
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
            
        {projectFiles && projectFiles.length > 0 ? (
              <Box sx={{ 
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: 'repeat(2, 1fr)',
                  md: 'repeat(3, 1fr)',
                  lg: 'repeat(4, 1fr)'
                },
                gap: 2
              }}>
            {projectFiles.map((file) => (
                  <Paper
                    key={file.id}
                    elevation={highlightedFileId === file.id ? 4 : 1}
                    sx={{
                      p: 2,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease-in-out',
                      border: highlightedFileId === file.id ? '2px solid' : 'none',
                      borderColor: highlightedFileId === file.id ? 'warning.main' : 'transparent',
                      bgcolor: highlightedFileId === file.id ? 'warning.light' : 'background.paper',
                      animation: highlightedFileId === file.id ? 'pulse 1s ease-in-out' : 'none',
                      '@keyframes pulse': {
                        '0%': { transform: 'scale(1)' },
                        '50%': { transform: 'scale(1.02)' },
                        '100%': { transform: 'scale(1)' }
                      },
                      '&:hover': {
                        elevation: 3,
                        transform: 'translateY(-2px)',
                        border: '1px solid',
                        borderColor: 'primary.main'
                      }
                    }}
                  >
                    <Box sx={{ 
                      display: 'flex', 
                      flexDirection: 'column', 
                      alignItems: 'center',
                      textAlign: 'center'
                    }}>
                      <InsertDriveFile sx={{ fontSize: 32, color: 'primary.main', mb: 1 }} />
                      <Typography 
                        variant="body2" 
                        sx={{ 
                          fontWeight: 'bold', 
                          mb: 0.5,
                          wordBreak: 'break-word',
                          minHeight: 32,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden'
                        }}
                      >
                        {file.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ mb: 1 }}>
                        {(file.size_bytes / 1024).toFixed(1)} КБ
                      </Typography>
                      <Box sx={{ 
                        display: 'flex', 
                        gap: 0.5, 
                        justifyContent: 'center',
                        flexWrap: 'wrap'
                      }}>
                        <IconButton
                          onClick={() => handleFileDownload(file.id, file.name)}
                          color="primary"
                          size="small"
                          title="Скачать файл"
                        >
                          <Download fontSize="small" />
                        </IconButton>
                        <IconButton
                          onClick={() => handleShowVersions(file.id)}
                          color="secondary"
                          size="small"
                          title="История версий"
                        >
                          <History fontSize="small" />
                        </IconButton>
                        <IconButton
                          onClick={() => handleFileDelete(file.id)}
                          color="error"
                          size="small"
                          title="Удалить файл"
                        >
                          <Delete fontSize="small" />
                        </IconButton>
                      </Box>
                    </Box>
                  </Paper>
                ))}
              </Box>
            ) : (
              <Box sx={{ 
                textAlign: 'center', 
                py: 6,
                bgcolor: 'grey.50',
                borderRadius: 1,
                border: '2px dashed',
                borderColor: 'grey.300'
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
    </Box>
  );
};

export default ProjectDetails;