import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('mindtrack_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  res => res,
  err => {
    // expired or invalid token, clear storage so the app sends the user back to login
    if (err.response?.status === 401) {
      localStorage.removeItem('mindtrack_token');
      localStorage.removeItem('mindtrack_user');
    }
    return Promise.reject(err);
  }
);

export const register = (data) => api.post('/auth/register', data);
export const login = (data) => api.post('/auth/login', data);

export const getMoods = () => api.get('/moods');
export const createMood = (data) => api.post('/moods', data);
export const updateMood = (id, data) => api.put(`/moods/${id}`, data);
export const deleteMood = (id) => api.delete(`/moods/${id}`);
export const getDashboard = () => api.get('/moods/dashboard');
