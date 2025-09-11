import React, { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { appStore, apiStore } from '../stores';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  Paper,
  Button,
  Chip
} from '@mui/material';
import { CloudUpload } from '@mui/icons-material';
import ProjectCreate from './ProjectCreate';

interface DashboardProps {
  onSelectProject: (projectId: string) => void;
}

const Dashboard: React.FC<DashboardProps> = observer(({ onSelectProject }) => {
  useEffect(() => {
    const loadData = async () => {
      try {
        // Загружаем данные пользователя и проекты
        await Promise.all([
          apiStore.getMe(),
          apiStore.getProjects().then(projects => {
            appStore.setProjects(projects);
          })
        ]);
      } catch (error) {
        console.error('Ошибка при загрузке данных:', error);
      }
    };

    loadData();
  }, []);

  const handleProjectCreated = async () => {
    try {
      // Обновляем список проектов после создания нового
      const projects = await apiStore.getProjects();
      appStore.setProjects(projects);
      // Закрываем форму создания проекта
      appStore.setShowCreateForm(false);
    } catch (error) {
      console.error('Ошибка при обновлении проектов:', error);
    }
  };

  if (apiStore.loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (apiStore.error) {
    return (
      <Alert severity="error" sx={{ mb: 2 }}>
        {apiStore.error}
      </Alert>
    );
  }

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Добро пожаловать, {apiStore.user?.username || 'Пользователь'}!
        </Typography>
        <Typography variant="h6" color="text.secondary" gutterBottom>
          Это ваша панель управления проектами
        </Typography>
      </Box>

      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h5" component="h2">
          Мои проекты
        </Typography>
        <Button
          variant="contained"
          startIcon={<CloudUpload />}
          onClick={() => appStore.setShowCreateForm(true)}
          sx={{ minWidth: 200 }}
        >
          Создать проект
        </Button>
      </Box>

      {appStore.projects.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center', bgcolor: 'grey.50' }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            У вас пока нет проектов
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Создайте свой первый проект, чтобы начать работу
          </Typography>
          <Button
            variant="contained"
            startIcon={<CloudUpload />}
            onClick={() => appStore.setShowCreateForm(true)}
          >
            Создать проект
          </Button>
        </Paper>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 3 }}>
          {appStore.projects.map((project) => (
            <Paper
              key={project.id}
              elevation={2}
              sx={{
                p: 3,
                cursor: 'pointer',
                transition: 'all 0.2s ease-in-out',
                '&:hover': {
                  elevation: 4,
                  transform: 'translateY(-2px)',
                },
              }}
              onClick={() => onSelectProject(project.id)}
            >
              <Box sx={{ mb: 2 }}>
                <Typography variant="h6" component="h3" gutterBottom>
                  {project.name}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {project.description || 'Без описания'}
                </Typography>
                <Chip
                  label={`Создан: ${new Date(project.created_at).toLocaleDateString('ru-RU')}`}
                  size="small"
                  variant="outlined"
                />
              </Box>
            </Paper>
          ))}
        </Box>
      )}

      {/* Форма создания проекта */}
      {appStore.showCreateForm && (
        <ProjectCreate
          onProjectCreated={handleProjectCreated}
        />
      )}
    </Box>
  );
});

export default Dashboard;
