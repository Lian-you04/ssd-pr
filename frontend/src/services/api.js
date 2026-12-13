import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:3001/api',
  withCredentials: true,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/me') ||
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register');
    const isAuthPage =
      window.location.pathname === '/login' ||
      window.location.pathname === '/register';

    if (error.response?.status === 401 && !isAuthEndpoint && !isAuthPage) {
      window.location.assign('/login');
    }
    return Promise.reject(error);
  }
);

export default api;
