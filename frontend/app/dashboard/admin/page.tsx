'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatCardSkeleton } from '@/components/loaders/StatCardSkeleton';
import { ChartSkeleton } from '@/components/loaders/ChartSkeleton';
import { PageLoader } from '@/components/loaders/PageLoader';
import {
  Users,
  Dumbbell,
  BarChart3,
  Settings,
  Shield,
  Activity,
  FileText,
  TrendingUp,
  TrendingDown,
  UtensilsCrossed,
  MessageSquare,
  Calendar,
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';

interface DashboardStats {
  totalUsers: number;
  totalPersonalTrainers: number;
  totalStudents: number;
  totalExercises: number;
  totalWorkouts: number;
  totalNutritionPlans: number;
  totalMessages: number;
  usersThisMonth: number;
  usersLastMonth: number;
  workoutsThisMonth: number;
  workoutsLastMonth: number;
  userGrowth: number;
  workoutGrowth: number;
  roleDistribution: Record<string, number>;
  userGrowthChart: Array<{ month: string; users: number }>;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalPersonalTrainers: 0,
    totalStudents: 0,
    totalExercises: 0,
    totalWorkouts: 0,
    totalNutritionPlans: 0,
    totalMessages: 0,
    usersThisMonth: 0,
    usersLastMonth: 0,
    workoutsThisMonth: 0,
    workoutsLastMonth: 0,
    userGrowth: 0,
    workoutGrowth: 0,
    roleDistribution: {},
    userGrowthChart: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    if (user.role !== 'ADMIN') {
      router.push('/dashboard');
      return;
    }

    // Só buscar stats se for ADMIN
    if (user.role === 'ADMIN') {
      fetchStats();
    }
  }, [isAuthenticated, user, isHydrated, router]);

  const fetchStats = async () => {
    // Só buscar stats se for ADMIN
    if (user?.role !== 'ADMIN') {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await api.get('/users/stats');
      const data = response.data?.data || response.data;
      setStats({
        totalUsers: data.totalUsers || 0,
        totalPersonalTrainers: data.totalPersonalTrainers || 0,
        totalStudents: data.totalStudents || 0,
        totalExercises: data.totalExercises || 0,
        totalWorkouts: data.totalWorkouts || 0,
        totalNutritionPlans: data.totalNutritionPlans || 0,
        totalMessages: data.totalMessages || 0,
        usersThisMonth: data.usersThisMonth || 0,
        usersLastMonth: data.usersLastMonth || 0,
        workoutsThisMonth: data.workoutsThisMonth || 0,
        workoutsLastMonth: data.workoutsLastMonth || 0,
        userGrowth: data.userGrowth || 0,
        workoutGrowth: data.workoutGrowth || 0,
        roleDistribution: data.roleDistribution || {},
        userGrowthChart: data.userGrowthChart || [],
      });
    } catch (error: any) {
      console.error('Erro ao buscar estatísticas:', error);
      // Se for 403, o usuário não tem permissão (não é ADMIN ou token inválido)
      // Não mostrar erro, apenas deixar os valores como 0
      if (error.response?.status === 403) {
        console.warn('Usuário não tem permissão para ver estatísticas. Verifique se está logado como ADMIN.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user || user.role !== 'ADMIN') {
    return null;
  }

  const formatGrowth = (growth: number) => {
    const sign = growth >= 0 ? '+' : '';
    return `${sign}${growth.toFixed(1)}%`;
  };

  const statsCards = [
    {
      title: 'Total de Usuários',
      value: stats.totalUsers.toString(),
      change: formatGrowth(stats.userGrowth),
      changePositive: stats.userGrowth >= 0,
      icon: Users,
      subtitle: `${stats.usersThisMonth} este mês`,
    },
    {
      title: 'Personal Trainers',
      value: stats.totalPersonalTrainers.toString(),
      change: '',
      changePositive: true,
      icon: Shield,
      subtitle: 'Ativos no sistema',
    },
    {
      title: 'Alunos Ativos',
      value: stats.totalStudents.toString(),
      change: '',
      changePositive: true,
      icon: Activity,
      subtitle: 'Vinculados a personais',
    },
    {
      title: 'Exercícios',
      value: stats.totalExercises.toString(),
      change: '',
      changePositive: true,
      icon: Dumbbell,
      subtitle: 'Na biblioteca',
    },
    {
      title: 'Treinos',
      value: stats.totalWorkouts.toString(),
      change: formatGrowth(stats.workoutGrowth),
      changePositive: stats.workoutGrowth >= 0,
      icon: Calendar,
      subtitle: `${stats.workoutsThisMonth} este mês`,
    },
    {
      title: 'Planos Nutricionais',
      value: stats.totalNutritionPlans.toString(),
      change: '',
      changePositive: true,
      icon: UtensilsCrossed,
      subtitle: 'Ativos',
    },
    {
      title: 'Mensagens',
      value: stats.totalMessages.toString(),
      change: '',
      changePositive: true,
      icon: MessageSquare,
      subtitle: 'Total enviadas',
    },
  ];

  // Preparar dados para gráfico de distribuição de roles
  const roleChartData = Object.entries(stats.roleDistribution).map(([role, count]) => ({
    name: role === 'ADMIN' ? 'Admin' : role === 'PERSONAL' ? 'Personal' : 'Aluno',
    value: count,
  }));

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  const modules = [
    {
      title: 'Usuários',
      description: 'Gerenciar todos os usuários do sistema',
      icon: Users,
      href: '/dashboard/admin/users',
      badge: 'Gerenciar',
    },
    {
      title: 'Exercícios',
      description: 'Biblioteca completa de exercícios',
      icon: Dumbbell,
      href: '/exercises',
      badge: 'Acessar',
    },
    {
      title: 'Alimentos',
      description: 'Biblioteca de alimentos',
      icon: UtensilsCrossed,
      href: '/nutrition/foods',
      badge: 'Acessar',
    },
    {
      title: 'Configurações',
      description: 'Configurações gerais do sistema',
      icon: Settings,
      href: '/profile',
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
                  Painel Administrativo
                </h1>
                <Badge className="bg-gray-900 text-white border-gray-900">
                  ADMIN
                </Badge>
              </div>
              <p className="text-gray-600">
                Bem-vindo, {user.name} • Controle total do sistema
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => router.push('/profile')}
            >
              <Settings className="w-4 h-4 mr-2" />
              Configurações
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {loading ? (
            Array.from({ length: 7 }).map((_, index) => (
              <StatCardSkeleton key={index} />
            ))
          ) : (
            statsCards.map((stat, index) => (
              <motion.div
                key={stat.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05, type: 'spring', stiffness: 100 }}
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
                      {stat.change && (
                        <motion.div 
                          className={`flex items-center gap-1 text-sm ${
                            stat.changePositive ? 'text-green-600' : 'text-red-600'
                          }`}
                          initial={{ scale: 0.8 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: index * 0.05 + 0.2 }}
                        >
                          {stat.changePositive ? (
                            <TrendingUp className="w-4 h-4" />
                          ) : (
                            <TrendingDown className="w-4 h-4" />
                          )}
                          <span>{stat.change}</span>
                        </motion.div>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mb-1">{stat.title}</p>
                    <motion.p 
                      className="text-3xl font-bold text-gray-900 mb-1"
                      initial={{ scale: 0.8 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: index * 0.05 + 0.2, type: 'spring' }}
                    >
                      {stat.value}
                    </motion.p>
                    {stat.subtitle && (
                      <p className="text-xs text-gray-500">{stat.subtitle}</p>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))
          )}
        </div>

        {/* Gráficos */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <ChartSkeleton />
            <ChartSkeleton />
          </div>
        ) : (
          <motion.div 
            className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            {/* Gráfico de crescimento de usuários */}
            {stats.userGrowthChart.length > 0 && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4, type: 'spring' }}
              >
                <Card className="hover:shadow-lg transition-shadow duration-300">
                  <CardHeader>
                    <CardTitle>Crescimento de Usuários</CardTitle>
                    <CardDescription>Novos usuários nos últimos 6 meses</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={stats.userGrowthChart}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis />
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
                          dataKey="users" 
                          stroke="#3b82f6" 
                          strokeWidth={2}
                          name="Usuários"
                          dot={{ r: 4 }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Gráfico de distribuição de roles */}
            {roleChartData.length > 0 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5, type: 'spring' }}
              >
                <Card className="hover:shadow-lg transition-shadow duration-300">
                  <CardHeader>
                    <CardTitle>Distribuição de Usuários</CardTitle>
                    <CardDescription>Por tipo de perfil</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={roleChartData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {roleChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ 
                            borderRadius: '8px',
                            border: '1px solid #e5e7eb',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Modules Grid */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Módulos do Sistema</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {modules.map((module, index) => (
              <motion.div
                key={module.title}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Card
                  className={`bg-white border-gray-200 cursor-pointer transition-all duration-200 hover:border-gray-300 hover:shadow-md group ${
                    module.href === '#' ? 'opacity-60 cursor-not-allowed' : ''
                  }`}
                  onClick={() => module.href !== '#' && router.push(module.href)}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="p-3 rounded-lg bg-gray-100 group-hover:bg-gray-200 transition-colors">
                        <module.icon className="w-6 h-6 text-gray-700" />
                      </div>
                      <Badge
                        variant={
                          module.badge === 'Gerenciar'
                            ? 'default'
                            : 'secondary'
                        }
                        className="text-xs"
                      >
                        {module.badge}
                      </Badge>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {module.title}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {module.description}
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
