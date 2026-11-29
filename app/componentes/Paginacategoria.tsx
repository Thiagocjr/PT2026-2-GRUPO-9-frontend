import { notFound } from 'next/navigation';
import CategoriaStock from './CategoriaStock';
import { getCategoria } from '../dados/categorias';

export default function PaginaCategoria({
  slug,
}: {
  slug: string;
}) {
  const categoria = getCategoria(slug);

  if (!categoria) notFound();

  return (
    <CategoriaStock
      key={categoria.slug}
      categoria={categoria.nome}
      titulo={categoria.titulo}
      mascote={categoria.mascote}
      filtros={categoria.filtros}
    />
  );
}
