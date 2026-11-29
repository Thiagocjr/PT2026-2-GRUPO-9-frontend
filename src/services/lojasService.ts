import { api } from './api';
import type { CriarLojaDto, LojaPerfil, LojaPublica, LojaResumo, ProdutoLoja } from '../types/loja';

export async function listarLojas(): Promise<LojaResumo[]> {
  const response = await api.get<LojaResumo[]>('/stores');
  return response.data;
}

export async function obterLoja(storeId: number): Promise<LojaPublica> {
  const response = await api.get<LojaPublica>(`/stores/${storeId}`);
  return response.data;
}

export async function listarProdutosDaLoja(storeId: number): Promise<ProdutoLoja[]> {
  const response = await api.get<ProdutoLoja[]>(`/stores/${storeId}/products`);
  return response.data;
}

export async function criarLoja(data: CriarLojaDto): Promise<LojaPerfil> {
  const response = await api.post<LojaPerfil>('/stores', data);
  return response.data;
}
