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
