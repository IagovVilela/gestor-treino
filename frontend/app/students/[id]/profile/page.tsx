'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, User, Mail, Calendar, Target, AlertTriangle } from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';
import { StudentProfile, StudentInjury } from '@/types/student';

export default function StudentProfilePage() {
  const router = useRouter();
  const params = useParams();
  const studentId = params.id as string;
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError('');
      console.log(`[Frontend] Buscando perfil do aluno com ID: ${studentId}`);
      const response = await api.get(`/students/${studentId}/profile`);
      console.log(`[Frontend] Resposta recebida:`, response.data);
      const data = response.data?.data || response.data;
      setProfile(data);
    } catch (err: any) {
      console.error('Erro ao buscar perfil:', err);
      console.error('URL chamada:', `/students/${studentId}/profile`);
      console.error('Status:', err.response?.status);
      console.error('Response:', err.response?.data);
      setError(err.response?.data?.message || 'Erro ao carregar perfil do aluno');
    } finally {
      setLoading(false);
    }
  };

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

    fetchProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user, isHydrated, router, studentId]);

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

  if (error && !profile) {
    return (
      <div className="min-h-screen bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card className="border-red-300 bg-red-50">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                <p className="text-red-900 font-medium">{error}</p>
              </div>
              <Button variant="outline" onClick={() => router.back()}>
                Voltar
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!profile) {
    return null;
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <HomeButton />
              <Button variant="outline" onClick={() => router.back()}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar
              </Button>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">
              Perfil do Aluno
            </h1>
            <div className="w-24" /> {/* Spacer */}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Informações Básicas */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <User className="w-5 h-5 mr-2" />
              Informações Básicas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-900 mb-1">Nome</p>
                <p className="text-gray-600">{profile.user?.name || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900 mb-1">Email</p>
                <p className="text-gray-600 flex items-center">
                  <Mail className="w-4 h-4 mr-2" />
                  {profile.user?.email || 'N/A'}
                </p>
              </div>
              {profile.birthDate && (
                <div>
                  <p className="text-sm font-medium text-gray-900 mb-1">Data de Nascimento</p>
                  <p className="text-gray-600 flex items-center">
                    <Calendar className="w-4 h-4 mr-2" />
                    {new Date(profile.birthDate).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              )}
              {profile.height && (
                <div>
                  <p className="text-sm font-medium text-gray-900 mb-1">Altura</p>
                  <p className="text-gray-600">{profile.height} cm</p>
                </div>
              )}
              {profile.gender && (
                <div>
                  <p className="text-sm font-medium text-gray-900 mb-1">Gênero</p>
                  <p className="text-gray-600 capitalize">{profile.gender}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Objetivo */}
        {profile.objective && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Target className="w-5 h-5 mr-2" />
                Objetivo
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-900 capitalize">{profile.objective}</p>
            </CardContent>
          </Card>
        )}

        {/* Lesões */}
        {profile.studentInjuries && profile.studentInjuries.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Lesões</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {profile.studentInjuries.map((injury: StudentInjury) => (
                  <div
                    key={injury.id}
                    className="p-4 border border-gray-200 rounded-lg"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{injury.bodyPart}</p>
                        <p className="text-sm text-gray-600 mt-1">
                          Tipo: {injury.injuryType} | Severidade: {injury.severity}
                        </p>
                        {injury.description && (
                          <p className="text-sm text-gray-600 mt-2">{injury.description}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Restrições Alimentares */}
        {profile.dietaryRestrictions && profile.dietaryRestrictions.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Restrições Alimentares</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {profile.dietaryRestrictions.map((restriction, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-gray-100 text-gray-900 rounded-full text-sm"
                  >
                    {restriction}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Preferências Alimentares */}
        {profile.preferences && profile.preferences.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Preferências Alimentares</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {profile.preferences.map((preference, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-gray-100 text-gray-900 rounded-full text-sm"
                  >
                    {preference}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
