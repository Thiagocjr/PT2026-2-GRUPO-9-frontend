import type { Metadata } from 'next';
import { Suspense } from 'react';
import FormRedefinirSenha from '../componentes/auth/FormRedefinirSenha';

// O token viaja na URL: não enviar no cabeçalho Referer nem indexar a página.
export const metadata: Metadata = {
  title: 'Redefinir senha | Stock.io',
  referrer: 'no-referrer',
  robots: { index: false, follow: false },
};

type SearchParams = Promise<{ token?: string | string[] }>;

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center bg-[#F6F3E4] text-black/60">Carregando...</main>}>
      <RedefinirSenha searchParams={searchParams} />
    </Suspense>
  );
}

async function RedefinirSenha({ searchParams }: { searchParams: SearchParams }) {
  const { token } = await searchParams;
  return <FormRedefinirSenha token={typeof token === 'string' ? token : ''} />;
}
