import { api } from './api';
import type { CriarProdutoDto } from '../types/produto';

export const CAMPO_IMAGENS_PRODUTO = 'images';

// Envia multipart/form-data. O Content-Type (com boundary) é definido pelo
// Axios/navegador a partir do FormData — não deve ser fixado manualmente.
export async function criarProduto(data: CriarProdutoDto, imagens: File[] = []): Promise<void> {
  const formData = new FormData();
  formData.append('name', data.name);
  if (data.description !== undefined) formData.append('description', data.description);
  formData.append('price', String(data.price));
  formData.append('stock', String(data.stock));
  formData.append('categoryId', String(data.categoryId));
  formData.append('storeId', String(data.storeId));
  imagens.forEach((imagem) => formData.append(CAMPO_IMAGENS_PRODUTO, imagem, imagem.name));

  await api.post('/products', formData);
}

export type EditarProdutoDto = Partial<Pick<CriarProdutoDto, 'name' | 'description' | 'price' | 'stock' | 'categoryId'>>;

/** Uma posição de imagem na ordem final: imagem já salva (id) ou arquivo novo. */
export type SlotImagemProduto = { tipo: 'existente'; id: number } | { tipo: 'nova'; arquivo: File };

// PATCH /products/:id em multipart. "imageLayout" descreve a ordem final das
// imagens ("12,new,15"); cada "new" corresponde ao próximo arquivo em "images".
export async function editarProduto(productId: number, data: EditarProdutoDto, imagens?: SlotImagemProduto[]): Promise<void> {
  const formData = new FormData();
  if (data.name !== undefined) formData.append('name', data.name);
  if (data.description !== undefined) formData.append('description', data.description);
  if (data.price !== undefined) formData.append('price', String(data.price));
  if (data.stock !== undefined) formData.append('stock', String(data.stock));
  if (data.categoryId !== undefined) formData.append('categoryId', String(data.categoryId));

  if (imagens) {
    formData.append('imageLayout', imagens.map((slot) => slot.tipo === 'existente' ? String(slot.id) : 'new').join(','));
    imagens.forEach((slot) => {
      if (slot.tipo === 'nova') formData.append(CAMPO_IMAGENS_PRODUTO, slot.arquivo, slot.arquivo.name);
    });
  }

  await api.patch(`/products/${productId}`, formData);
}

export async function deletarProduto(productId: number): Promise<void> {
  await api.delete(`/products/${productId}`);
}
