import { Suspense } from 'react';
import PaginaVerMais from '../componentes/PaginaVerMais';

type SearchParams = Promise<{ categoria?: string }>;

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center bg-[#F6F3E4] text-black/60">Carregando produtos...</main>}>
      <VerMais searchParams={searchParams} />
    </Suspense>
  );
}

async function VerMais({ searchParams }: { searchParams: SearchParams }) {
  const { categoria } = await searchParams;
  return <PaginaVerMais categoria={categoria} logado={false} />;
}
