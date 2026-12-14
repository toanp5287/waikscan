import axios, { AxiosError } from 'axios';
import { API_BASE_URL, ROUTES } from '../constants/config';
import type { ApiErrorPayload } from '../types';
import { clearStoredToken, getStoredToken } from '../utils/storage';

export const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
  withCredentials: true,
});

axiosClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorPayload>) => {
    const status = error.response?.status;
    const serverMessage = error.response?.data?.message;

    if (status === 401) {
      clearStoredToken();
      if (
        typeof window !== 'undefined' &&
        window.location.pathname !== ROUTES.LOGIN &&
        window.location.pathname !== ROUTES.AUTH_CALLBACK
      ) {
        window.location.assign(ROUTES.LOGIN);
      }
    }

    const message =
      serverMessage ||
      (error.code === 'ECONNABORTED'
        ? 'Kết nối quá thời gian chờ. Vui lòng thử lại.'
        : 'Không thể kết nối máy chủ. Vui lòng thử lại.');

    return Promise.reject(new Error(message));
  }
);
