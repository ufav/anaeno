import React, { useState, useEffect } from 'react';
import { users, projects } from '../api';
import type { UserResponse, ProjectResponse } from '../api.d';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  List,
  ListItem,
  ListItemText,
  Paper,
  Button
} from '@mui/material';
import { CloudUpload } from '@mui/icons-material';
import ProjectCreate from './ProjectCreate';

interface DashboardProps {
  onSelectProject: (projectId: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onSelectProject }) => {
  console.log('=== Dashboard рендерится ===');
  console.log('onSelectProject:', typeof onSelectProject);
  const [userData, setUserData] = useState<UserResponse | null>(null);
  const [userProjects, setUserProjects] = useState<ProjectResponse[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  
  console.log('Состояние Dashboard:', { userData, userProjects, loading, error });

  const fetchData = async () => {
    try {
      console.log('Начинаем загрузку данных...');
      const userRes = await users.getMe();
      console.log('Пользователь загружен:', userRes.data);
      setUserData(userRes.data);
      
      const projectsRes = await projects.getProjects();
      console.log('Ответ от API проектов:', projectsRes);
      console.log('Загруженные проекты:', projectsRes.data.projects);
      console.log('Количество проектов:', projectsRes.data.projects.length);
      setUserProjects(projectsRes.data.projects);
    } catch (err: any) {
      console.error('Ошибка при получении данных:', err);
      setError(err.response?.data?.detail || 'Не удалось загрузить данные.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleProjectCreated = () => {
    setShowCreateForm(false);
    fetchData(); // Обновляем список проектов после создания нового
  };

  console.log('=== Рендер Dashboard ===');
  console.log('loading:', loading);
  console.log('error:', error);
  console.log('userProjects:', userProjects);

  if (loading) {
    console.log('Показываем загрузку');
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    console.log('Показываем ошибку:', error);
    return (
      <Box sx={{ mt: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ mt: 4 }}>
      {/* Тестовая кнопка */}
      <Button 
        variant="contained" 
        color="secondary" 
        onClick={() => {
          console.log('=== ТЕСТ КНОПКА НАЖАТА ===');
          console.log('onSelectProject функция:', onSelectProject);
          onSelectProject('test-project-id');
        }}
        sx={{ mb: 2 }}
      >
        ТЕСТ: Перейти к проекту
      </Button>
      
      <Typography variant="h4" component="h2" gutterBottom>
        Добро пожаловать, {userData?.username || 'пользователь'}!
      </Typography>
      <Typography variant="body1">
        Это ваша панель управления.
      </Typography>
      <Box sx={{ mt: 4, mb: 2, display: 'flex', gap: 2 }}>
        <Button 
          variant="contained" 
          onClick={() => setShowCreateForm(true)}
          startIcon={<CloudUpload />}
          size="large"
        >
          Создать новый проект
        </Button>
        {userProjects && userProjects.length > 0 && (
          <Button 
            variant="outlined" 
            onClick={() => {
              console.log('Тест навигации - клик по первому проекту');
              onSelectProject(userProjects[0].id);
            }}
            size="large"
          >
            Тест навигации (первый проект)
          </Button>
        )}
      </Box>
      {showCreateForm && <ProjectCreate onProjectCreated={handleProjectCreated} />}

      <Typography variant="h5" component="h3" sx={{ mt: 4, mb: 2 }}>
        Ваши проекты
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Нажмите на проект, чтобы просмотреть его детали и управлять файлами
      </Typography>
      {userProjects && userProjects.length > 0 ? (
        <Paper elevation={2} sx={{ p: 2 }}>
          {console.log('Рендерим проекты:', userProjects)}
          {userProjects.map((project) => (
            <Button
              key={project.id}
              fullWidth
              variant="outlined"
              onClick={() => {
                console.log('Клик по проекту:', project.id, project.name);
                onSelectProject(project.id);
              }}
              sx={{ 
                p: 2,
                mb: 2,
                textAlign: 'left',
                justifyContent: 'flex-start',
                flexDirection: 'column',
                alignItems: 'flex-start',
                height: 'auto',
                '&:hover': { 
                  backgroundColor: 'action.hover',
                  transform: 'translateX(4px)',
                  borderColor: 'primary.main',
                  boxShadow: 1
                }
              }}
            >
              <Typography variant="h6" color="primary" sx={{ mb: 1 }}>
                {project.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                {project.description || 'Нет описания'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Создан: {new Date(project.created_at).toLocaleDateString()}
              </Typography>
            </Button>
          ))}
        </Paper>
      ) : (
        <Paper elevation={2} sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            У вас пока нет проектов
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Создайте свой первый проект, чтобы начать работу с файлами
          </Typography>
          <Button 
            variant="contained" 
            size="large"
            onClick={() => setShowCreateForm(true)}
            startIcon={<CloudUpload />}
          >
            Создать первый проект
          </Button>
        </Paper>
      )}
    </Box>
  );
};

export default Dashboard;