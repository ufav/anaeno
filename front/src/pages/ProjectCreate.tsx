import React, { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { apiStore } from '../stores';
import { TextField, Button, Box, Typography, Alert } from '@mui/material';

interface ProjectCreateProps {
  onProjectCreated: () => void;
}

const ProjectCreate: React.FC<ProjectCreateProps> = observer(({ onProjectCreated }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setIsError(false);
    setLoading(true);

    if (!name.trim()) {
      setIsError(true);
      setMessage('Название проекта обязательно для заполнения.');
      setLoading(false);
      return;
    }

    try {
      await apiStore.createProject(name.trim(), description.trim() || '');
      setMessage('Проект успешно создан!');
      setName('');
      setDescription('');
      onProjectCreated();
    } catch (error: any) {
      setIsError(true);
      setMessage(`Ошибка создания проекта: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ 
      bgcolor: 'white', 
      p: 4, 
      borderRadius: 2, 
      boxShadow: 1 
    }}>
      <Typography variant="h5" component="h2" gutterBottom color="primary">
        🚀 Создать новый проект
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Заполните информацию о новом проекте
      </Typography>
      
      <Box component="form" onSubmit={handleSubmit} noValidate>
        <TextField
          margin="normal"
          required
          fullWidth
          id="projectName"
          label="Название проекта"
          name="projectName"
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={loading}
            sx={{ mb: 2 }}
        />
        <TextField
          margin="normal"
          fullWidth
          id="projectDescription"
          label="Описание проекта"
          name="projectDescription"
          multiline
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={loading}
            sx={{ mb: 3 }}
        />
        <Box sx={{ 
          display: 'flex', 
          gap: 2, 
          flexWrap: 'wrap',
          justifyContent: { xs: 'center', sm: 'flex-start' }
        }}>
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            size="large"
            sx={{ minWidth: 150 }}
          >
            {loading ? 'Создание...' : 'Создать проект'}
          </Button>
          <Button
            variant="outlined"
            onClick={onProjectCreated}
            disabled={loading}
            size="large"
            sx={{ minWidth: 100 }}
          >
            Отмена
          </Button>
        </Box>
        {message && (
          <Alert severity={isError ? 'error' : 'success'} sx={{ mt: 3 }}>
            {message}
          </Alert>
        )}
      </Box>
    </Box>
  );
});

export default ProjectCreate;