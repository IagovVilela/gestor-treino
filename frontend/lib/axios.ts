import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: false,
});

// Request interceptor - Adiciona token automaticamente
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Verificar se está no navegador antes de acessar localStorage
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('accessToken');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor - Refresh token automático
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    // Se não há request config, rejeitar diretamente
    if (!originalRequest) {
      return Promise.reject(error);
    }

    // Não tentar refresh token para erros 409 (Conflict) ou rotas públicas
    if (error.response?.status === 409) {
      return Promise.reject(error);
    }

    // Não tentar refresh token em rotas de autenticação (login, register, refresh)
    const isAuthRoute = originalRequest.url?.includes('/auth/login') || 
                        originalRequest.url?.includes('/auth/register') ||
                        originalRequest.url?.includes('/auth/refresh');

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthRoute) {
      originalRequest._retry = true;

      // Verificar se está no navegador antes de acessar localStorage
      if (typeof window === 'undefined') {
        return Promise.reject(error);
      }

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) {
          // Não há refresh token, redirecionar para login
          if (typeof window !== 'undefined') {
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            // Evitar múltiplos redirecionamentos
            if (!window.location.pathname.includes('/login')) {
              window.location.href = '/login';
            }
          }
          return Promise.reject(new Error('No refresh token available'));
        }

        const response = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/auth/refresh`,
          { refreshToken },
          {
            headers: {
              'Content-Type': 'application/json',
            },
          },
        );

        // O TransformInterceptor envolve a resposta em { data, statusCode, timestamp }
        // Então a resposta real está em response.data.data
        const responseData = response.data?.data || response.data;
        const accessToken = responseData?.accessToken || responseData?.access_token;
        const newRefreshToken = responseData?.refreshToken || responseData?.refresh_token;

        if (!accessToken) {
          if (process.env.NODE_ENV === 'development') {
            console.error('Refresh token response structure:', {
              fullResponse: response.data,
              extractedData: responseData,
            });
          }
          throw new Error('No access token in refresh response');
        }

        localStorage.setItem('accessToken', accessToken);
        if (newRefreshToken) {
          localStorage.setItem('refreshToken', newRefreshToken);
        }

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        }

        return api(originalRequest);
      } catch (refreshError: any) {
        // Refresh falhou, limpar tokens e redirecionar para login
        if (typeof window !== 'undefined') {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          // Evitar múltiplos redirecionamentos
          if (!window.location.pathname.includes('/login')) {
            setTimeout(() => {
              window.location.href = '/login';
            }, 100);
          }
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export default api;

