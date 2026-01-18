'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Trash2 } from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'PERSONAL' | 'ALUNO';
  createdAt: string;
}

export default function UsersPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user || user.role !== 'ADMIN') {
      router.push('/dashboard/admin');
      return;
    }

    fetchUsers();
  }, [isAuthenticated, user, isHydrated]);

  const fetchUsers = async () => {
    try {
      setError(null);
      const response = await api.get('/users');
      const responseData = response.data?.data || response.data;
      setUsers(Array.isArray(responseData) ? responseData : []);
    } catch (error: any) {
      console.error('Erro ao buscar usuários:', error);
      
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        setError('Não foi possível conectar ao servidor. Verifique se o backend está rodando na porta 3001.');
      } else if (error.response?.status === 401) {
        setError('Sessão expirada. Por favor, faça login novamente.');
        setTimeout(() => router.push('/login'), 2000);
      } else {
        setError(error.response?.data?.message || 'Erro ao carregar usuários. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (userId: string, userName: string) => {
    // Confirmar exclusão
    const confirmed = window.confirm(
      `Tem certeza que deseja excluir o usuário "${userName}"?\n\nEsta ação não pode ser desfeita.`
    );

    if (!confirmed) {
      return;
    }

    try {
      await api.delete(`/users/${userId}`);
      // Recarregar lista de usuários
      await fetchUsers();
    } catch (error: any) {
      console.error('Erro ao excluir usuário:', error);
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        'Erro ao excluir usuário';
      alert(errorMessage);
    }
  };

  if (!isHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Carregando...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user || user.role !== 'ADMIN') {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <HomeButton />
            <h1 className="text-3xl font-bold text-gray-900">Usuários</h1>
          </div>
          <Button onClick={() => router.push('/dashboard/admin/users/create')}>
            + Criar Usuário
          </Button>
        </div>

        <div className="bg-white rounded-lg shadow overflow-hidden">
          {error && (
            <div className="p-4 bg-gray-50 border-b border-gray-200">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-gray-900 font-medium">{error}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={fetchUsers}
                  >
                    Tentar Novamente
                  </Button>
                </div>
                {error.includes('conectar ao servidor') && (
                  <div className="text-sm text-gray-600 mt-2 space-y-1">
                    <p>Para resolver:</p>
                    <ol className="list-decimal list-inside space-y-1 ml-2">
                      <li>Certifique-se de que o backend está rodando na porta 3001</li>
                      <li>Execute no diretório backend: <code className="bg-gray-200 px-1 rounded">npm run start:dev</code></li>
                      <li>Verifique se o arquivo <code className="bg-gray-200 px-1 rounded">frontend/.env.local</code> existe com: <code className="bg-gray-200 px-1 rounded">NEXT_PUBLIC_API_URL=http://localhost:3001</code></li>
                    </ol>
                  </div>
                )}
              </div>
            </div>
          )}
          {loading && (
            <div className="p-8 text-center">Carregando...</div>
          )}
          {!loading && !error && users.length === 0 && (
            <div className="p-8 text-center text-gray-500">
              Nenhum usuário encontrado.
            </div>
          )}
          {!loading && !error && users.length > 0 && (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nome
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tipo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Data de Criação
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {u.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {u.email}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-900">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(u.createdAt).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push(`/dashboard/admin/users/${u.id}/edit`)}
                        >
                          Editar
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(u.id, u.name)}
                          className="text-red-600 hover:text-red-700 hover:border-red-300"
                          disabled={u.id === user?.id}
                          title={u.id === user?.id ? 'Você não pode excluir seu próprio usuário' : 'Excluir usuário'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}


