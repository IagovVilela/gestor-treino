'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/stores/auth-store';
import api from '@/lib/axios';
import { LoginData } from '@/types';

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [formData, setFormData] = useState<LoginData>({
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/auth/login', formData);
      
      // O TransformInterceptor envolve a resposta em { data, statusCode, timestamp }
      const responseData = response.data?.data || response.data;
      const { user, accessToken, refreshToken } = responseData;

      // Validar resposta
      if (!user || !accessToken) {
        if (process.env.NODE_ENV === 'development') {
          console.error('Resposta inválida do servidor:', response.data);
        }
        setError('Resposta inválida do servidor. Tente novamente.');
        setLoading(false);
        return;
      }

      setAuth(user, accessToken, refreshToken);

      // Redirecionar baseado no role
      // Usar window.location.href para forçar reload completo e atualizar middleware
      const userRole = user.role || 'ALUNO';
      let redirectPath = '/dashboard';
      
      if (userRole === 'ADMIN') {
        redirectPath = '/dashboard/admin';
      } else if (userRole === 'PERSONAL') {
        redirectPath = '/dashboard/personal';
      }
      
      // Forçar navegação completa para atualizar o estado
      window.location.href = redirectPath;
    } catch (err: any) {
      // Erro de rede (backend não está rodando)
      if (err.code === 'ERR_NETWORK' || err.message === 'Network Error' || !err.response) {
        setError('Não foi possível conectar ao servidor. Verifique se o backend está rodando na porta 3001.');
        setLoading(false);
        return;
      }
      
      const errorData = err.response?.data;
      let errorMessage = 'Erro ao fazer login. Tente novamente.';
      
      // O HttpExceptionFilter retorna: { statusCode, message, timestamp, path, method }
      if (errorData) {
        // Mensagem direta do backend
        if (typeof errorData.message === 'string') {
          errorMessage = errorData.message;
        } else if (errorData.message?.message) {
          // Se message for um objeto com propriedade message
          errorMessage = errorData.message.message;
        } else if (Array.isArray(errorData.message)) {
          // Se for array de validação
          errorMessage = errorData.message.join(', ');
        } else if (errorData.error) {
          errorMessage = errorData.error;
        }
      }
      
      // Erro 401 - Credenciais inválidas (mensagem padrão se não houver mensagem específica)
      if (err.response?.status === 401 && errorMessage === 'Erro ao fazer login. Tente novamente.') {
        errorMessage = 'Email ou senha incorretos. Verifique suas credenciais.';
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="w-full max-w-md p-8 bg-white border border-gray-200 rounded-lg">
        <h1 className="text-3xl font-bold text-center mb-6 text-gray-900">
          Login
        </h1>

        {error && (
          <div className="mb-4 p-3 bg-gray-50 border border-gray-300 text-gray-900 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-900 mb-1">
              Email
            </label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
              placeholder="seu@email.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-900 mb-1">
              Senha
            </label>
            <Input
              id="password"
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
              placeholder="••••••••"
            />
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={loading}
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-gray-600">
          Não tem uma conta? Entre em contato com o administrador do sistema.
        </p>
      </div>
    </div>
  );
}

