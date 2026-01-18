'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  UserPlus,
  Dumbbell,
  UtensilsCrossed,
  Users,
  TrendingUp,
  Calendar,
  Target,
  Activity,
  BarChart3,
  MessageSquare,
} from 'lucide-react';
import { NotificationsBell } from '@/components/notifications/NotificationsBell';
import { StatCardSkeleton } from '@/components/loaders/StatCardSkeleton';
import { ChartSkeleton } from '@/components/loaders/ChartSkeleton';
import { PageLoader } from '@/components/loaders/PageLoader';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';

interface PersonalDashboardStats {
  totalStudents: number;
  activeWorkouts: number;
  activeNutritionPlans: number;
  averageAdherenceRate: number;
  studentsWithLowAdherence?: number;
  pendingFeedbacks?: number;
  adherenceByStudent?: Array<{ studentId: string; studentName: string; adherence: number }>;
  adherenceChartData?: Array<{ date: string; adherence: number }>;
}

export default function PersonalDashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [dashboardStats, setDashboardStats] = useState<PersonalDashboardStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    if (user.role !== 'PERSONAL') {
      router.push('/dashboard');
    } else {
      fetchPersonalDashboardStats();
    }
  }, [isAuthenticated, user, isHydrated, router]);

  const fetchPersonalDashboardStats = async () => {
    try {
      setLoadingStats(true);
      const response = await api.get('/users/dashboard/personal/stats');
      setDashboardStats(response.data?.data || response.data);
    } catch (error) {
      console.error('Erro ao buscar estatísticas do dashboard:', error);
      setDashboardStats({
        totalStudents: 0,
        activeWorkouts: 0,
        activeNutritionPlans: 0,
        averageAdherenceRate: 0,
      });
    } finally {
      setLoadingStats(false);
    }
  };

  if (!isHydrated) {
    return <PageLoader />;
  }

  if (!isAuthenticated || !user || user.role !== 'PERSONAL') {
    return null;
  }

  const stats = [
    {
      title: 'Meus Alunos',
      value: loadingStats ? '...' : (dashboardStats?.totalStudents || 0).toString(),
      change: '+0',
      icon: Users,
    },
    {
      title: 'Treinos Ativos',
      value: loadingStats ? '...' : (dashboardStats?.activeWorkouts || 0).toString(),
      change: '+0',
      icon: Dumbbell,
    },
    {
      title: 'Planos Nutricionais',
      value: loadingStats ? '...' : (dashboardStats?.activeNutritionPlans || 0).toString(),
      change: '+0',
      icon: UtensilsCrossed,
    },
    {
      title: 'Taxa de Aderência',
      value: loadingStats ? '...' : `${Math.round(dashboardStats?.averageAdherenceRate || 0)}%`,
      change: '+0%',
      icon: TrendingUp,
    },
  ];

  const quickActions = [
    {
      title: 'Meus Alunos',
      description: 'Ver e gerenciar seus alunos',
      icon: Users,
      href: '/dashboard/personal/students',
      badge: 'Gerenciar',
    },
    {
      title: 'Criar Aluno',
      description: 'Adicionar novo aluno ao sistema',
      icon: UserPlus,
      href: '/dashboard/personal/students/create',
      badge: 'Novo',
    },
    {
      title: 'Criar Treino',
      description: 'Criar e gerenciar treinos',
      icon: Dumbbell,
      href: '/workouts/create',
      badge: 'Novo',
    },
    {
      title: 'Criar Plano Nutricional',
      description: 'Criar plano nutricional para aluno',
      icon: UtensilsCrossed,
      href: '/nutrition/plans/create',
      badge: 'Novo',
    },
    {
      title: 'Gerenciar Planos Nutricionais',
      description: 'Ver e gerenciar todos os planos nutricionais',
      icon: UtensilsCrossed,
      href: '/nutrition/plans',
      badge: 'Gerenciar',
    },
    {
      title: 'Biblioteca de Exercícios',
      description: 'Ver e criar exercícios',
      icon: Dumbbell,
      href: '/exercises',
      badge: 'Acessar',
    },
    {
      title: 'Mensagens',
      description: 'Conversar com seus alunos',
      icon: MessageSquare,
      href: '/chat',
      badge: 'Acessar',
    },
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold text-gray-900">
                  Painel Personal Trainer
                </h1>
                <Badge className="bg-gray-900 text-white border-gray-900">
                  PERSONAL
                </Badge>
              </div>
              <p className="text-gray-600">
                Bem-vindo, {user.name} • Gerencie seus alunos e treinos
              </p>
            </div>
            <div className="flex items-center gap-4">
              <NotificationsBell />
              <Button
                variant="outline"
                onClick={() => router.push('/profile')}
              >
                <Target className="w-4 h-4 mr-2" />
                Perfil
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {loadingStats ? (
            Array.from({ length: 4 }).map((_, index) => (
              <StatCardSkeleton key={index} />
            ))
          ) : (
            stats.map((stat, index) => (
              <motion.div
                key={stat.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1, type: 'spring', stiffness: 100 }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
              >
                <Card className="bg-white border-gray-200 hover:border-gray-300 hover:shadow-lg transition-all duration-300 cursor-pointer">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <motion.div 
                        className="p-3 rounded-lg bg-gray-100"
                        whileHover={{ rotate: [0, -10, 10, -10, 0], transition: { duration: 0.5 } }}
                      >
                        <stat.icon className="w-6 h-6 text-gray-700" />
                      </motion.div>
                      <div className="flex items-center gap-1 text-gray-600 text-sm">
                        <TrendingUp className="w-4 h-4" />
                        <span>{stat.change}</span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 mb-1">{stat.title}</p>
                    <motion.p 
                      className="text-3xl font-bold text-gray-900"
                      initial={{ scale: 0.8 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: index * 0.1 + 0.2, type: 'spring' }}
                    >
                      {stat.value}
                    </motion.p>
                  </CardContent>
                </Card>
              </motion.div>
            ))
          )}
        </div>

        {/* Gráficos */}
        {loadingStats ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <ChartSkeleton />
            <ChartSkeleton />
          </div>
        ) : dashboardStats && (
          <motion.div 
            className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            {/* Gráfico de Aderência por Aluno */}
            {dashboardStats.adherenceByStudent && dashboardStats.adherenceByStudent.length > 0 && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4, type: 'spring' }}
              >
                <Card className="hover:shadow-lg transition-shadow duration-300">
                  <CardHeader>
                    <CardTitle>Aderência por Aluno</CardTitle>
                    <CardDescription>Última semana - Taxa média de aderência nutricional</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={dashboardStats.adherenceByStudent.slice(0, 10)}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="studentName" 
                          angle={-45}
                          textAnchor="end"
                          height={100}
                          interval={0}
                        />
                        <YAxis domain={[0, 100]} />
                        <Tooltip 
                          contentStyle={{ 
                            borderRadius: '8px',
                            border: '1px solid #e5e7eb',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                          }}
                        />
                        <Legend />
                        <Bar 
                          dataKey="adherence" 
                          fill="#3b82f6"
                          name="Aderência (%)"
                          radius={[8, 8, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Gráfico de Evolução de Aderência */}
            {dashboardStats.adherenceChartData && dashboardStats.adherenceChartData.length > 0 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5, type: 'spring' }}
              >
                <Card className="hover:shadow-lg transition-shadow duration-300">
                  <CardHeader>
                    <CardTitle>Evolução de Aderência</CardTitle>
                    <CardDescription>Média de aderência nutricional - Últimos 30 dias</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={dashboardStats.adherenceChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis domain={[0, 100]} />
                        <Tooltip 
                          contentStyle={{ 
                            borderRadius: '8px',
                            border: '1px solid #e5e7eb',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                          }}
                        />
                        <Legend />
                        <Line 
                          type="monotone" 
                          dataKey="adherence" 
                          stroke="#10b981" 
                          strokeWidth={2}
                          name="Aderência (%)"
                          dot={{ r: 4 }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Quick Actions */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Ações Rápidas</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {quickActions.map((action, index) => (
              <motion.div
                key={action.title}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Card
                  className={`bg-white border-gray-200 cursor-pointer transition-all duration-200 hover:border-gray-300 hover:shadow-md group ${
                    action.href === '#' ? 'opacity-60 cursor-not-allowed' : ''
                  }`}
                  onClick={() => action.href !== '#' && router.push(action.href)}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="p-3 rounded-lg bg-gray-100 group-hover:bg-gray-200 transition-colors">
                        <action.icon className="w-6 h-6 text-gray-700" />
                      </div>
                      <Badge
                        variant={
                          action.badge === 'Novo'
                            ? 'default'
                            : 'secondary'
                        }
                        className="text-xs"
                      >
                        {action.badge}
                      </Badge>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {action.title}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {action.description}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
