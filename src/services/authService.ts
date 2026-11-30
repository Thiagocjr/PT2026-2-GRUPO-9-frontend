import axios from 'axios';
import { api } from './api';

export interface LoginDto {
    email: string;
    password: string;
}

export interface ForgotPasswordDto {
    email: string;
}

export type AuthenticatedUser = {
    id: number;
    username: string;
    name: string;
    email: string;
    profilePictureUrl: string | null;
    createdAt: string;
    updatedAt: string;
};

const AUTH_TOKEN_KEY = '@App:token';

export function logoutUser() {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(AUTH_TOKEN_KEY);
    window.dispatchEvent(new Event('stockio:auth-change'));
}

export async function loginUser(data: LoginDto) {
    try {
        const response = await api.post('/auth/login', data);
        
        if (typeof window !== 'undefined' && response.data.accessToken) {
            localStorage.setItem(AUTH_TOKEN_KEY, response.data.accessToken);
        }
        return response.data;
    
    }
    catch (error: unknown) {
        if (axios.isAxiosError(error)) throw error.response?.data || {message: 'Email ou senha incorretos'};
        throw {message: 'Email ou senha incorretos'};
    }
}

export async function getCurrentUser(): Promise<AuthenticatedUser> {
    const response = await api.get<AuthenticatedUser>('/users/me');
    return response.data;
}

export async function requestForgotPassword(data: ForgotPasswordDto) {
  try {
    const response = await api.post('/auth/forgot-password', data);
    return response.data;
  } 
    catch (error: unknown) {
    if (axios.isAxiosError(error)) throw error.response?.data || { message: 'Erro ao solicitar recuperação de senha' };
    throw { message: 'Erro ao solicitar recuperação de senha' };
  }
}

export interface ResetPasswordDto {
    token: string;
    newPassword: string;
}

export async function resetPassword(data: ResetPasswordDto) {
  try {
    const response = await api.post('/auth/reset-password', data);
    return response.data;
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) throw error.response?.data || { message: 'Erro ao redefinir a senha' };
    throw { message: 'Erro ao redefinir a senha' };
  }
}

export interface RegisterDto {
    name: string;
    username: string;
    email: string;
    password: string;
    passwordConfirmation: string;
}

export async function registerUser(data: RegisterDto) {
    try {
        const response = await api.post('/auth/register', data);
        return response.data;
    } catch (error: unknown) {
        if (axios.isAxiosError(error)) throw error.response?.data || { message: 'Erro ao registrar usuário' };
        throw { message: 'Erro ao registrar usuário' };
    }
}
