import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  CircularProgress,
  Alert,
  IconButton,
  Chip,
} from '@mui/material';
import { Close, Download } from '@mui/icons-material';
import { apiStore } from '../stores';
import type { FileResponse } from '../api.d';

interface FilePreviewProps {
  open: boolean;
  onClose: () => void;
  file: FileResponse | null;
  projectId: string;
}

const FilePreview: React.FC<FilePreviewProps> = ({ open, onClose, file, projectId }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewType, setPreviewType] = useState<'image' | 'text' | 'pdf' | 'video' | 'audio' | 'unsupported'>('unsupported');

  useEffect(() => {
    if (open && file) {
      loadPreview();
    }
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [open, file]);

  const loadPreview = async () => {
    if (!file) return;

    setLoading(true);
    setError(null);
    setPreviewUrl(null);

    try {
      // Определяем тип файла по расширению
      const fileExtension = file.name.split('.').pop()?.toLowerCase() || '';
      const fileType = getFileType(fileExtension);
      setPreviewType(fileType);

      // Загружаем файл для предварительного просмотра
      const blob = await apiStore.downloadFile(projectId, file.id);
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Не удалось загрузить файл для предварительного просмотра');
      console.error('Ошибка при загрузке файла для предварительного просмотра:', err);
    } finally {
      setLoading(false);
    }
  };

  const getFileType = (extension: string): 'image' | 'text' | 'pdf' | 'video' | 'audio' | 'unsupported' => {
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'];
    const textExtensions = ['txt', 'md', 'json', 'xml', 'html', 'css', 'js', 'ts', 'tsx', 'jsx', 'py', 'java', 'cpp', 'c', 'h', 'cs', 'php', 'rb', 'go', 'rs', 'swift', 'kt'];
    const videoExtensions = ['mp4', 'webm', 'ogg', 'avi', 'mov', 'wmv', 'flv', 'mkv'];
    const audioExtensions = ['mp3', 'wav', 'ogg', 'aac', 'flac', 'm4a'];

    if (extension === 'pdf') return 'pdf';
    if (imageExtensions.includes(extension)) return 'image';
    if (textExtensions.includes(extension)) return 'text';
    if (videoExtensions.includes(extension)) return 'video';
    if (audioExtensions.includes(extension)) return 'audio';
    
    return 'unsupported';
  };

  const handleDownload = async () => {
    if (!file || !previewUrl) return;

    const link = document.createElement('a');
    link.href = previewUrl;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderPreview = () => {
    if (loading) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 300 }}>
          <CircularProgress />
        </Box>
      );
    }

    if (error) {
      return (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      );
    }

    if (!previewUrl) return null;

    switch (previewType) {
      case 'image':
        return (
          <Box sx={{ textAlign: 'center', maxHeight: '70vh', overflow: 'auto' }}>
            <img
              src={previewUrl}
              alt={file?.name}
              style={{
                maxWidth: '100%',
                maxHeight: '60vh',
                objectFit: 'contain',
                borderRadius: 8,
              }}
            />
          </Box>
        );

      case 'text':
        return (
          <Box
            sx={{
              maxHeight: '60vh',
              overflow: 'auto',
              bgcolor: 'grey.50',
              p: 2,
              borderRadius: 1,
              fontFamily: 'monospace',
              fontSize: '0.875rem',
              lineHeight: 1.5,
            }}
          >
            <iframe
              src={previewUrl}
              style={{
                width: '100%',
                minHeight: '400px',
                border: 'none',
                backgroundColor: 'white',
              }}
              title={file?.name}
            />
          </Box>
        );

      case 'pdf':
        return (
          <Box sx={{ height: '70vh' }}>
            <iframe
              src={previewUrl}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
              }}
              title={file?.name}
            />
          </Box>
        );

      case 'video':
        return (
          <Box sx={{ textAlign: 'center' }}>
            <video
              controls
              style={{
                maxWidth: '100%',
                maxHeight: '60vh',
                borderRadius: 8,
              }}
            >
              <source src={previewUrl} />
              Ваш браузер не поддерживает воспроизведение видео.
            </video>
          </Box>
        );

      case 'audio':
        return (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <audio
              controls
              style={{
                width: '100%',
                maxWidth: 400,
              }}
            >
              <source src={previewUrl} />
              Ваш браузер не поддерживает воспроизведение аудио.
            </audio>
          </Box>
        );

      default:
        return (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="h6" color="text.secondary" gutterBottom>
              Предварительный просмотр недоступен
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Этот тип файла не поддерживается для предварительного просмотра
            </Typography>
            <Button
              variant="contained"
              startIcon={<Download />}
              onClick={handleDownload}
            >
              Скачать файл
            </Button>
          </Box>
        );
    }
  };

  if (!file) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      disableEnforceFocus
      disableAutoFocus
      disableRestoreFocus
      PaperProps={{
        sx: {
          height: '90vh',
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography variant="h6" component="div">
              {file.name}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
              <Chip
                label={`${(file.size_bytes / 1024).toFixed(1)} КБ`}
                size="small"
                variant="outlined"
              />
              <Chip
                label={`v${file.current_version}`}
                size="small"
                variant="outlined"
              />
              <Chip
                label={new Date(file.created_at).toLocaleDateString('ru-RU')}
                size="small"
                variant="outlined"
              />
            </Box>
          </Box>
          <IconButton onClick={onClose} edge="end">
            <Close />
          </IconButton>
        </Box>
      </DialogTitle>
      
      <DialogContent sx={{ flexGrow: 1, overflow: 'hidden', p: 3 }}>
        {renderPreview()}
      </DialogContent>
      
      <DialogActions>
        <Button
          startIcon={<Download />}
          onClick={handleDownload}
          disabled={!previewUrl}
        >
          Скачать
        </Button>
        <Button onClick={onClose}>
          Закрыть
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default FilePreview;
