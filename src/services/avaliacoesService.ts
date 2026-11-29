import { api } from './api';
import type { AvaliacaoDetalhada, ComentarioAvaliacao, RespostaAvaliacoesLoja } from '../types/avaliacoes';

export async function listarAvaliacoesLoja(storeId: number): Promise<RespostaAvaliacoesLoja> {
  const response = await api.get<RespostaAvaliacoesLoja>(`/stores/${storeId}/ratings`);
  return response.data;
}

export async function obterAvaliacaoLoja(storeId: number, ratingId: number): Promise<AvaliacaoDetalhada> {
  const response = await api.get<AvaliacaoDetalhada>(`/stores/${storeId}/ratings/${ratingId}`);
  return response.data;
}

export async function criarAvaliacaoLoja(storeId: number, data: { rating: number; comment: string }): Promise<AvaliacaoDetalhada> {
  const response = await api.post<AvaliacaoDetalhada>(`/stores/${storeId}/ratings`, data);
  return response.data;
}

export async function atualizarAvaliacaoLoja(storeId: number, ratingId: number, data: { rating?: number; comment?: string | null }): Promise<AvaliacaoDetalhada> {
  const response = await api.patch<AvaliacaoDetalhada>(`/stores/${storeId}/ratings/${ratingId}`, data);
  return response.data;
}

export async function excluirAvaliacaoLoja(storeId: number, ratingId: number): Promise<void> {
  await api.delete(`/stores/${storeId}/ratings/${ratingId}`);
}

export async function listarComentariosAvaliacao(storeId: number, ratingId: number): Promise<ComentarioAvaliacao[]> {
  const response = await api.get<ComentarioAvaliacao[]>(`/stores/${storeId}/ratings/${ratingId}/comments`);
  return response.data;
}

export async function criarComentarioAvaliacao(storeId: number, ratingId: number, content: string): Promise<ComentarioAvaliacao> {
  const response = await api.post<ComentarioAvaliacao>(`/stores/${storeId}/ratings/${ratingId}/comments`, { content });
  return response.data;
}

export async function atualizarComentarioAvaliacao(storeId: number, ratingId: number, commentId: number, content: string): Promise<ComentarioAvaliacao> {
  const response = await api.patch<ComentarioAvaliacao>(`/stores/${storeId}/ratings/${ratingId}/comments/${commentId}`, { content });
  return response.data;
}

export async function excluirComentarioAvaliacao(storeId: number, ratingId: number, commentId: number): Promise<void> {
  await api.delete(`/stores/${storeId}/ratings/${ratingId}/comments/${commentId}`);
}
