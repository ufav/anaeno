import React, { useState } from 'react';
import {
  Box,
  Button,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  List,
  LinearProgress,
  Alert,
  Chip,
  Divider,
} from '@mui/material';
import {
  Delete,
  MoveToInbox,
  Download,
  FolderOpen,
  Close,
  SelectAll,
  Clear,
} from '@mui/icons-material';
import type { FileResponse, DirectoryResponse } from '../api.d';

interface BulkOperationsProps {
  selectedFiles: Set<string>;
  files: FileResponse[];
  directories: DirectoryResponse[];
  onClearSelection: () => void;
  onBulkDelete: (fileIds: string[]) => Promise<void>;
  onBulkMove: (fileIds: string[], targetDirectoryId: string | null) => Promise<void>;
  onBulkDownload: (fileIds: string[]) => Promise<void>;
  onRefresh: () => void;
}

const BulkOperations: React.FC<BulkOperationsProps> = ({
  selectedFiles,
  files,
  directories,
  onClearSelection,
  onBulkDelete,
  onBulkMove,
  onBulkDownload,
  onRefresh,
}) => {
  const [showMoveDialog, setShowMoveDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [targetDirectoryId, setTargetDirectoryId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedFilesList = files.filter(file => selectedFiles.has(file.id));
  const selectedCount = selectedFiles.size;

  const handleSelectAll = () => {
    if (selectedFiles.size === files.length) {
      onClearSelection();
    } else {
      files.forEach(file => selectedFiles.add(file.id));
    }
  };

  const handleMove = async () => {
    if (selectedFilesList.length === 0) return;

    setLoading(true);
    setError(null);

    try {
      await onBulkMove(Array.from(selectedFiles), targetDirectoryId);
      setShowMoveDialog(false);
      onClearSelection();
      onRefresh();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Ошибка при перемещении файлов');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (selectedFilesList.length === 0) return;

    setLoading(true);
    setError(null);

    try {
      await onBulkDelete(Array.from(selectedFiles));
      setShowDeleteDialog(false);
      onClearSelection();
      onRefresh();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Ошибка при удалении файлов');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (selectedFilesList.length === 0) return;

    setLoading(true);
    setError(null);

    try {
      await onBulkDownload(Array.from(selectedFiles));
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Ошибка при скачивании файлов');
    } finally {
      setLoading(false);
    }
  };

  const buildDirectoryTree = (parentId: string | null = null): (DirectoryResponse & { children: DirectoryResponse[] })[] => {
    return directories
      .filter(dir => dir.parent_id === parentId)
      .map(dir => ({
        ...dir,
        children: buildDirectoryTree(dir.id),
      }));
  };

  const renderDirectoryTree = (dirs: (DirectoryResponse & { children: DirectoryResponse[] })[], level = 0) => {
    return dirs.map(dir => (
      <React.Fragment key={dir.id}>
        <Box
          component="div"
          onClick={() => setTargetDirectoryId(dir.id)}
          sx={{ 
            pl: 2 + level * 2,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            py: 1,
            px: 2,
            borderRadius: 1,
            backgroundColor: targetDirectoryId === dir.id ? 'primary.light' : 'transparent',
            color: targetDirectoryId === dir.id ? 'primary.contrastText' : 'text.primary',
            '&:hover': {
              backgroundColor: targetDirectoryId === dir.id ? 'primary.main' : 'action.hover',
            }
          }}
        >
          <FolderOpen sx={{ mr: 2 }} />
          <Typography variant="body1">{dir.name}</Typography>
        </Box>
        {dir.children && dir.children.length > 0 && renderDirectoryTree(dir.children as (DirectoryResponse & { children: DirectoryResponse[] })[], level + 1)}
      </React.Fragment>
    ));
  };

  if (selectedCount === 0) {
    return (
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 2 }}>
        <Tooltip title="Выбрать все файлы">
          <IconButton onClick={handleSelectAll} size="small">
            <SelectAll />
          </IconButton>
        </Tooltip>
        <Typography variant="body2" color="text.secondary">
          Выберите файлы для массовых операций
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ mb: 2 }}>
      {/* Панель массовых операций */}
      <Box sx={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: 1, 
        p: 2, 
        bgcolor: 'primary.light', 
        borderRadius: 1,
        mb: 2
      }}>
        <Typography variant="subtitle2" sx={{ color: 'primary.contrastText', mr: 2 }}>
          Выбрано: {selectedCount} файл(ов)
        </Typography>
        
        <Button
          variant="contained"
          color="secondary"
          startIcon={<MoveToInbox />}
          onClick={() => setShowMoveDialog(true)}
          size="small"
        >
          Переместить
        </Button>
        
        <Button
          variant="contained"
          color="primary"
          startIcon={<Download />}
          onClick={handleDownload}
          size="small"
        >
          Скачать
        </Button>
        
        <Button
          variant="contained"
          color="error"
          startIcon={<Delete />}
          onClick={() => setShowDeleteDialog(true)}
          size="small"
        >
          Удалить
        </Button>
        
        <Box sx={{ flexGrow: 1 }} />
        
        <IconButton
          onClick={onClearSelection}
          size="small"
          sx={{ color: 'primary.contrastText' }}
        >
          <Clear />
        </IconButton>
      </Box>

      {/* Список выбранных файлов */}
      <Box sx={{ mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Выбранные файлы:
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {selectedFilesList.map(file => (
            <Chip
              key={file.id}
              label={file.name}
              size="small"
              onDelete={() => selectedFiles.delete(file.id)}
            />
          ))}
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading && <LinearProgress sx={{ mb: 2 }} />}

      {/* Диалог перемещения */}
      <Dialog
        open={showMoveDialog}
        onClose={() => setShowMoveDialog(false)}
        maxWidth="sm"
        fullWidth
        disableEnforceFocus
        disableAutoFocus
        disableRestoreFocus
      >
        <DialogTitle>
          Переместить файлы
          <IconButton
            onClick={() => setShowMoveDialog(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Выберите папку для перемещения {selectedCount} файл(ов):
          </Typography>
          
          <List>
            <Box
              component="div"
              onClick={() => setTargetDirectoryId(null)}
              sx={{
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                py: 1,
                px: 2,
                borderRadius: 1,
                backgroundColor: targetDirectoryId === null ? 'primary.light' : 'transparent',
                color: targetDirectoryId === null ? 'primary.contrastText' : 'text.primary',
                '&:hover': {
                  backgroundColor: targetDirectoryId === null ? 'primary.main' : 'action.hover',
                }
              }}
            >
              <FolderOpen sx={{ mr: 2 }} />
              <Typography variant="body1">Корневая папка проекта</Typography>
            </Box>
            <Divider />
            {renderDirectoryTree(buildDirectoryTree())}
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowMoveDialog(false)}>
            Отмена
          </Button>
          <Button
            onClick={handleMove}
            variant="contained"
            disabled={loading}
          >
            Переместить
          </Button>
        </DialogActions>
      </Dialog>

      {/* Диалог удаления */}
      <Dialog
        open={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        maxWidth="sm"
        fullWidth
        disableEnforceFocus
        disableAutoFocus
        disableRestoreFocus
      >
        <DialogTitle>
          Удалить файлы
          <IconButton
            onClick={() => setShowDeleteDialog(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mb: 2 }}>
            Вы уверены, что хотите удалить {selectedCount} файл(ов)? Это действие нельзя отменить.
          </Alert>
          
          <Typography variant="subtitle2" gutterBottom>
            Файлы к удалению:
          </Typography>
          <Box>
            {selectedFilesList.map(file => (
              <Box key={file.id} sx={{ py: 1, px: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
                <Typography variant="body1">{file.name}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {(file.size_bytes / 1024).toFixed(1)} КБ
                </Typography>
              </Box>
            ))}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowDeleteDialog(false)}>
            Отмена
          </Button>
          <Button
            onClick={handleDelete}
            variant="contained"
            color="error"
            disabled={loading}
          >
            Удалить
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default BulkOperations;
