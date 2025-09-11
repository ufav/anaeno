import React, { useState, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import {
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  InputAdornment,
  Tabs,
  Tab,
  Typography,
  CircularProgress,
  Alert,
  Paper,
  List,
  ListItem,
  ListItemText,
  IconButton,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
} from '@mui/material';
import {
  Search,
  Folder,
  InsertDriveFile,
  Close,
  FilterList,
  Visibility,
} from '@mui/icons-material';
import { appStore, apiStore } from '../stores';
import FilePreview from './FilePreview';
import type { FileResponse, ProjectResponse, DirectoryResponse } from '../api.d';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onFileClick?: (file: FileResponse) => void;
  onProjectClick?: (project: ProjectResponse) => void;
  onDirectoryClick?: (directory: DirectoryResponse) => void;
}

const SearchModal: React.FC<SearchModalProps> = observer(({
  open,
  onClose,
  onFileClick,
  onProjectClick,
  onDirectoryClick,
}) => {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState(0);
  const [fileTypes, setFileTypes] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);
  const [previewFile, setPreviewFile] = useState<FileResponse | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const fileTypeOptions = [
    { value: 'pdf', label: 'PDF' },
    { value: 'jpg,jpeg,png,gif', label: 'Изображения' },
    { value: 'doc,docx', label: 'Word' },
    { value: 'xls,xlsx', label: 'Excel' },
    { value: 'txt,md', label: 'Текст' },
    { value: 'zip,rar', label: 'Архивы' },
  ];

  const performSearch = async () => {
    if (!query.trim()) {
      appStore.setSearchResults(null);
      setActiveTab(0);
      return;
    }

    try {
      const results = await apiStore.search(query);
      appStore.setSearchResults(results);
      setActiveTab(0); // Сбрасываем на первую вкладку при новом поиске
    } catch (err: any) {
      console.error('Ошибка поиска:', err);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (query.trim()) {
        performSearch();
      } else {
        // Если поисковая строка пустая, очищаем результаты
        appStore.setSearchResults(null);
        setActiveTab(0);
      }
    }, 300); // Задержка 300мс для дебаунса

    return () => clearTimeout(timeoutId);
  }, [query, fileTypes, dateFrom, dateTo]);

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const handleFileClick = (file: FileResponse) => {
    if (onFileClick) {
      onFileClick(file);
    }
  };

  const handleProjectClick = (project: ProjectResponse) => {
    if (onProjectClick) {
      onProjectClick(project);
    }
  };

  const handleDirectoryClick = (directory: DirectoryResponse) => {
    if (onDirectoryClick) {
      onDirectoryClick(directory);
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

  const clearFilters = () => {
    setFileTypes('');
    setDateFrom('');
    setDateTo('');
    // Также очищаем результаты поиска при очистке фильтров
    if (query.trim()) {
      performSearch();
    }
  };

  const renderFiles = () => {
    if (!appStore.searchResults?.files.length) {
      return (
        <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
          Файлы не найдены
        </Typography>
      );
    }

    return (
      <List>
        {appStore.searchResults.files.map((file) => (
          <ListItem
            key={file.id}
            component="div"
            sx={{ 
              borderRadius: 1, 
              mb: 1,
              display: 'flex',
              alignItems: 'center',
              '&:hover': {
                backgroundColor: 'action.hover'
              }
            }}
          >
            <InsertDriveFile color="primary" sx={{ mr: 2 }} />
            <ListItemText
              primary={file.name}
              secondary={`${(file.size_bytes / 1024).toFixed(1)} КБ • ${new Date(file.created_at).toLocaleDateString()}`}
              onClick={() => handleFileClick(file)}
              sx={{ cursor: 'pointer', flexGrow: 1 }}
            />
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Chip
                label={`v${file.current_version}`}
                size="small"
                color="primary"
                variant="outlined"
              />
              <IconButton
                onClick={(e) => {
                  e.stopPropagation();
                  handlePreviewFile(file);
                }}
                color="info"
                size="small"
                title="Предварительный просмотр"
              >
                <Visibility fontSize="small" />
              </IconButton>
            </Box>
          </ListItem>
        ))}
      </List>
    );
  };

  const renderProjects = () => {
    if (!appStore.searchResults?.projects.length) {
      return (
        <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
          Проекты не найдены
        </Typography>
      );
    }

    return (
      <List>
        {appStore.searchResults.projects.map((project) => (
          <ListItem
            key={project.id}
            component="div"
            onClick={() => handleProjectClick(project)}
            sx={{ 
              borderRadius: 1, 
              mb: 1,
              cursor: 'pointer',
              '&:hover': {
                backgroundColor: 'action.hover'
              }
            }}
          >
            <Folder color="secondary" sx={{ mr: 2 }} />
            <ListItemText
              primary={project.name}
              secondary={project.description || 'Без описания'}
            />
          </ListItem>
        ))}
      </List>
    );
  };

  const renderDirectories = () => {
    if (!appStore.searchResults?.directories.length) {
      return (
        <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
          Папки не найдены
        </Typography>
      );
    }

    return (
      <List>
        {appStore.searchResults.directories.map((directory) => (
          <ListItem
            key={directory.id}
            component="div"
            onClick={() => handleDirectoryClick(directory)}
            sx={{ 
              borderRadius: 1, 
              mb: 1,
              cursor: 'pointer',
              '&:hover': {
                backgroundColor: 'action.hover'
              }
            }}
          >
            <Folder color="action" sx={{ mr: 2 }} />
            <ListItemText
              primary={directory.name}
              secondary={new Date(directory.created_at).toLocaleDateString()}
            />
          </ListItem>
        ))}
      </List>
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      disableEnforceFocus
      disableAutoFocus
      disableRestoreFocus
      sx={{ 
        '& .MuiDialog-paper': { 
          height: '80vh' 
        } 
      }}
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6">🔍 Поиск по файлам и проектам</Typography>
          <Box>
            <IconButton
              onClick={() => setShowFilters(!showFilters)}
              color="primary"
              title="Фильтры"
            >
              <FilterList />
            </IconButton>
            <IconButton onClick={onClose}>
              <Close />
            </IconButton>
          </Box>
        </Box>
      </DialogTitle>

      <DialogContent>
        {/* Поисковая строка */}
        <TextField
          fullWidth
          placeholder="Введите поисковый запрос..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
              endAdornment: query && (
                <InputAdornment position="end">
                  <IconButton
                    onClick={() => setQuery('')}
                    edge="end"
                    size="small"
                    title="Очистить поиск"
                  >
                    <Close />
                  </IconButton>
                </InputAdornment>
              ),
            }
          }}
          sx={{ mb: 2 }}
        />

        {/* Фильтры */}
        {showFilters && (
          <Paper sx={{ p: 2, mb: 2, bgcolor: 'grey.50' }}>
            <Typography variant="subtitle2" gutterBottom>
              Фильтры поиска
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
              <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel>Тип файлов</InputLabel>
                <Select
                  value={fileTypes}
                  onChange={(e) => setFileTypes(e.target.value)}
                  label="Тип файлов"
                >
                  <MenuItem value="">Все типы</MenuItem>
                  {fileTypeOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                size="small"
                type="date"
                label="Дата от"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                slotProps={{
                  inputLabel: { shrink: true }
                }}
              />

              <TextField
                size="small"
                type="date"
                label="Дата до"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                slotProps={{
                  inputLabel: { shrink: true }
                }}
              />

              <Button size="small" onClick={clearFilters}>
                Очистить
              </Button>
            </Box>
          </Paper>
        )}

        {/* Результаты поиска */}
        {apiStore.loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        )}

        {apiStore.error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {apiStore.error}
          </Alert>
        )}

        {appStore.searchResults && !apiStore.loading && (
          <>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="subtitle1">
                Найдено результатов: {(appStore.searchResults?.files.length || 0) + (appStore.searchResults?.projects.length || 0) + (appStore.searchResults?.directories.length || 0)}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                По запросу: "{query}"
              </Typography>
            </Box>

            {(appStore.searchResults?.files.length || 0) + (appStore.searchResults?.projects.length || 0) + (appStore.searchResults?.directories.length || 0) > 0 ? (
              <>
                <Tabs value={activeTab} onChange={handleTabChange} sx={{ mb: 2 }}>
                  {appStore.searchResults?.files.length > 0 && (
                    <Tab label={`Файлы (${appStore.searchResults.files.length})`} />
                  )}
                  {appStore.searchResults?.projects.length > 0 && (
                    <Tab label={`Проекты (${appStore.searchResults.projects.length})`} />
                  )}
                  {appStore.searchResults?.directories.length > 0 && (
                    <Tab label={`Папки (${appStore.searchResults.directories.length})`} />
                  )}
                </Tabs>

            <Box sx={{ height: 400, overflow: 'auto' }}>
              {(() => {
                const tabs = [];
                if (appStore.searchResults?.files.length > 0) tabs.push('files');
                if (appStore.searchResults?.projects.length > 0) tabs.push('projects');
                if (appStore.searchResults?.directories.length > 0) tabs.push('directories');
                
                const currentTab = tabs[activeTab];
                
                switch (currentTab) {
                  case 'files':
                    return renderFiles();
                  case 'projects':
                    return renderProjects();
                  case 'directories':
                    return renderDirectories();
                  default:
                    return (
                      <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                        Нет результатов для отображения
                      </Typography>
                    );
                }
              })()}
            </Box>
              </>
            ) : (
              <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                По запросу "{query}" ничего не найдено
              </Typography>
            )}
          </>
        )}

        {!query && !apiStore.loading && (
          <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
            Введите поисковый запрос для начала поиска
          </Typography>
        )}
      </DialogContent>
      {/* Предварительный просмотр файла */}
      <FilePreview
        open={showPreview}
        onClose={handleClosePreview}
        file={previewFile}
        projectId={previewFile?.project_id || ''}
      />
    </Dialog>
  );
});

export default SearchModal;
