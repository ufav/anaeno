import React, { useState } from 'react';
import { projects } from '../api';
import { TextField, Button, Box, Typography, Alert, Paper } from '@mui/material';

interface ProjectCreateProps {
  onProjectCreated: () => void;
}

const ProjectCreate: React.FC<ProjectCreateProps> = ({ onProjectCreated }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setIsError(false);
    try {
      await projects.createProject({ name, description });
      setMessage('Проект успешно создан!');
      onProjectCreated();
    } catch (error: any) {
      setIsError(true);
      setMessage(`Ошибка создания проекта: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
    }
  };

  return (
    <Paper elevation={3} sx={{ p: 4, mt: 4 }}>
      <Typography component="h1" variant="h5" align="center">
        Создать новый проект
      </Typography>
      <Box component="form" onSubmit={handleCreateProject} noValidate sx={{ mt: 1 }}>
        <TextField
          margin="normal"
          required
          fullWidth
          id="name"
          label="Название проекта"
          name="name"
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <TextField
          margin="normal"
          fullWidth
          multiline
          rows={4}
          id="description"
          label="Описание проекта"
          name="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Button
          type="submit"
          fullWidth
          variant="contained"
          sx={{ mt: 3, mb: 2 }}
        >
          Создать
        </Button>
      </Box>
      {message && (
        <Alert severity={isError ? 'error' : 'success'} sx={{ mt: 2 }}>
          {message}
        </Alert>
      )}
    </Paper>
  );
};

export default ProjectCreate;