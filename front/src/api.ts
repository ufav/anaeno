import axios from 'axios';
import type { ProjectResponse, UserResponse } from './api.d';

const API_URL = 'http://127.0.0.1:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const auth = {
  login: (data: any) => api.post('/auth/login', data),
  register: (data: any) => api.post('/auth/register', data),
};

export const users = {
  getMe: () => api.get<UserResponse>('/auth/users/me'), // <-- Вот здесь нужно исправить
};

export const projects = {
  createProject: (data: { name: string; description?: string }) =>
    api.post<ProjectResponse>('/projects/', data),
  getProjects: () => api.get<{ projects: ProjectResponse[] }>('/projects/'),
  getProjectDetails: (id: string) => api.get<ProjectResponse>(`/projects/${id}`),
};

export default api;