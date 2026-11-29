import PaginaCategoria from '../../../componentes/Paginacategoria';
import { categorias } from '../../../dados/categorias';
import { Suspense } from 'react';

export function generateStaticParams() {
  return categorias.map((categoria) => ({ slug: categoria.slug }));
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center bg-black text-[#f6f3e4]">Carregando categoria...</main>}>
      <CategoriaRoute params={params} />
    </Suspense>
  );
}

async function CategoriaRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PaginaCategoria slug={slug} />;
}
