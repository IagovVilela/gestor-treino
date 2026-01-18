'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, User, Mail, Calendar, MessageSquare } from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';

interface Student {
  userId: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  createdAt?: string;
}

export default function StudentsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    if (user.role !== 'PERSONAL' && user.role !== 'ADMIN') {
      router.push('/dashboard');
      return;
    }

    fetchStudents();
  }, [isAuthenticated, user, isHydrated, router]);

  const fetchStudents = async () => {
    // Verificação adicional de segurança
    if (!user || (user.role !== 'PERSONAL' && user.role !== 'ADMIN')) {
      setError('Você não tem permissão para acessar esta página. Apenas Personal Trainers e Administradores podem ver alunos.');
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const response = await api.get('/students');
      const data = response.data?.data || response.data;
      const studentsList = Array.isArray(data) ? data : [];
      setStudents(studentsList.map((student: any) => ({
        userId: student.userId || student.user?.id,
        user: {
          id: student.user?.id || student.userId,
          name: student.user?.name || '',
          email: student.user?.email || '',
        },
        createdAt: student.createdAt,
      })));
    } catch (error: any) {
      console.error('Erro ao buscar alunos:', error);
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        setError('Não foi possível conectar ao servidor. Verifique se o backend está rodando na porta 3001.');
      } else if (error.response?.status === 401) {
        setError('Sessão expirada. Por favor, faça login novamente.');
        setTimeout(() => router.push('/login'), 2000);
      } else if (error.response?.status === 403) {
        setError('Você não tem permissão para ver alunos. Certifique-se de estar logado como Personal Trainer ou Administrador.');
      } else {
        setError(error.response?.data?.message || 'Erro ao carregar alunos. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isHydrated || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="text-gray-600">Carregando...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user || (user.role !== 'PERSONAL' && user.role !== 'ADMIN')) {
    return null;
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <HomeButton />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Meus Alunos</h1>
                <p className="text-gray-600 mt-1">Gerencie seus alunos</p>
              </div>
            </div>
            <Button onClick={() => router.push('/dashboard/personal/students/create')}>
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Aluno
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <Card className="mb-6 border-red-300 bg-red-50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-red-900 font-medium">{error}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchStudents}
                >
                  Tentar Novamente
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {students.length === 0 && !error ? (
          <Card>
            <CardContent className="py-12 text-center">
              <User className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">Nenhum aluno encontrado</p>
              <Button onClick={() => router.push('/dashboard/personal/students/create')}>
                Adicionar Primeiro Aluno
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {students.map((student) => (
              <Card
                key={student.userId}
                className="cursor-pointer hover:border-gray-300 transition-colors"
                onClick={() => router.push(`/students/${student.userId}/profile`)}
              >
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <User className="w-5 h-5 mr-2" />
                    {student.user.name}
                  </CardTitle>
                  <CardDescription className="flex items-center">
                    <Mail className="w-4 h-4 mr-2" />
                    {student.user.email}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {student.createdAt && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Calendar className="w-4 h-4 mr-2" />
                      Cadastrado em {new Date(student.createdAt).toLocaleDateString('pt-BR')}
                    </div>
                  )}
                  <div className="mt-4 flex flex-col gap-2">
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/students/${student.userId}/profile`);
                        }}
                      >
                        Ver Perfil
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/nutrition/students/${student.userId}`);
                        }}
                      >
                        Análise Nutricional
                      </Button>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/evolution?studentId=${student.userId}`);
                        }}
                      >
                        Evolução Física
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/chat?userId=${student.userId}`);
                        }}
                      >
                        <MessageSquare className="w-4 h-4 mr-2" />
                        Chat
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}




