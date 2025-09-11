import React, { useState } from 'react';
import { auth } from '../api';
import { TextField, Button, Box, Typography, Alert } from '@mui/material';

interface LoginProps {
  onLogin: () => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setIsError(false);
    try {
      const response = await auth.login({ email, password });
      localStorage.setItem('access_token', response.data.access_token);
      onLogin(); // Сообщаем App.tsx, что пользователь вошел в систему
    } catch (error: any) {
      setIsError(true);
      setMessage(`Ошибка входа: ${error.response?.data?.detail || 'Неверный email или пароль'}`);
    }
  };

  return (
    <Box sx={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center',
      minHeight: 'calc(100vh - 200px)',
      py: 4,
      width: '100%'
    }}>
      <Box sx={{ 
        width: '100%', 
        maxWidth: 500,
        bgcolor: 'white',
        borderRadius: 3,
        boxShadow: 3,
        p: 4
      }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography variant="h3" component="h1" color="primary" gutterBottom>
            Вход в систему
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Войдите в свой аккаунт для доступа к проектам
          </Typography>
        </Box>
        
        <Box component="form" onSubmit={handleLogin} noValidate>
          <TextField
            margin="normal"
            required
            fullWidth
            id="email"
            label="Email адрес"
            name="email"
            autoComplete="email"
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="normal"
            required
            fullWidth
            name="password"
            label="Пароль"
            type="password"
            id="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            sx={{ mb: 3 }}
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            sx={{ 
              py: 1.5,
              fontSize: '1.1rem',
              fontWeight: 'bold'
            }}
          >
            Войти
          </Button>
          {message && (
            <Alert severity={isError ? 'error' : 'success'} sx={{ mt: 3 }}>
              {message}
            </Alert>
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default Login;