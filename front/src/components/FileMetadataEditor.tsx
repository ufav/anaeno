import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  Typography,
  Chip,
  IconButton,
  Alert
} from '@mui/material';
import { Close, Save, Edit } from '@mui/icons-material';
import { files } from '../api';
import type { FileResponse, FileMetadataUpdate } from '../api.d';

interface FileMetadataEditorProps {
  open: boolean;
  onClose: () => void;
  file: FileResponse | null;
  projectId: string;
  onUpdate: (updatedFile: FileResponse) => void;
}

const FileMetadataEditor: React.FC<FileMetadataEditorProps> = ({
  open,
  onClose,
  file,
  projectId,
  onUpdate
}) => {
  const [formData, setFormData] = useState<FileMetadataUpdate>({
    description: '',
    tags: '',
    author: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    if (file) {
      setFormData({
        description: file.description || '',
        tags: file.tags || '',
        author: file.author || ''
      });
    }
  }, [file]);

  const handleSave = async () => {
    if (!file) return;

    try {
      setLoading(true);
      setError(null);

      const response = await files.updateMetadata(projectId, file.id, formData);
      onUpdate(response.data);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Ошибка при обновлении метаданных');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !formData.tags?.split(',').map(t => t.trim()).includes(tagInput.trim())) {
      const currentTags = formData.tags ? formData.tags.split(',').map(t => t.trim()) : [];
      const newTags = [...currentTags, tagInput.trim()];
      setFormData({ ...formData, tags: newTags.join(', ') });
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const currentTags = formData.tags ? formData.tags.split(',').map(t => t.trim()) : [];
    const newTags = currentTags.filter(tag => tag !== tagToRemove);
    setFormData({ ...formData, tags: newTags.join(', ') });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag();
    }
  };

  const currentTags = formData.tags ? formData.tags.split(',').map(t => t.trim()).filter(t => t) : [];

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="md"
      fullWidth
      disableEnforceFocus
      disableAutoFocus
      disableRestoreFocus
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Edit />
          <Typography variant="h6">Редактировать метаданные</Typography>
        </Box>
        <IconButton onClick={onClose} size="small">
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        {file && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" color="text.secondary">
              Файл: {file.name}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Размер: {(file.size_bytes / 1024).toFixed(1)} KB
            </Typography>
            {file.file_type && (
              <Typography variant="body2" color="text.secondary">
                Тип: {file.file_type}
              </Typography>
            )}
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="Описание"
            multiline
            rows={3}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Введите описание файла..."
            fullWidth
          />

          <TextField
            label="Автор"
            value={formData.author}
            onChange={(e) => setFormData({ ...formData, author: e.target.value })}
            placeholder="Введите автора файла..."
            fullWidth
          />

          <Box>
            <TextField
              label="Теги"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Введите тег и нажмите Enter..."
              fullWidth
              sx={{ mb: 1 }}
            />
            <Button 
              variant="outlined" 
              size="small" 
              onClick={handleAddTag}
              disabled={!tagInput.trim()}
            >
              Добавить тег
            </Button>
            
            {currentTags.length > 0 && (
              <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                {currentTags.map((tag, index) => (
                  <Chip
                    key={index}
                    label={tag}
                    onDelete={() => handleRemoveTag(tag)}
                    size="small"
                    color="primary"
                    variant="outlined"
                  />
                ))}
              </Box>
            )}
          </Box>
        </Box>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Отмена
        </Button>
        <Button 
          onClick={handleSave} 
          variant="contained" 
          startIcon={<Save />}
          disabled={loading}
        >
          {loading ? 'Сохранение...' : 'Сохранить'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default FileMetadataEditor;
