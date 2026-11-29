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
