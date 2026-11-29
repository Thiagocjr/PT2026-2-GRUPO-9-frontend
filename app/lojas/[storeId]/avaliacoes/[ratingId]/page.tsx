import { Suspense } from 'react';
import DetalheAvaliacaoLoja from '../../../../componentes/avaliacoes/DetalheAvaliacaoLoja';

async function PageContent({ params }: { params: Promise<{ storeId: string; ratingId: string }> }) {
  const { storeId, ratingId } = await params;
  const parsedStoreId = Number(storeId);
  const parsedRatingId = Number(ratingId);
  if (!Number.isInteger(parsedStoreId) || parsedStoreId < 1 || !Number.isInteger(parsedRatingId) || parsedRatingId < 1) {
    return <main className="grid min-h-screen place-items-center bg-black text-white">Avaliação não encontrada.</main>;
  }
  return <DetalheAvaliacaoLoja storeId={parsedStoreId} ratingId={parsedRatingId} />;
}

export default function Page({ params }: { params: Promise<{ storeId: string; ratingId: string }> }) {
  return <Suspense fallback={<main className="grid min-h-screen place-items-center bg-black text-white">Carregando avaliação...</main>}><PageContent params={params} /></Suspense>;
}
