'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StudentProfile, StudentInjury, Gender, Objective, InjuryType, Severity } from '@/types/student';
import { HomeButton } from '@/components/navigation/HomeButton';

export default function PhysicalProfilePage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [injuries, setInjuries] = useState<StudentInjury[]>([]);
  const [formData, setFormData] = useState({
    birthDate: '',
    height: '',
    gender: '' as Gender | '',
    objective: '' as Objective | '',
    dietaryRestrictions: [] as string[],
    preferences: [] as string[],
  });
  const [newRestriction, setNewRestriction] = useState('');
  const [newPreference, setNewPreference] = useState('');
  const [showInjuryForm, setShowInjuryForm] = useState(false);
  const [injuryForm, setInjuryForm] = useState({
    injuryType: '' as InjuryType | '',
    bodyPart: '',
    description: '',
    severity: '' as Severity | '',
    restrictions: '',
  });

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user || user.role !== 'ALUNO') {
      router.push('/dashboard');
      return;
    }

    loadProfile();
  }, [isAuthenticated, user, isHydrated, router]);

  const loadProfile = async () => {
    try {
      const response = await api.get('/students/profile');
      const data = response.data?.data || response.data;
      setProfile(data);
      
      if (data) {
        setFormData({
          birthDate: data.birthDate ? new Date(data.birthDate).toISOString().split('T')[0] : '',
          height: data.height?.toString() || '',
          gender: data.gender || '',
          objective: data.objective || '',
          dietaryRestrictions: data.dietaryRestrictions || [],
          preferences: data.preferences || [],
        });
        setInjuries(data.studentInjuries || []);
      }
    } catch (error) {
      console.error('Erro ao carregar perfil físico:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const updateData: any = {
        ...formData,
        height: formData.height ? parseFloat(formData.height) : undefined,
      };
      
      if (!updateData.height) delete updateData.height;
      if (!updateData.birthDate) delete updateData.birthDate;
      if (!updateData.gender) delete updateData.gender;
      if (!updateData.objective) delete updateData.objective;

      await api.put(`/students/${profile?.id}/profile`, updateData);
      await loadProfile();
    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveObjective = async () => {
    if (!formData.objective || !profile) return;
    setSaving(true);
    try {
      await api.put(`/students/${profile.id}/objective`, { objective: formData.objective });
      await loadProfile();
    } catch (error) {
      console.error('Erro ao salvar objetivo:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRestrictions = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      await api.put(`/students/${profile.id}/dietary-restrictions`, {
        restrictions: formData.dietaryRestrictions,
      });
      await loadProfile();
    } catch (error) {
      console.error('Erro ao salvar restrições:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleSavePreferences = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      await api.put(`/students/${profile.id}/preferences`, {
        preferences: formData.preferences,
      });
      await loadProfile();
    } catch (error) {
      console.error('Erro ao salvar preferências:', error);
    } finally {
      setSaving(false);
    }
  };

  const addRestriction = () => {
    if (newRestriction.trim()) {
      setFormData({
        ...formData,
        dietaryRestrictions: [...formData.dietaryRestrictions, newRestriction.trim()],
      });
      setNewRestriction('');
    }
  };

  const removeRestriction = (index: number) => {
    setFormData({
      ...formData,
      dietaryRestrictions: formData.dietaryRestrictions.filter((_, i) => i !== index),
    });
  };

  const addPreference = () => {
    if (newPreference.trim()) {
      setFormData({
        ...formData,
        preferences: [...formData.preferences, newPreference.trim()],
      });
      setNewPreference('');
    }
  };

  const removePreference = (index: number) => {
    setFormData({
      ...formData,
      preferences: formData.preferences.filter((_, i) => i !== index),
    });
  };

  const handleCreateInjury = async () => {
    if (!profile || !injuryForm.injuryType || !injuryForm.bodyPart || !injuryForm.severity) {
      return;
    }
    setSaving(true);
    try {
      await api.post(`/students/${profile.id}/injuries`, {
        ...injuryForm,
        restrictions: injuryForm.restrictions ? JSON.parse(injuryForm.restrictions) : undefined,
      });
      setShowInjuryForm(false);
      setInjuryForm({
        injuryType: '' as InjuryType | '',
        bodyPart: '',
        description: '',
        severity: '' as Severity | '',
        restrictions: '',
      });
      await loadProfile();
    } catch (error) {
      console.error('Erro ao criar lesão:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteInjury = async (injuryId: string) => {
    if (!confirm('Tem certeza que deseja deletar esta lesão?')) return;
    setSaving(true);
    try {
      await api.delete(`/students/injuries/${injuryId}`);
      await loadProfile();
    } catch (error) {
      console.error('Erro ao deletar lesão:', error);
    } finally {
      setSaving(false);
    }
  };

  if (!isHydrated || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Carregando...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user || user.role !== 'ALUNO') {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 flex items-center gap-4">
          <HomeButton />
          <Button variant="outline" onClick={() => router.push('/profile')}>
            ← Voltar ao Perfil
          </Button>
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-6">Perfil Físico</h1>

        {/* Informações Básicas */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Informações Básicas</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Data de Nascimento
              </label>
              <Input
                type="date"
                value={formData.birthDate}
                onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Altura (cm)
              </label>
              <Input
                type="number"
                value={formData.height}
                onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                placeholder="175"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Gênero
              </label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value as Gender })}
              >
                <option value="">Selecione</option>
                <option value="MALE">Masculino</option>
                <option value="FEMALE">Feminino</option>
                <option value="OTHER">Outro</option>
              </select>
            </div>
          </div>
          <Button onClick={handleSaveProfile} disabled={saving} className="mt-4">
            {saving ? 'Salvando...' : 'Salvar Informações'}
          </Button>
        </div>

        {/* Objetivo */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Objetivo Principal</h2>
          <select
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mb-4"
            value={formData.objective}
            onChange={(e) => setFormData({ ...formData, objective: e.target.value as Objective })}
          >
            <option value="">Selecione seu objetivo</option>
            <option value="HYPERTROPHY">Hipertrofia</option>
            <option value="WEIGHT_LOSS">Emagrecimento</option>
            <option value="HEALTH">Saúde</option>
            <option value="ENDURANCE">Resistência</option>
            <option value="STRENGTH">Força</option>
          </select>
          <Button onClick={handleSaveObjective} disabled={saving || !formData.objective}>
            {saving ? 'Salvando...' : 'Salvar Objetivo'}
          </Button>
        </div>

        {/* Lesões */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Lesões</h2>
            <Button onClick={() => setShowInjuryForm(!showInjuryForm)}>
              {showInjuryForm ? 'Cancelar' : '+ Adicionar Lesão'}
            </Button>
          </div>

          {showInjuryForm && (
            <div className="border rounded-lg p-4 mb-4 bg-gray-50">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tipo de Lesão
                  </label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={injuryForm.injuryType}
                    onChange={(e) => setInjuryForm({ ...injuryForm, injuryType: e.target.value as InjuryType })}
                  >
                    <option value="">Selecione</option>
                    <option value="JOINT">Articulação</option>
                    <option value="MUSCLE">Músculo</option>
                    <option value="TENDON">Tendão</option>
                    <option value="LIGAMENT">Ligamento</option>
                    <option value="BONE">Osso</option>
                    <option value="OTHER">Outro</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Parte do Corpo
                  </label>
                  <Input
                    value={injuryForm.bodyPart}
                    onChange={(e) => setInjuryForm({ ...injuryForm, bodyPart: e.target.value })}
                    placeholder="Ex: Joelho direito"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Gravidade
                  </label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={injuryForm.severity}
                    onChange={(e) => setInjuryForm({ ...injuryForm, severity: e.target.value as Severity })}
                  >
                    <option value="">Selecione</option>
                    <option value="MILD">Leve</option>
                    <option value="MODERATE">Moderada</option>
                    <option value="SEVERE">Severa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descrição
                  </label>
                  <Input
                    value={injuryForm.description}
                    onChange={(e) => setInjuryForm({ ...injuryForm, description: e.target.value })}
                    placeholder="Descrição da lesão"
                  />
                </div>
              </div>
              <Button onClick={handleCreateInjury} disabled={saving} className="mt-4">
                {saving ? 'Salvando...' : 'Adicionar Lesão'}
              </Button>
            </div>
          )}

          <div className="space-y-2">
            {injuries.map((injury) => (
              <div key={injury.id} className="border rounded-lg p-4 flex justify-between items-start">
                <div>
                  <p className="font-medium">{injury.bodyPart}</p>
                  <p className="text-sm text-gray-600">
                    {injury.injuryType} - {injury.severity}
                  </p>
                  {injury.description && (
                    <p className="text-sm text-gray-500 mt-1">{injury.description}</p>
                  )}
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDeleteInjury(injury.id)}
                  disabled={saving}
                >
                  Deletar
                </Button>
              </div>
            ))}
            {injuries.length === 0 && (
              <p className="text-gray-500 text-center py-4">Nenhuma lesão cadastrada</p>
            )}
          </div>
        </div>

        {/* Restrições Alimentares */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Restrições Alimentares</h2>
          <div className="flex gap-2 mb-4">
            <Input
              value={newRestriction}
              onChange={(e) => setNewRestriction(e.target.value)}
              placeholder="Ex: Intolerância à lactose"
              onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addRestriction())}
            />
            <Button onClick={addRestriction}>Adicionar</Button>
          </div>
          <div className="space-y-2 mb-4">
            {formData.dietaryRestrictions.map((restriction, index) => (
              <div key={index} className="flex items-center justify-between border rounded-lg p-2">
                <span>{restriction}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeRestriction(index)}
                >
                  ×
                </Button>
              </div>
            ))}
          </div>
          <Button onClick={handleSaveRestrictions} disabled={saving}>
            {saving ? 'Salvando...' : 'Salvar Restrições'}
          </Button>
        </div>

        {/* Preferências Alimentares */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Preferências Alimentares</h2>
          <div className="flex gap-2 mb-4">
            <Input
              value={newPreference}
              onChange={(e) => setNewPreference(e.target.value)}
              placeholder="Ex: Prefere frango ao invés de carne vermelha"
              onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addPreference())}
            />
            <Button onClick={addPreference}>Adicionar</Button>
          </div>
          <div className="space-y-2 mb-4">
            {formData.preferences.map((preference, index) => (
              <div key={index} className="flex items-center justify-between border rounded-lg p-2">
                <span>{preference}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removePreference(index)}
                >
                  ×
                </Button>
              </div>
            ))}
          </div>
          <Button onClick={handleSavePreferences} disabled={saving}>
            {saving ? 'Salvando...' : 'Salvar Preferências'}
          </Button>
        </div>
      </div>
    </div>
  );
}







