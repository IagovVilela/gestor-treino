export type Role = 'ADMIN' | 'PERSONAL' | 'ALUNO';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatar?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  role?: Role;
}

export interface LoginData {
  email: string;
  password: string;
}








