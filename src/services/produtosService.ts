import { api } from './api';
import type { CriarProdutoDto } from '../types/produto';

export async function criarProduto(data: CriarProdutoDto): Promise<void> {
  await api.post('/products', data);
}
