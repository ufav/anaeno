import React, { useState } from 'react';
import { auth } from '../api';
import { TextField, Button, Box, Typography, Alert } from '@mui/material';

interface RegisterProps {
  onRegisterSuccess: () => void;
}

const Register: React.FC<RegisterProps> = ({ onRegisterSuccess }) => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setIsError(false);

    // Добавляем проверку на пустые поля
    if (!username || !email || !password) {
      setIsError(true);
      setMessage('Пожалуйста, заполните все поля.');
      return;
    }

    try {
      await auth.register({ username, email, password });
      setMessage('Регистрация прошла успешно! Теперь вы можете войти.');
      onRegisterSuccess(); // Перенаправляем на страницу входа
    } catch (error: any) {
      setIsError(true);
      setMessage(`Ошибка регистрации: ${error.response?.data?.detail || 'Неизвестная ошибка'}`);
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
            Регистрация
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Создайте новый аккаунт для работы с проектами
          </Typography>
        </Box>
        
        <Box component="form" onSubmit={handleRegister} noValidate>
          <TextField
            margin="normal"
            required
            fullWidth
            id="username"
            label="Имя пользователя"
            name="username"
            autoComplete="username"
            autoFocus
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="normal"
            required
            fullWidth
            id="email"
            label="Email адрес"
            name="email"
            autoComplete="email"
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
            Зарегистрироваться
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

export default Register;