'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Bell, Check, CheckCheck, Trash2, ArrowLeft } from 'lucide-react';
import { HomeButton } from '@/components/navigation/HomeButton';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion } from 'framer-motion';
import { connectSocket, disconnectSocket } from '@/lib/socket';

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  readAt?: string;
  createdAt: string;
}

export default function NotificationsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    fetchNotifications();
    fetchUnreadCount();

    // Conectar ao WebSocket
    const token = localStorage.getItem('token');
    if (token) {
      const socket = connectSocket(token);
      
      socket.on('newNotification', (notification: any) => {
        // Validar notificação antes de adicionar
        if (notification && typeof notification === 'object' && notification.id && notification.title && notification.message) {
          const validNotification: Notification = {
            id: String(notification.id),
            type: String(notification.type || 'SYSTEM'),
            title: String(notification.title || ''),
            message: String(notification.message || ''),
            readAt: notification.readAt ? String(notification.readAt) : undefined,
            createdAt: String(notification.createdAt || new Date().toISOString()),
          };
          setNotifications((prev) => [validNotification, ...prev]);
          setUnreadCount((prev) => prev + 1);
        }
      });

      socket.on('unreadCountUpdate', (data: any) => {
        const count = typeof data === 'object' && data?.count !== undefined
          ? Number(data.count)
          : typeof data === 'number'
          ? data
          : 0;
        if (!isNaN(count)) {
          setUnreadCount(count);
        }
      });

      return () => {
        socket.off('newNotification');
        socket.off('unreadCountUpdate');
      };
    }
  }, [isAuthenticated, user, isHydrated, router, filter]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const unreadOnly = filter === 'unread';
      const response = await api.get(`/notifications?unreadOnly=${unreadOnly}`);
      
      // O TransformInterceptor envolve a resposta em { statusCode, data, timestamp }
      let data = response.data?.data;
      
      // Se não houver data, tentar response.data diretamente
      if (!data && Array.isArray(response.data)) {
        data = response.data;
      }
      
      // Garantir que seja um array válido
      if (Array.isArray(data)) {
        // Validar e limpar cada notificação
        const validNotifications = data
          .filter((n) => n && typeof n === 'object' && n.id && n.title && n.message)
          .map((n) => ({
            id: String(n.id),
            type: String(n.type || 'SYSTEM'),
            title: String(n.title || ''),
            message: String(n.message || ''),
            readAt: n.readAt ? String(n.readAt) : undefined,
            createdAt: String(n.createdAt || new Date().toISOString()),
          }));
        setNotifications(validNotifications);
      } else {
        setNotifications([]);
      }
    } catch (error: any) {
      console.error('Erro ao buscar notificações:', error);
      // Em caso de erro, garantir que notifications seja um array vazio
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const response = await api.get('/notifications/unread/count');
      // O TransformInterceptor envolve a resposta em { statusCode, data, timestamp }
      const countData = response.data?.data || response.data;
      const count = typeof countData === 'object' && countData?.count !== undefined
        ? Number(countData.count)
        : typeof countData === 'number'
        ? countData
        : 0;
      setUnreadCount(isNaN(count) ? 0 : count);
    } catch (error) {
      console.error('Erro ao buscar contador:', error);
      setUnreadCount(0);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Erro ao marcar como lida:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() }))
      );
      setUnreadCount(0);
      fetchNotifications();
    } catch (error) {
      console.error('Erro ao marcar todas como lidas:', error);
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      // Se era não lida, atualizar contador
      const notification = notifications.find((n) => n.id === id);
      if (notification && !notification.readAt) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Erro ao deletar notificação:', error);
    }
  };

  const getNotificationIcon = (type: string) => {
    const iconMap: Record<string, string> = {
      WORKOUT: '💪',
      MEAL: '🍽️',
      FEEDBACK: '📝',
      MESSAGE: '💬',
      CHANGE: '🔄',
      SYSTEM: '⚙️',
      NUTRITION: '🥗',
      EVOLUTION: '📈',
    };
    return iconMap[type] || '🔔';
  };

  const getNotificationColor = (type: string) => {
    const colorMap: Record<string, string> = {
      WORKOUT: 'bg-blue-100 text-blue-800',
      MEAL: 'bg-green-100 text-green-800',
      FEEDBACK: 'bg-yellow-100 text-yellow-800',
      MESSAGE: 'bg-purple-100 text-purple-800',
      CHANGE: 'bg-gray-100 text-gray-800',
      SYSTEM: 'bg-red-100 text-red-800',
      NUTRITION: 'bg-orange-100 text-orange-800',
      EVOLUTION: 'bg-indigo-100 text-indigo-800',
    };
    return colorMap[type] || 'bg-gray-100 text-gray-800';
  };

  const formatTimeAgo = (dateString: string | undefined | null) => {
    if (!dateString || typeof dateString !== 'string') return '';
    try {
      const date = parseISO(dateString);
      if (isNaN(date.getTime())) return '';
      return formatDistanceToNow(date, { addSuffix: true, locale: ptBR });
    } catch (error) {
      console.error('Erro ao formatar data:', error);
      return '';
    }
  };

  const filteredNotifications = (filter === 'unread'
    ? notifications.filter((n) => !n.readAt)
    : notifications
  ).filter((n) => {
    // Garantir que a notificação seja válida antes de renderizar
    return (
      n &&
      typeof n === 'object' &&
      typeof n.id === 'string' &&
      typeof n.title === 'string' &&
      typeof n.message === 'string' &&
      typeof n.type === 'string' &&
      typeof n.createdAt === 'string'
    );
  });

  if (!isHydrated || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <HomeButton />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Notificações</h1>
                <p className="text-gray-600 mt-1">
                  {unreadCount > 0
                    ? `${unreadCount} não lida${unreadCount > 1 ? 's' : ''}`
                    : 'Todas as notificações foram lidas'}
                </p>
              </div>
            </div>
            {unreadCount > 0 && (
              <Button onClick={markAllAsRead} variant="outline">
                <CheckCheck className="w-4 h-4 mr-2" />
                Marcar todas como lidas
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filtros */}
        <div className="mb-6 flex gap-2">
          <Button
            variant={filter === 'all' ? 'default' : 'outline'}
            onClick={() => setFilter('all')}
          >
            Todas
          </Button>
          <Button
            variant={filter === 'unread' ? 'default' : 'outline'}
            onClick={() => setFilter('unread')}
          >
            Não lidas ({unreadCount})
          </Button>
        </div>

        {/* Lista de Notificações */}
        {filteredNotifications.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Bell className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">
                {filter === 'unread'
                  ? 'Nenhuma notificação não lida'
                  : 'Nenhuma notificação encontrada'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredNotifications.map((notification) => (
              <motion.div
                key={notification.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Card
                  className={`${
                    !notification.readAt
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200'
                  }`}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="text-3xl flex-shrink-0">
                        {getNotificationIcon(notification.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold text-gray-900">
                                {typeof notification.title === 'string' ? notification.title : 'Notificação'}
                              </h3>
                              <Badge
                                className={`text-xs ${getNotificationColor(notification.type)}`}
                              >
                                {typeof notification.type === 'string' ? notification.type : 'SYSTEM'}
                              </Badge>
                              {!notification.readAt && (
                                <Badge className="bg-blue-500 text-white text-xs">
                                  Nova
                                </Badge>
                              )}
                            </div>
                            <p className="text-gray-600">
                              {typeof notification.message === 'string' ? notification.message : ''}
                            </p>
                            <p className="text-xs text-gray-500 mt-2">
                              {formatTimeAgo(notification.createdAt)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-4">
                          {!notification.readAt && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => markAsRead(notification.id)}
                            >
                              <Check className="w-4 h-4 mr-2" />
                              Marcar como lida
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteNotification(notification.id)}
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Deletar
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


