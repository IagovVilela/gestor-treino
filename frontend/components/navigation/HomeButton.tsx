'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Home } from 'lucide-react';

export function HomeButton() {
  const router = useRouter();
  const { user } = useAuth();

  const getHomePath = () => {
    if (!user) return '/dashboard';
    
    switch (user.role) {
      case 'ADMIN':
        return '/dashboard/admin';
      case 'PERSONAL':
        return '/dashboard/personal';
      case 'ALUNO':
      default:
        return '/dashboard';
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => router.push(getHomePath())}
      className="flex items-center gap-2"
    >
      <Home className="w-4 h-4" />
      Voltar para Home
    </Button>
  );
}


