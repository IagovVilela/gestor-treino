import { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/auth-store';

/**
 * Hook que aguarda o Zustand estar hidratado do localStorage
 * antes de retornar os dados de autenticação
 */
export function useAuth() {
  const store = useAuthStore();
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    // Verificar se o Zustand já carregou do localStorage
    const checkHydration = () => {
      // Se há token no localStorage, o Zustand deve ter carregado
      const token = localStorage.getItem('accessToken');
      const stored = localStorage.getItem('auth-storage');
      
      if (stored || token) {
        // Aguardar um pouco mais para garantir que o Zustand processou
        setTimeout(() => {
          setIsHydrated(true);
        }, 50);
      } else {
        // Se não há nada no localStorage, já está hidratado (vazio)
        setIsHydrated(true);
      }
    };

    checkHydration();
  }, []);

  return {
    ...store,
    isHydrated,
    // Helper para verificar se está autenticado considerando localStorage também
    isAuthenticated: isHydrated 
      ? store.isAuthenticated 
      : (typeof window !== 'undefined' ? !!localStorage.getItem('accessToken') : false),
  };
}








