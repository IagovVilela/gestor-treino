'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { User } from '@/types';
import { HomeButton } from '@/components/navigation/HomeButton';

export default function ProfilePage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [profile, setProfile] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    avatar: '',
  });

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    loadProfile();
  }, [isAuthenticated, user, isHydrated, router]);

  const loadProfile = async () => {
    try {
      const response = await api.get('/users/profile');
      const userData = response.data?.data || response.data;
      setProfile(userData);
      setFormData({
        name: userData.name || '',
        email: userData.email || '',
        avatar: userData.avatar || '',
      });
    } catch (error) {
      console.error('Erro ao carregar perfil:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);

    try {
      const response = await api.put('/users/profile', formData);
      const updatedUser = response.data?.data || response.data;
      setProfile(updatedUser);
      // Atualizar store também
      // TODO: Atualizar auth store
    } catch (error) {
      console.error('Erro ao atualizar perfil:', error);
    } finally {
      setUpdating(false);
    }
  };

  if (!isHydrated || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Carregando...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <HomeButton />
          <h1 className="text-3xl font-bold text-gray-900">Meu Perfil</h1>
        </div>

        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Informações Básicas</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Nome
              </label>
              <Input
                id="name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                disabled
                className="bg-gray-100"
              />
              <p className="text-xs text-gray-500 mt-1">O email não pode ser alterado</p>
            </div>

            <div>
              <label htmlFor="avatar" className="block text-sm font-medium text-gray-700 mb-1">
                URL do Avatar
              </label>
              <Input
                id="avatar"
                type="url"
                value={formData.avatar}
                onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                placeholder="https://example.com/avatar.jpg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Role
              </label>
              <Input
                value={user.role}
                disabled
                className="bg-gray-100"
              />
            </div>

            <Button type="submit" disabled={updating}>
              {updating ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
          </form>
        </div>

        {user.role === 'ALUNO' && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Perfil Físico</h2>
            <p className="text-gray-600 mb-4">
              Configure seu objetivo, lesões, restrições alimentares e preferências.
            </p>
            <Button onClick={() => router.push('/profile/physical')}>
              Gerenciar Perfil Físico
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}







