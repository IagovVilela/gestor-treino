'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function RegisterPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirecionar para login após 3 segundos
    const timer = setTimeout(() => {
      router.push('/login');
    }, 3000);

    return () => clearTimeout(timer);
  }, [router]);
  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="w-full max-w-md p-8 bg-white border border-gray-200 rounded-lg text-center">
        <div className="mb-6">
          <svg
            className="mx-auto h-16 w-16 text-gray-700"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          Registro Desabilitado
        </h1>
        <p className="text-gray-600 mb-6">
          O registro público está desabilitado. Entre em contato com o administrador do sistema para criar uma conta.
        </p>
        <Button onClick={() => router.push('/login')} className="w-full">
          Voltar para Login
        </Button>
        <p className="mt-4 text-sm text-gray-500">
          Redirecionando automaticamente em alguns segundos...
        </p>
      </div>
    </div>
  );
}

