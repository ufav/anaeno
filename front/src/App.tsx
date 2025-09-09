import React, { useState, useEffect } from 'react';
import Register from './pages/Register';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';

// Импортируем компоненты MUI
import { AppBar, Toolbar, Typography, Button, Container, Box } from '@mui/material';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

// Создаем простую тему MUI
const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2', // Основной синий цвет
    },
    secondary: {
      main: '#dc004e', // Дополнительный красный цвет
    },
  },
});

const App: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentPage, setCurrentPage] = useState<'login' | 'register' | 'dashboard'>(
    'login' // По умолчанию показываем страницу входа
  );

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
    setCurrentPage('login'); // После выхода переходим на страницу входа
  };

  const renderPage = () => {
    if (isLoggedIn) {
      return <Dashboard />;
    }

    if (currentPage === 'register') {
      return <Register onRegisterSuccess={() => setCurrentPage('login')} />; // После регистрации переходим на вход
    }
    return <Login onLogin={handleLogin} />;
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline /> {/* Сброс стилей для Material Design */}
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Аналог ENOVIA
          </Typography>
          {isLoggedIn ? (
            <Button color="inherit" onClick={handleLogout}>
              Выйти
            </Button>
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
      <Container component="main" maxWidth="sm" sx={{ mt: 4, mb: 4 }}>
        {renderPage()}
      </Container>
    </ThemeProvider>
  );
};

export default App;