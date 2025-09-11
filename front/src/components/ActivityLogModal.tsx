import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Pagination,
  Alert,
  CircularProgress,
  Tabs,
  Tab,
  Card,
  CardContent
} from '@mui/material';
import { Close, Refresh, FilterList, Timeline } from '@mui/icons-material';
import { activityLogs } from '../api';
import type { ActivityLogResponse, ActivityLogSummary } from '../api.d';

interface ActivityLogModalProps {
  open: boolean;
  onClose: () => void;
  resourceType?: string;
  resourceId?: string;
  resourceName?: string;
}

const ActivityLogModal: React.FC<ActivityLogModalProps> = ({
  open,
  onClose,
  resourceType,
  resourceId,
  resourceName
}) => {
  const [tabValue, setTabValue] = useState(0);
  const [activities, setActivities] = useState<ActivityLogResponse[]>([]);
  const [summary, setSummary] = useState<ActivityLogSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);
  const [total, setTotal] = useState(0);
  const [summaryLoading, setSummaryLoading] = useState(false);
  
  // Фильтры
  const [filters, setFilters] = useState({
    resource_type: '',
    action_type: ''
  });

  const fetchActivities = async () => {
    try {
      setLoading(true);
      setError(null);
      
      let response;
      
      if (resourceType && resourceId) {
        // Получаем активность для конкретного ресурса
        response = await activityLogs.getResourceActivityLogs(resourceType, resourceId, {
          page,
          page_size: pageSize
        });
      } else {
        // Получаем общую активность
        response = await activityLogs.getActivityLogs({
          page,
          page_size: pageSize,
          resource_type: filters.resource_type || undefined,
          action_type: filters.action_type || undefined
        });
      }
      
      if (response && response.data) {
        setActivities(response.data.activities || []);
        setTotal(response.data.total || 0);
      } else {
        setActivities([]);
        setTotal(0);
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Ошибка при загрузке журнала активности');
      setActivities([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      setSummaryLoading(true);
      const response = await activityLogs.getActivitySummary(30);
      if (response && response.data) {
        setSummary(response.data);
      } else {
        setSummary(null);
      }
    } catch (err: any) {
      // Не показываем ошибку для сводки, так как это не критично
      setSummary(null);
    } finally {
      setSummaryLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchActivities();
      if (tabValue === 1) {
        fetchSummary();
      }
    }
  }, [open, page, pageSize, filters, tabValue]);

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleFilterChange = (field: string, value: string) => {
    setFilters(prev => ({ ...prev, [field]: value }));
    setPage(1); // Сбрасываем на первую страницу при изменении фильтров
  };

  const handleRefresh = () => {
    fetchActivities();
    if (tabValue === 1) {
      fetchSummary();
    }
  };

  const getActionColor = (actionType: string) => {
    const colors: Record<string, string> = {
      'file_upload': 'success',
      'file_download': 'info',
      'file_delete': 'error',
      'file_update': 'warning',
      'project_create': 'success',
      'project_update': 'warning',
      'project_delete': 'error',
      'directory_create': 'success',
      'directory_update': 'warning',
      'directory_delete': 'error',
      'permission_grant': 'success',
      'permission_revoke': 'error',
      'user_login': 'info',
      'user_logout': 'default'
    };
    return colors[actionType] || 'default';
  };

  const getActionLabel = (actionType: string) => {
    const labels: Record<string, string> = {
      'file_upload': 'Загрузка файла',
      'file_download': 'Скачивание файла',
      'file_delete': 'Удаление файла',
      'file_update': 'Обновление файла',
      'file_move': 'Перемещение файла',
      'file_metadata_update': 'Обновление метаданных',
      'file_version_create': 'Создание версии',
      'file_version_restore': 'Восстановление версии',
      'project_create': 'Создание проекта',
      'project_update': 'Обновление проекта',
      'project_delete': 'Удаление проекта',
      'directory_create': 'Создание папки',
      'directory_update': 'Обновление папки',
      'directory_delete': 'Удаление папки',
      'permission_grant': 'Предоставление прав',
      'permission_revoke': 'Отзыв прав',
      'permission_update': 'Обновление прав',
      'user_login': 'Вход в систему',
      'user_logout': 'Выход из системы',
      'user_register': 'Регистрация'
    };
    return labels[actionType] || actionType;
  };

  const getResourceTypeLabel = (resourceType: string) => {
    const labels: Record<string, string> = {
      'project': 'Проект',
      'file': 'Файл',
      'directory': 'Папка'
    };
    return labels[resourceType] || resourceType;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('ru-RU');
  };

  const totalPages = total > 0 ? Math.ceil(total / pageSize) : 0;

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      disableEnforceFocus
      disableAutoFocus
      disableRestoreFocus
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Timeline />
          <Typography variant="h6">
            {resourceType && resourceId ? `Активность: ${resourceName}` : 'Журнал активности'}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <IconButton onClick={handleRefresh} size="small" title="Обновить">
            <Refresh />
          </IconButton>
          <IconButton onClick={onClose} size="small">
            <Close />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
          <Tabs value={tabValue} onChange={handleTabChange}>
            <Tab label="Список активностей" />
            <Tab label="Статистика" />
          </Tabs>
        </Box>

        {tabValue === 0 && (
          <>
            {/* Фильтры */}
            <Box sx={{ display: 'flex', gap: 2, mb: 2, alignItems: 'center' }}>
              <FilterList color="action" />
              <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel>Тип ресурса</InputLabel>
                <Select
                  value={filters.resource_type}
                  onChange={(e) => handleFilterChange('resource_type', e.target.value)}
                  label="Тип ресурса"
                >
                  <MenuItem value="">Все</MenuItem>
                  <MenuItem value="project">Проект</MenuItem>
                  <MenuItem value="file">Файл</MenuItem>
                  <MenuItem value="directory">Папка</MenuItem>
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ minWidth: 200 }}>
                <InputLabel>Тип действия</InputLabel>
                <Select
                  value={filters.action_type}
                  onChange={(e) => handleFilterChange('action_type', e.target.value)}
                  label="Тип действия"
                >
                  <MenuItem value="">Все</MenuItem>
                  <MenuItem value="file_upload">Загрузка файла</MenuItem>
                  <MenuItem value="file_download">Скачивание файла</MenuItem>
                  <MenuItem value="file_delete">Удаление файла</MenuItem>
                  <MenuItem value="project_create">Создание проекта</MenuItem>
                  <MenuItem value="user_login">Вход в систему</MenuItem>
                </Select>
              </FormControl>
            </Box>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <CircularProgress />
              </Box>
            ) : (
              <>
                <TableContainer component={Paper} sx={{ maxHeight: 400 }}>
                  <Table stickyHeader>
                    <TableHead>
                      <TableRow>
                        <TableCell>Время</TableCell>
                        <TableCell>Пользователь</TableCell>
                        <TableCell>Действие</TableCell>
                        <TableCell>Ресурс</TableCell>
                        <TableCell>Описание</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {activities && activities.length > 0 ? (
                        activities.map((activity) => (
                          <TableRow key={activity.id}>
                            <TableCell>
                              <Typography variant="caption">
                                {formatDate(activity.created_at)}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2" fontWeight="medium">
                                {activity.username}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={getActionLabel(activity.action_type)}
                                color={getActionColor(activity.action_type) as any}
                                size="small"
                              />
                            </TableCell>
                            <TableCell>
                              <Box>
                                <Typography variant="body2" fontWeight="medium">
                                  {activity.resource_name}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {getResourceTypeLabel(activity.resource_type)}
                                </Typography>
                              </Box>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2">
                                {activity.description || '-'}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={5} align="center">
                            <Typography variant="body2" color="text.secondary">
                              Нет данных для отображения
                            </Typography>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>

                {totalPages > 1 && (
                  <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
                    <Pagination
                      count={totalPages}
                      page={page || 1}
                      onChange={(_, newPage) => setPage(newPage)}
                      color="primary"
                    />
                  </Box>
                )}
              </>
            )}
          </>
        )}

        {tabValue === 1 && (
          <Box>
            {summary ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  <Card sx={{ flex: 1, minWidth: 300 }}>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Общая статистика
                      </Typography>
                      <Typography variant="h4" color="primary">
                        {summary.total_activities || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        активностей за {summary.period_days || 0} дней
                      </Typography>
                    </CardContent>
                  </Card>
                  
                  <Card sx={{ flex: 1, minWidth: 300 }}>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        По типам действий
                      </Typography>
                      {summary.action_breakdown && Object.entries(summary.action_breakdown).map(([action, count]) => (
                        <Box key={action} sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                          <Typography variant="body2">
                            {getActionLabel(action)}
                          </Typography>
                          <Typography variant="body2" fontWeight="medium">
                            {count}
                          </Typography>
                        </Box>
                      ))}
                    </CardContent>
                  </Card>
                </Box>
                
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      По типам ресурсов
                    </Typography>
                    {summary.resource_breakdown && Object.entries(summary.resource_breakdown).map(([resource, count]) => (
                      <Box key={resource} sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2">
                          {getResourceTypeLabel(resource)}
                        </Typography>
                        <Typography variant="body2" fontWeight="medium">
                          {count}
                        </Typography>
                      </Box>
                    ))}
                  </CardContent>
                </Card>
              </Box>
            ) : (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                {summaryLoading ? (
                  <CircularProgress />
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    Нет данных для отображения
                  </Typography>
                )}
              </Box>
            )}
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>
          Закрыть
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ActivityLogModal;
