import React, { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import Register from './pages/Register';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ProjectDetails from './pages/ProjectDetails';
import SearchModal from './components/SearchModal';
import { appStore, apiStore } from './stores';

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

const App: React.FC = observer(() => {
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token) {
      appStore.setLoggedIn(true);
      appStore.setCurrentPage('dashboard');
      // Загружаем данные пользователя
      apiStore.getMe().catch(console.error);
    }
  }, []);

  const handleLogin = () => {
    appStore.login();
  };

  const handleLogout = () => {
    appStore.logout();
  };

  const handleSelectProject = (projectId: string) => {
    appStore.selectProject(projectId);
  };

  const handleBackToDashboard = () => {
    appStore.backToDashboard();
  };

  const handleClearHighlight = () => {
    appStore.clearHighlight();
  };

  const handleFileClick = (file: any) => {
    appStore.handleFileClick(file);
  };

  const handleProjectClick = (project: any) => {
    appStore.handleProjectClick(project);
  };

  const handleDirectoryClick = (directory: any) => {
    appStore.handleDirectoryClick(directory);
  };

  const renderPage = () => {
    if (!appStore.isLoggedIn) {
      if (appStore.currentPage === 'register') {
        return <Register onRegisterSuccess={() => appStore.setCurrentPage('login')} />;
      }
      return <Login onLogin={handleLogin} />;
    }

    if (appStore.currentPage === 'dashboard') {
      return <Dashboard onSelectProject={handleSelectProject} />;
    }

    if (appStore.currentPage === 'project-details' && appStore.currentProjectId) {
      return (
        <ProjectDetails
          projectId={appStore.currentProjectId}
          onBack={handleBackToDashboard}
          highlightedFileId={appStore.highlightedFileId}
          highlightedDirectoryId={appStore.highlightedDirectoryId}
          fileDirectoryId={appStore.fileDirectoryId}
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
          {appStore.isLoggedIn ? (
            <>
              <IconButton
                color="inherit"
                onClick={() => appStore.setShowSearch(true)}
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
              {appStore.currentPage !== 'login' && (
                <Button color="inherit" onClick={() => appStore.setCurrentPage('login')}>
                  Войти
                </Button>
              )}
              {appStore.currentPage !== 'register' && (
                <Button color="inherit" onClick={() => appStore.setCurrentPage('register')}>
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
          open={appStore.showSearch}
          onClose={() => appStore.setShowSearch(false)}
          onFileClick={handleFileClick}
          onProjectClick={handleProjectClick}
          onDirectoryClick={handleDirectoryClick}
        />
      </Box>
    </ThemeProvider>
  );
});

export default App;