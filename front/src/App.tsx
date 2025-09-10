import React, { useState, useEffect } from 'react';
import Register from './pages/Register';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ProjectDetails from './pages/ProjectDetails';
import SearchModal from './components/SearchModal';
import type { ProjectResponse, FileResponse, DirectoryResponse } from './api.d';

import { AppBar, Toolbar, Typography, Button, Box, IconButton } from '@mui/material';
import { Search } from '@mui/icons-material';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
});

const App: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentPage, setCurrentPage] = useState<'login' | 'register' | 'dashboard' | 'project-details'>(
    'login'
  );
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [highlightedFileId, setHighlightedFileId] = useState<string | null>(null);
  const [highlightedDirectoryId, setHighlightedDirectoryId] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token) {
      setIsLoggedIn(true);
      setCurrentPage('dashboard');
    }
  }, []);

  const handleLogin = () => {
    setIsLoggedIn(true);
    setCurrentPage('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    setIsLoggedIn(false);
    setCurrentPage('login');
  };

  const handleSelectProject = (projectId: string) => {
    setCurrentProjectId(projectId);
    setCurrentPage('project-details');
  };

  const handleBackToDashboard = () => {
    setCurrentPage('dashboard');
    setCurrentProjectId(null);
    setHighlightedFileId(null);
    setHighlightedDirectoryId(null);
  };

  const handleClearHighlight = () => {
    setHighlightedFileId(null);
    setHighlightedDirectoryId(null);
  };

  const handleFileClick = (file: FileResponse) => {
    console.log('🔍 Клик по файлу:', file);
    // Переходим к проекту файла и выделяем файл
    setCurrentProjectId(file.project_id);
    setHighlightedFileId(file.id);
    setHighlightedDirectoryId(null); // Сбрасываем выделение папки
    setCurrentPage('project-details');
    setShowSearch(false);
    console.log('✅ Переход к проекту:', file.project_id, 'выделяем файл:', file.id);
  };

  const handleProjectClick = (project: ProjectResponse) => {
    // Переходим к проекту
    setCurrentProjectId(project.id);
    setCurrentPage('project-details');
    setShowSearch(false);
  };

  const handleDirectoryClick = (directory: DirectoryResponse) => {
    // Переходим к проекту папки и выделяем папку
    setCurrentProjectId(directory.project_id);
    setHighlightedDirectoryId(directory.id);
    setHighlightedFileId(null); // Сбрасываем выделение файла
    setCurrentPage('project-details');
    setShowSearch(false);
  };

  const renderPage = () => {
    if (!isLoggedIn) {
      if (currentPage === 'register') {
        return <Register onRegisterSuccess={() => setCurrentPage('login')} />;
      }
      return <Login onLogin={handleLogin} />;
    }

    if (currentPage === 'dashboard') {
      return <Dashboard onSelectProject={handleSelectProject} />;
    }

    if (currentPage === 'project-details' && currentProjectId) {
      return (
        <ProjectDetails
          projectId={currentProjectId}
          onBack={handleBackToDashboard}
          highlightedFileId={highlightedFileId}
          highlightedDirectoryId={highlightedDirectoryId}
          onClearHighlight={handleClearHighlight}
        />
      );
    }
    
    return <Dashboard onSelectProject={handleSelectProject} />;
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Аналог ENOVIA
          </Typography>
          {isLoggedIn ? (
            <>
              <IconButton
                color="inherit"
                onClick={() => setShowSearch(true)}
                title="Поиск"
              >
                <Search />
              </IconButton>
              <Button color="inherit" onClick={handleLogout}>
                Выйти
              </Button>
            </>
          ) : (
            <>
              {currentPage !== 'login' && (
                <Button color="inherit" onClick={() => setCurrentPage('login')}>
                  Войти
                </Button>
              )}
              {currentPage !== 'register' && (
                <Button color="inherit" onClick={() => setCurrentPage('register')}>
                  Регистрация
                </Button>
              )}
            </>
          )}
        </Toolbar>
      </AppBar>
      <Box component="main" sx={{ 
        minHeight: 'calc(100vh - 64px)',
        bgcolor: 'grey.50',
        py: 3,
        px: 3
      }}>
        {renderPage()}
        
        {/* Модальное окно поиска */}
        <SearchModal
          open={showSearch}
          onClose={() => setShowSearch(false)}
          onFileClick={handleFileClick}
          onProjectClick={handleProjectClick}
          onDirectoryClick={handleDirectoryClick}
        />
      </Box>
    </ThemeProvider>
  );
};

export default App;