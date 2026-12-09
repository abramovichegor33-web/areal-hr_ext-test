import axios from 'axios';
import { Notify } from 'quasar';

const api = axios.create({ baseURL: '/api' });

// Любая ошибка от сервера показывается пользователю уведомлением
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message;
    Notify.create({
      type: 'negative',
      message: Array.isArray(message) ? message.join('. ') : message || 'Не удалось связаться с сервером',
    });
    return Promise.reject(error);
  },
);

export default api;
