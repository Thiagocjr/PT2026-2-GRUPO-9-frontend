export const CATEGORIAS_DO_DESIGN = [
  'Mercado',
  'Farmácia',
  'Beleza',
  'Moda',
  'Eletrônicos',
  'Jogos',
  'Brinquedos',
  'Casa',
];

export function normalizarTextoLoja(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
}

export function normalizarCategoriaLoja(value: string) {
  return normalizarTextoLoja(value).replace(/s$/, '');
}

export function categoriasFiltroLojas(fromStores: string[]) {
  const categories = [...CATEGORIAS_DO_DESIGN];
  const known = new Set(categories.map(normalizarCategoriaLoja));

  for (const category of fromStores.filter(Boolean)) {
    const normalized = normalizarCategoriaLoja(category);
    if (known.has(normalized)) continue;
    known.add(normalized);
    categories.push(category);
  }

  return categories;
}
