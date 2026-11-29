export type CriarProdutoDto = {
  name: string;
  description?: string;
  price: number;
  stock: number;
  categoryId: number;
  storeId: number;
};
