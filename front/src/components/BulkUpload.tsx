import React, { useState, useRef, useCallback } from 'react';
import {
  Box,
  Button,
  Typography,
  LinearProgress,
  Alert,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  CloudUpload,
  InsertDriveFile,
  Delete,
  Close,
} from '@mui/icons-material';

interface FileUploadItem {
  file: File;
  id: string;
  status: 'pending' | 'uploading' | 'success' | 'error';
  progress: number;
  error?: string;
}

interface BulkUploadProps {
  open: boolean;
  onClose: () => void;
  onUpload: (files: File[], directoryId?: string) => Promise<void>;
  projectId: string;
  currentDirectoryId?: string | null;
}

const BulkUpload: React.FC<BulkUploadProps> = ({
  open,
  onClose,
  onUpload,
  currentDirectoryId,
}) => {
  const [files, setFiles] = useState<FileUploadItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  const handleFileSelect = useCallback((selectedFiles: FileList | null) => {
    if (!selectedFiles) return;

    const newFiles: FileUploadItem[] = Array.from(selectedFiles).map(file => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      status: 'pending',
      progress: 0,
    }));

    setFiles(prev => [...prev, ...newFiles]);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const droppedFiles = e.dataTransfer.files;
    handleFileSelect(droppedFiles);
  }, [handleFileSelect]);

  const removeFile = (fileId: string) => {
    setFiles(prev => prev.filter(f => f.id !== fileId));
  };

  const clearAllFiles = () => {
    setFiles([]);
    setError(null);
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    setUploading(true);
    setError(null);

    // Обновляем статус всех файлов на "uploading"
    setFiles(prev => prev.map(f => ({ ...f, status: 'uploading' as const })));

    try {
      const fileList = files.map(f => f.file);
      await onUpload(fileList, currentDirectoryId || undefined);
      
      // Обновляем статус на "success"
      setFiles(prev => prev.map(f => ({ ...f, status: 'success' as const, progress: 100 })));
      
      // Закрываем диалог через 2 секунды
      setTimeout(() => {
        onClose();
        setFiles([]);
        setUploading(false);
      }, 2000);
      
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Ошибка при загрузке файлов');
      setFiles(prev => prev.map(f => ({ 
        ...f, 
        status: 'error' as const,
        error: err.response?.data?.detail || 'Ошибка загрузки'
      })));
      setUploading(false);
    }
  };

  const getStatusColor = (status: FileUploadItem['status']) => {
    switch (status) {
      case 'success': return 'success';
      case 'error': return 'error';
      case 'uploading': return 'info';
      default: return 'default';
    }
  };

  const getStatusText = (status: FileUploadItem['status']) => {
    switch (status) {
      case 'success': return 'Загружен';
      case 'error': return 'Ошибка';
      case 'uploading': return 'Загружается...';
      default: return 'Ожидает';
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Б';
    const k = 1024;
    const sizes = ['Б', 'КБ', 'МБ', 'ГБ'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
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
      PaperProps={{
        sx: { height: '80vh', display: 'flex', flexDirection: 'column' }
      }}
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Массовая загрузка файлов
          <IconButton onClick={onClose}>
            <Close />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Drag & Drop зона */}
        <Paper
          ref={dropZoneRef}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDrop={handleDrop}
          sx={{
            p: 4,
            textAlign: 'center',
            border: '2px dashed',
            borderColor: 'primary.main',
            borderRadius: 2,
            mb: 3,
            cursor: 'pointer',
            '&:hover': {
              borderColor: 'primary.dark',
              bgcolor: 'primary.light',
            },
          }}
          onClick={() => fileInputRef.current?.click()}
        >
          <CloudUpload sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
          <Typography variant="h6" gutterBottom>
            Перетащите файлы сюда или нажмите для выбора
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Поддерживаются множественные файлы и папки
          </Typography>
        </Paper>

        {/* Скрытый input для выбора файлов */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          style={{ display: 'none' }}
          onChange={(e) => handleFileSelect(e.target.files)}
        />

        {/* Список файлов */}
        {files.length > 0 && (
          <Box sx={{ flexGrow: 1, overflow: 'auto' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="subtitle1">
                Файлы к загрузке ({files.length})
              </Typography>
              <Button
                onClick={clearAllFiles}
                disabled={uploading}
                size="small"
              >
                Очистить все
              </Button>
            </Box>

            <List dense>
              {files.map((fileItem) => (
                <ListItem key={fileItem.id} sx={{ border: 1, borderColor: 'divider', borderRadius: 1, mb: 1 }}>
                  <ListItemIcon>
                    <InsertDriveFile />
                  </ListItemIcon>
                  <ListItemText
                    primary={fileItem.file.name}
                    secondary={
                      <Box>
                        <Typography variant="caption" display="block">
                          {formatFileSize(fileItem.file.size)}
                        </Typography>
                        {fileItem.status === 'uploading' && (
                          <LinearProgress 
                            variant="determinate" 
                            value={fileItem.progress} 
                            sx={{ mt: 1 }}
                          />
                        )}
                        {fileItem.error && (
                          <Typography variant="caption" color="error" display="block">
                            {fileItem.error}
                          </Typography>
                        )}
                      </Box>
                    }
                  />
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Chip
                      label={getStatusText(fileItem.status)}
                      color={getStatusColor(fileItem.status)}
                      size="small"
                    />
                    <IconButton
                      onClick={() => removeFile(fileItem.id)}
                      disabled={uploading}
                      size="small"
                    >
                      <Delete fontSize="small" />
                    </IconButton>
                  </Box>
                </ListItem>
              ))}
            </List>
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={uploading}>
          Отмена
        </Button>
        <Button
          onClick={handleUpload}
          variant="contained"
          disabled={files.length === 0 || uploading}
          startIcon={<CloudUpload />}
        >
          {uploading ? 'Загрузка...' : `Загрузить ${files.length} файл(ов)`}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default BulkUpload;
