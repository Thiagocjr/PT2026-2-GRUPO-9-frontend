import { Suspense } from 'react';
import PaginaCategoria from '../../componentes/Paginacategoria';
import { categorias } from '../../dados/categorias';

export function generateStaticParams() {
  return categorias.map((categoria) => ({ slug: categoria.slug }));
}

async function PageContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PaginaCategoria slug={slug} />;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center bg-black text-[#f6f3e4]">Carregando categoria...</main>}>
      <PageContent params={params} />
    </Suspense>
  );
}