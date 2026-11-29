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

export async function atualizarPerfil(dados: AtualizarPerfilDto) {
  const response = await api.patch('/users/me', dados);
  return response.data as PerfilAtualizado;
}

export async function alterarSenha(dados: AlterarSenhaDto): Promise<void> {
  await api.patch('/users/me/password', dados);
}
