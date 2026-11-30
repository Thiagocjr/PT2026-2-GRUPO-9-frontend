import { api } from './api';
import type { CriarLojaDto, LojaPerfil, LojaPublica, LojaResumo, ProdutoLoja } from '../types/loja';

export type ImagensLojaUpload = {
  profileImage?: File | null;
  logoImage?: File | null;
  bannerImage?: File | null;
};

function montarDadosLoja(data: Partial<CriarLojaDto>, images: ImagensLojaUpload) {
  const formData = new FormData();
  if (data.name !== undefined) formData.append('name', data.name);
  if (data.categoryId !== undefined) formData.append('categoryId', String(data.categoryId));
  if (images.profileImage) formData.append('profileImage', images.profileImage, images.profileImage.name);
  if (images.logoImage) formData.append('logoImage', images.logoImage, images.logoImage.name);
  if (images.bannerImage) formData.append('bannerImage', images.bannerImage, images.bannerImage.name);
  return formData;
}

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

export async function criarLoja(data: CriarLojaDto, images: ImagensLojaUpload = {}): Promise<LojaPerfil> {
  const response = await api.post<LojaPerfil>('/stores', montarDadosLoja(data, images));
  return response.data;
}

export async function editarLoja(storeId: number, data: Partial<CriarLojaDto>, images: ImagensLojaUpload = {}): Promise<LojaPerfil> {
  const response = await api.patch<LojaPerfil>(`/stores/${storeId}`, montarDadosLoja(data, images));
  return response.data;
}

export async function deletarLoja(storeId: number): Promise<void> {
  await api.delete(`/stores/${storeId}`);
}
