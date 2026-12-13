import type { LoginResponse, User } from '../types/api'
import { apiRequest } from './client'

export type RegisterInput = {
  name: string
  email: string
  password: string
}

export type LoginInput = {
  email: string
  password: string
}

export async function register(input: RegisterInput): Promise<User> {
  const response = await apiRequest<{ user: User }>('/api/auth/register', {
    method: 'POST',
    body: input,
  })
  return response.user
}

export function login(input: LoginInput): Promise<LoginResponse> {
  return apiRequest<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: input,
  })
}
