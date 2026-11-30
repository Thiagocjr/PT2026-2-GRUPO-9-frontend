import { api } from './api';
import type { CategoriaLojaOpcao } from '../types/categoria';

type CategoriaApi = {
  id: number;
  name: string;
  parentCategoryId: number | null;
};

const ordemDoFigma = ['Mercado', 'Farmácia', 'Beleza', 'Moda', 'Eletrônico', 'Jogos', 'Brinquedos', 'Casa'];

function chaveCategoria(nome: string) {
  return nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/s$/, '');
}

export async function listarCategoriasPrincipais(): Promise<CategoriaLojaOpcao[]> {
  const response = await api.get<CategoriaApi[]>('/categories');
  const ordemNormalizada = ordemDoFigma.map(chaveCategoria);

  return response.data
    .filter((categoria) => categoria.parentCategoryId === null)
    .sort((a, b) => {
      const ordemA = ordemNormalizada.indexOf(chaveCategoria(a.name));
      const ordemB = ordemNormalizada.indexOf(chaveCategoria(b.name));
      if (ordemA >= 0 && ordemB >= 0) return ordemA - ordemB;
      if (ordemA >= 0) return -1;
      if (ordemB >= 0) return 1;
      return a.name.localeCompare(b.name, 'pt-BR');
    })
    .map(({ id, name }) => ({
      id,
      name: ordemDoFigma.find((opcao) => chaveCategoria(opcao) === chaveCategoria(name)) ?? name,
    }));
}

export async function listarCategoriasDoProduto(storeCategoryId: number): Promise<CategoriaLojaOpcao[]> {
  const response = await api.get<CategoriaApi[]>('/categories');
  const categories = response.data;
  const subcategories = categories.filter((category) => category.parentCategoryId === storeCategoryId);

  if (subcategories.length > 0) {
    return subcategories
      // Ordem de cadastro = mesma ordem dos filtros das páginas de categoria.
      .sort((a, b) => a.id - b.id)
      .map(({ id, name }) => ({ id, name }));
  }

  const storeCategory = categories.find((category) => category.id === storeCategoryId);
  return storeCategory ? [{ id: storeCategory.id, name: storeCategory.name }] : [];
}
