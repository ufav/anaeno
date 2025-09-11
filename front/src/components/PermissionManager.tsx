import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Chip,
  Box,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Divider,
  Avatar,
  Autocomplete,
  Paper,
} from '@mui/material';
import {
  PersonAdd,
  Edit,
  Delete,
  Security,
  Person,
} from '@mui/icons-material';
import { permissions, users } from '../api';
import type { 
  UserPermissionResponse, 
  PermissionLevel, 
  ResourceType,
  PermissionCreate,
  UserResponse
} from '../api.d';

interface PermissionManagerProps {
  open: boolean;
  onClose: () => void;
  resourceType: ResourceType;
  resourceId: string;
  resourceName: string;
}

const PermissionManager: React.FC<PermissionManagerProps> = ({
  open,
  onClose,
  resourceType,
  resourceId,
  resourceName,
}) => {
  const [permissionsList, setPermissionsList] = useState<UserPermissionResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingPermission, setEditingPermission] = useState<UserPermissionResponse | null>(null);
  
  // Состояние для автодополнения
  const [searchResults, setSearchResults] = useState<UserResponse[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserResponse | null>(null);
  const [openAutocomplete, setOpenAutocomplete] = useState(false);
  const [searchCache, setSearchCache] = useState<Map<string, UserResponse[]>>(new Map());
  
  // Форма для добавления/редактирования прав
  const [formData, setFormData] = useState({
    userEmail: '',
    permissionLevel: 'viewer' as PermissionLevel,
    expiresAt: '',
  });

  const permissionLevels: { value: PermissionLevel; label: string; color: 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' }[] = [
    { value: 'owner', label: 'Владелец', color: 'error' },
    { value: 'editor', label: 'Редактор', color: 'warning' },
    { value: 'viewer', label: 'Читатель', color: 'info' },
    { value: 'no_access', label: 'Нет доступа', color: 'default' },
  ];

  // Отладка permissionLevels

  const getPermissionColor = (level: PermissionLevel) => {
    const permission = permissionLevels.find(p => p.value === level);
    return permission?.color || 'default';
  };

  const getPermissionLabel = (level: PermissionLevel) => {
    const permission = permissionLevels.find(p => p.value === level);
    return permission?.label || level;
  };

  const fetchPermissions = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await permissions.getResourcePermissions(resourceType, resourceId);
      setPermissionsList(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Ошибка при загрузке прав доступа');
    } finally {
      setLoading(false);
    }
  };

  const searchUsers = async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    
    // Проверяем кэш
    const cachedResults = searchCache.get(query);
    if (cachedResults) {
      setSearchResults(cachedResults);
      return;
    }
    
    try {
      setSearchLoading(true);
      const response = await users.searchUsers(query, 10);
      
      // Сохраняем в кэш
      setSearchCache(prev => new Map(prev).set(query, response.data));
      setSearchResults(response.data);
    } catch (err: any) {
      console.error('❌ Ошибка при поиске пользователей:', err);
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchPermissions();
    }
  }, [open, resourceType, resourceId]);

  // Debounce для поиска пользователей
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (formData.userEmail && formData.userEmail.length >= 2) {
        searchUsers(formData.userEmail);
      } else if (formData.userEmail.length < 2) {
        // Очищаем результаты, если запрос слишком короткий
        setSearchResults([]);
        setOpenAutocomplete(false);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [formData.userEmail]);

  // Автоматически открываем список, если есть результаты
  useEffect(() => {
    if (searchResults.length > 0 && formData.userEmail.length >= 2) {
      setOpenAutocomplete(true);
    } else if (searchResults.length === 0) {
      setOpenAutocomplete(false);
    }
  }, [searchResults, formData.userEmail]);


  const handleAddPermission = async () => {
    try {
      setLoading(true);
      setError(null);
      
      if (!selectedUser) {
        setError('Пожалуйста, выберите пользователя из списка');
        return;
      }
      
      const permissionData: PermissionCreate = {
        user_id: selectedUser.id,
        resource_type: resourceType,
        resource_id: resourceId,
        permission_level: formData.permissionLevel,
        expires_at: formData.expiresAt ? new Date(formData.expiresAt).toISOString() : null,
      };
      
      await permissions.grantPermission(permissionData);
      setShowAddDialog(false);
      setFormData({ userEmail: '', permissionLevel: 'viewer', expiresAt: '' });
      setSelectedUser(null);
      setSearchResults([]);
      setOpenAutocomplete(false);
      setSearchCache(new Map()); // Очищаем кэш
      await fetchPermissions();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Ошибка при предоставлении прав доступа');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePermission = async () => {
    if (!editingPermission) return;
    
    try {
      setLoading(true);
      setError(null);
      
      // const updateData: PermissionUpdate = {
      //   permission_level: formData.permissionLevel,
      //   expires_at: formData.expiresAt ? new Date(formData.expiresAt).toISOString() : null,
      // };
      
      // Здесь нужно найти ID права доступа для обновления
      // Пока что используем упрощенный подход
      await permissions.revokeUserPermission(resourceType, resourceId, editingPermission.user_id);
      await permissions.grantPermission({
        user_id: editingPermission.user_id,
        resource_type: resourceType,
        resource_id: resourceId,
        permission_level: formData.permissionLevel,
        expires_at: formData.expiresAt ? new Date(formData.expiresAt).toISOString() : null,
      });
      
      setEditingPermission(null);
      setFormData({ userEmail: '', permissionLevel: 'viewer', expiresAt: '' });
      setOpenAutocomplete(false);
      await fetchPermissions();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Ошибка при обновлении прав доступа');
    } finally {
      setLoading(false);
    }
  };

  const handleRevokePermission = async (userId: string) => {
    try {
      setLoading(true);
      setError(null);
      await permissions.revokeUserPermission(resourceType, resourceId, userId);
      await fetchPermissions();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Ошибка при отзыве прав доступа');
    } finally {
      setLoading(false);
    }
  };

  const handleEditPermission = (permission: UserPermissionResponse) => {
    setEditingPermission(permission);
    setFormData({
      userEmail: permission.email, // Используем email из ответа
      permissionLevel: permission.permission_level,
      expiresAt: permission.expires_at ? new Date(permission.expires_at).toISOString().slice(0, 16) : '',
    });
  };

  const handleCloseAddDialog = () => {
    setShowAddDialog(false);
    setEditingPermission(null);
    setFormData({ userEmail: '', permissionLevel: 'viewer', expiresAt: '' });
    setSelectedUser(null);
    setSearchResults([]);
    setOpenAutocomplete(false);
    setSearchCache(new Map()); // Очищаем кэш
  };

  return (
    <>
      <Dialog 
        open={open} 
        onClose={onClose} 
        fullWidth 
        maxWidth="md"
        disableEnforceFocus={showAddDialog || !!editingPermission}
        disableAutoFocus={showAddDialog || !!editingPermission}
        disableRestoreFocus={showAddDialog || !!editingPermission}
        sx={{
          zIndex: 1300, // Стандартный z-index для диалогов
          '& .MuiDialog-paper': {
            zIndex: 1300
          }
        }}
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Security />
            <Typography variant="h6">
              Права доступа: {resourceName}
            </Typography>
          </Box>
        </DialogTitle>
        
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          
          <Box sx={{ mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="subtitle1">
              Пользователи с правами доступа ({permissionsList.length})
            </Typography>
            <Button
              variant="contained"
              startIcon={<PersonAdd />}
              onClick={() => setShowAddDialog(true)}
              disabled={loading}
            >
              Добавить пользователя
            </Button>
          </Box>
          
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
              <CircularProgress />
            </Box>
          ) : (
            <List>
              {permissionsList.map((permission, index) => (
                <React.Fragment key={permission.user_id}>
                  <ListItem>
                    <Avatar sx={{ mr: 2 }}>
                      <Person />
                    </Avatar>
                    <ListItemText
                      primary={permission.username}
                      secondary={
                        <Box>
                          <Typography variant="body2" color="text.secondary">
                            {permission.email}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Предоставлено: {new Date(permission.granted_at).toLocaleDateString('ru-RU')}
                            {permission.expires_at && (
                              <> • Истекает: {new Date(permission.expires_at).toLocaleDateString('ru-RU')}</>
                            )}
                          </Typography>
                        </Box>
                      }
                    />
                    <ListItemSecondaryAction>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Chip
                          label={getPermissionLabel(permission.permission_level)}
                          color={getPermissionColor(permission.permission_level)}
                          size="small"
                        />
                        <IconButton
                          edge="end"
                          onClick={() => handleEditPermission(permission)}
                          disabled={loading}
                        >
                          <Edit />
                        </IconButton>
                        <IconButton
                          edge="end"
                          onClick={() => handleRevokePermission(permission.user_id)}
                          disabled={loading}
                          color="error"
                        >
                          <Delete />
                        </IconButton>
                      </Box>
                    </ListItemSecondaryAction>
                  </ListItem>
                  {index < permissionsList.length - 1 && <Divider />}
                </React.Fragment>
              ))}
              
              {permissionsList.length === 0 && (
                <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', p: 3 }}>
                  Пользователи с правами доступа не найдены
                </Typography>
              )}
            </List>
          )}
        </DialogContent>
        
        <DialogActions>
          <Button onClick={onClose}>Закрыть</Button>
        </DialogActions>
      </Dialog>

      {/* Диалог добавления/редактирования прав */}
      <Dialog 
        open={showAddDialog || !!editingPermission} 
        onClose={handleCloseAddDialog}
        disableEnforceFocus
        disableAutoFocus
        disableRestoreFocus
        maxWidth="sm"
        fullWidth
        sx={{
          zIndex: 1400, // Выше чем основной диалог (1300)
          '& .MuiDialog-paper': {
            zIndex: 1400
          }
        }}
      >
        <DialogTitle>
          {editingPermission ? 'Редактировать права доступа' : 'Добавить права доступа'}
        </DialogTitle>
        
        <DialogContent sx={{ overflow: 'visible' }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1, overflow: 'visible' }}>
            <Autocomplete
              options={searchResults}
              getOptionLabel={(option) => option.email}
              value={selectedUser}
              onChange={(_event, newValue) => {
                setSelectedUser(newValue);
                if (newValue) {
                  setFormData({ ...formData, userEmail: newValue.email });
                } else {
                  setFormData({ ...formData, userEmail: '' });
                }
                // Принудительно закрываем автодополнение
                setOpenAutocomplete(false);
              }}
              onInputChange={(_event, newInputValue) => {
                setFormData({ ...formData, userEmail: newInputValue });
                
                // Очищаем выбранного пользователя, если поле очищено
                if (newInputValue === '') {
                  setSelectedUser(null);
                  setSearchResults([]);
                  setOpenAutocomplete(false);
                }
                
                // Очищаем результаты, если запрос стал короче 2 символов
                if (newInputValue.length < 2) {
                  setSearchResults([]);
                  setOpenAutocomplete(false);
                }
              }}
              onOpen={() => {
                setOpenAutocomplete(true);
              }}
              onClose={(_event, reason) => {
                setOpenAutocomplete(false);
              }}
              onBlur={() => {
                setOpenAutocomplete(false);
              }}
              open={openAutocomplete}
              loading={searchLoading}
              disabled={!!editingPermission}
              disablePortal={true}
              PaperComponent={({ children, ...other }) => (
                <Paper {...other} sx={{ zIndex: 1500 }}>
                  {children}
                </Paper>
              )}
              sx={{
                '& .MuiAutocomplete-popper': {
                  zIndex: 1500, // Выше чем диалог
                },
                '& .MuiAutocomplete-paper': {
                  zIndex: 1500,
                }
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Email пользователя"
                  type="email"
                  placeholder="user@example.com"
                  helperText={editingPermission ? 'Email пользователя нельзя изменить' : 'Начните вводить email для поиска пользователей'}
                  InputProps={{
                    ...params.InputProps,
                    endAdornment: (
                      <>
                        {searchLoading ? <CircularProgress color="inherit" size={20} /> : null}
                        {params.InputProps.endAdornment}
                      </>
                    ),
                  }}
                />
              )}
              ListboxComponent={({ children, ...other }) => (
                <Box component="ul" {...other} sx={{ zIndex: 1500, position: 'relative' }}>
                  {children}
                </Box>
              )}
              renderOption={(props, option) => {
                const { key, ...otherProps } = props;
                return (
                  <Box 
                    component="li" 
                    key={key} 
                    {...otherProps}
                    onClick={() => {
                      setSelectedUser(option);
                      setFormData({ ...formData, userEmail: option.email });
                      // Принудительно закрываем автодополнение
                      setTimeout(() => {
                        setOpenAutocomplete(false);
                      }, 50);
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Avatar sx={{ width: 32, height: 32 }}>
                        <Person />
                      </Avatar>
                      <Box>
                        <Typography variant="body2" fontWeight="medium">
                          {option.email}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {option.username}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                );
              }}
              noOptionsText="Пользователи не найдены"
              loadingText="Поиск пользователей..."
            />
            
            <FormControl fullWidth>
              <InputLabel>Уровень доступа</InputLabel>
              <Select
                value={formData.permissionLevel}
                onChange={(e) => {
                  setFormData({ ...formData, permissionLevel: e.target.value as PermissionLevel });
                }}
                label="Уровень доступа"
                variant="outlined"
                MenuProps={{
                  disablePortal: false,
                  style: {
                    zIndex: 1500,
                  },
                  PaperProps: {
                    style: {
                      zIndex: 1500,
                    },
                  },
                }}
              >
                {permissionLevels.map((level) => (
                  <MenuItem key={level.value} value={level.value}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Chip label={level.label} color={level.color} size="small" />
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            
            <TextField
              label="Дата истечения (опционально)"
              type="datetime-local"
              value={formData.expiresAt}
              onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
              fullWidth
              InputLabelProps={{ shrink: true }}
              helperText="Оставьте пустым для бессрочного доступа"
            />
          </Box>
        </DialogContent>
        
        <DialogActions>
          <Button onClick={handleCloseAddDialog}>Отмена</Button>
          <Button
            onClick={editingPermission ? handleUpdatePermission : handleAddPermission}
            variant="contained"
            disabled={loading || (!editingPermission && !selectedUser)}
          >
            {editingPermission ? 'Обновить' : 'Добавить'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default PermissionManager;
