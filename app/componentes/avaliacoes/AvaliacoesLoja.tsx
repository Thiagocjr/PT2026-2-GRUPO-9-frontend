'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '../Header';
import { listarAvaliacoesLoja } from '@/src/services/avaliacoesService';
import type { RespostaAvaliacoesLoja } from '@/src/types/avaliacoes';
import { League_Spartan } from 'next/font/google';
import BotaoAdicionarReview from './BotaoAdicionarReview';
import BannerLoja from '../lojas/BannerLoja';
import CardAvaliacao from './CardAvaliacao';
import ResumoAvaliacoes from './ResumoAvaliacoes';
import { useSessaoLoja } from '@/src/hooks/useSessaoLoja';
import ModalAdicionarProduto from '../produtos/ModalAdicionarProduto';
import ModalEditarLoja from '../lojas/ModalEditarLoja';
import { obterLoja } from '@/src/services/lojasService';
import type { LojaPerfil, LojaPublica } from '@/src/types/loja';
import ModalAvaliacaoLoja from './ModalAvaliacaoLoja';

const leagueSpartan = League_Spartan({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'] });

export default function AvaliacoesLoja({ storeId }: { storeId: number }) {
  const [result, setResult] = useState<{ storeId: number; data: RespostaAvaliacoesLoja } | null>(null);
  const [failedStoreId, setFailedStoreId] = useState<number | null>(null);
  const [modalAdicionarAberto, setModalAdicionarAberto] = useState(false);
  const [modalReviewOpen, setModalReviewOpen] = useState(false);
  const [storeResult, setStoreResult] = useState<{ storeId: number; data: LojaPublica } | null>(null);
  const [modalEditarAberto, setModalEditarAberto] = useState(false);
  useEffect(() => {
    let active = true;
    listarAvaliacoesLoja(storeId).then((data) => { if (active) setResult({ storeId, data }); }).catch(() => { if (active) setFailedStoreId(storeId); });
    return () => { active = false; };
  }, [storeId]);
  useEffect(() => {
    let active = true;
    obterLoja(storeId).then((storeData) => { if (active) setStoreResult({ storeId, data: storeData }); }).catch(() => undefined);
    return () => { active = false; };
  }, [storeId]);
  const data = result?.storeId === storeId ? result.data : null;
  const error = failedStoreId === storeId;
  const store = data?.store;
  const editStore = storeResult?.storeId === storeId ? storeResult.data : null;
  const reviewStore = store ?? (editStore ? { id: editStore.id, name: editStore.name, bannerUrl: editStore.bannerUrl, ownerId: editStore.ownerId } : null);
  const reviews = data?.ratings;
  const { authenticated, userId, isOwner } = useSessaoLoja(editStore?.ownerId ?? store?.ownerId);
  const router = useRouter();
  const average = reviews?.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;

  function handleStoreUpdated(updated: LojaPerfil) {
    setStoreResult((current) => current?.storeId === storeId
      ? { storeId, data: { ...current.data, ...updated } }
      : current);
    setResult((current) => current?.storeId === storeId
      ? { storeId, data: { ...current.data, store: { ...current.data.store, name: updated.name, bannerUrl: updated.bannerUrl } } }
      : current);
  }

  return <main className={`${leagueSpartan.className} min-h-screen bg-black text-white`}>
    <Header variant={authenticated ? 'authenticated' : 'guest'} profileHref={userId ? `/perfil/${userId}` : '/login'} />
    {store ? <BannerLoja store={store} isOwner={isOwner} onEditStore={editStore ? () => setModalEditarAberto(true) : undefined} onAddProduct={() => setModalAdicionarAberto(true)} /> : <section className="h-[539px] bg-[#171717]" />}
    <section className="mx-auto min-h-[1845px] max-w-[1440px] px-5 pb-20 pt-12 sm:px-8 lg:px-0">
      <h2 className="text-center text-4xl sm:text-[54px]">Reviews e Comentários</h2>
      {reviews && reviews.length > 0 && <ResumoAvaliacoes average={average} count={reviews.length} />}
      {authenticated && reviewStore && <BotaoAdicionarReview onAddReview={() => setModalReviewOpen(true)} />}
      <div className="mx-auto mt-12 flex w-full max-w-[930px] flex-col gap-[45px]">
        {data === null && !error && <p className="py-12 text-center">Carregando avaliações...</p>}
        {error && <p role="alert" className="py-12 text-center">Não foi possível carregar as avaliações desta loja.</p>}
        {reviews?.length === 0 && <p className="py-12 text-center">Esta loja ainda não possui avaliações.</p>}
        {reviews?.map((review) => <CardAvaliacao key={review.id} review={review} storeId={storeId} />)}
      </div>
    </section>
    <ModalAdicionarProduto open={modalAdicionarAberto} storeId={storeId} storeCategoryId={editStore?.categoryId ?? null} onClose={() => setModalAdicionarAberto(false)} />
    {editStore && <ModalEditarLoja open={modalEditarAberto} onClose={() => setModalEditarAberto(false)} store={editStore} onUpdated={handleStoreUpdated} onDeleted={() => router.push(userId ? `/perfil/${userId}` : '/lojas')} />}
    {reviewStore && <ModalAvaliacaoLoja
      open={modalReviewOpen}
      storeId={storeId}
      storeName={reviewStore.name}
      onClose={() => setModalReviewOpen(false)}
      onSaved={(saved) => {
        setFailedStoreId(null);
        setResult((current) => current?.storeId === storeId && current.data
          ? { storeId, data: { ...current.data, ratings: [saved, ...current.data.ratings.filter((item) => item.id !== saved.id)] } }
          : { storeId, data: { store: reviewStore, ratings: [saved] } });
      }}
    />}
  </main>;
}
