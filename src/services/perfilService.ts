import { api } from './api';
import type { AvaliacaoPerfil, ComentarioPerfil, PerfilPublico } from '../types/perfil';

export async function obterPerfilPublico(userId: number): Promise<PerfilPublico> {
  const response = await api.get<PerfilPublico>(`/users/${userId}`);
  return response.data;
}

export async function listarAvaliacoesDoUsuario(userId: number): Promise<AvaliacaoPerfil[]> {
  const response = await api.get<AvaliacaoPerfil[]>(`/users/${userId}/ratings`);
  return response.data;
}

export async function listarComentariosDoUsuario(userId: number): Promise<ComentarioPerfil[]> {
  const response = await api.get<ComentarioPerfil[]>(`/users/${userId}/comments`);
  return response.data;
}

export type AtualizarPerfilDto = {
  name: string;
  username: string;
  email?: string;
};

export type AlterarSenhaDto = {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
};

export type PerfilAtualizado = {
  id: number;
  name: string;
  username: string;
  email: string;
  profilePictureUrl: string | null;
};

export async function atualizarPerfil(dados: AtualizarPerfilDto, profileImage?: File | null) {
  let payload: AtualizarPerfilDto | FormData = dados;
  if (profileImage) {
    const formData = new FormData();
    formData.append('name', dados.name);
    formData.append('username', dados.username);
    if (dados.email !== undefined) formData.append('email', dados.email);
    formData.append('profileImage', profileImage, profileImage.name);
    payload = formData;
  }
  const response = await api.patch('/users/me', payload);
  return response.data as PerfilAtualizado;
}

export async function alterarSenha(dados: AlterarSenhaDto): Promise<void> {
  await api.patch('/users/me/password', dados);
}
