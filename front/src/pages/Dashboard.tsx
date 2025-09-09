import React, { useState, useEffect } from 'react';
import { users, projects } from '../api.ts';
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
import ProjectCreate from './ProjectCreate';

const Dashboard: React.FC = () => {
  const [userData, setUserData] = useState<UserResponse | null>(null);
  const [userProjects, setUserProjects] = useState<ProjectResponse[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const fetchData = async () => {
    try {
      const userRes = await users.getMe();
      setUserData(userRes.data);
      const projectsRes = await projects.getProjects();
      setUserProjects(projectsRes.data.projects);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Не удалось загрузить данные.');
      console.error('Ошибка при получении данных:', err);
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
    <Box sx={{ mt: 4 }}>
      <Typography variant="h4" component="h2" gutterBottom>
        Добро пожаловать, {userData?.username || 'пользователь'}!
      </Typography>
      <Typography variant="body1">
        Это ваша панель управления.
      </Typography>
      <Box sx={{ mt: 4, mb: 2 }}>
        <Button variant="contained" onClick={() => setShowCreateForm(true)}>
          Создать новый проект
        </Button>
      </Box>
      {showCreateForm && <ProjectCreate onProjectCreated={handleProjectCreated} />}

      <Typography variant="h5" component="h3" sx={{ mt: 4, mb: 2 }}>
        Ваши проекты
      </Typography>
      {userProjects && userProjects.length > 0 ? (
        <Paper elevation={2}>
          <List>
            {userProjects.map((project) => (
              <ListItem key={project.id}>
                <ListItemText
                  primary={project.name}
                  secondary={project.description || 'Нет описания'}
                />
              </ListItem>
            ))}
          </List>
        </Paper>
      ) : (
        <Typography>У вас пока нет проектов. Создайте свой первый!</Typography>
      )}
    </Box>
  );
};

export default Dashboard;