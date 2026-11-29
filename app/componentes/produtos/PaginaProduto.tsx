'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Package, Pencil } from 'lucide-react';
import Header from '../Header';
import ModalEditarProduto from '../ModalEditarProduto';
import CardProdutoLoja, { formatPrice } from '../lojas/CardProdutoLoja';
import { useSessaoLoja } from '@/src/hooks/useSessaoLoja';
import { listarAvaliacoesLoja } from '@/src/services/avaliacoesService';
import { listarProdutosDaLoja, obterLoja } from '@/src/services/lojasService';
import type { RespostaAvaliacoesLoja } from '@/src/types/avaliacoes';
import type { LojaPublica, ProdutoLoja } from '@/src/types/loja';

type Carregamento<T> = { storeId: number; data: T };

export default function PaginaProduto({ storeId, productId }: { storeId: number; productId: number }) {
  const [storeResult, setStoreResult] = useState<Carregamento<LojaPublica> | null>(null);
  const [productsResult, setProductsResult] = useState<Carregamento<ProdutoLoja[]> | null>(null);
  const [ratingsResult, setRatingsResult] = useState<Carregamento<RespostaAvaliacoesLoja> | null>(null);
  const [storeErrorId, setStoreErrorId] = useState<number | null>(null);
  const [productsErrorId, setProductsErrorId] = useState<number | null>(null);
  const [ratingsErrorId, setRatingsErrorId] = useState<number | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [editando, setEditando] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let active = true;
    setSelectedImage(0);
    obterLoja(storeId)
      .then((data) => { if (active) setStoreResult({ storeId, data }); })
      .catch(() => { if (active) setStoreErrorId(storeId); });
    listarProdutosDaLoja(storeId)
      .then((data) => { if (active) setProductsResult({ storeId, data }); })
      .catch(() => { if (active) setProductsErrorId(storeId); });
    listarAvaliacoesLoja(storeId)
      .then((data) => { if (active) setRatingsResult({ storeId, data }); })
      .catch(() => { if (active) setRatingsErrorId(storeId); });
    return () => { active = false; };
  }, [storeId]);

  const store = storeResult?.storeId === storeId ? storeResult.data : null;
  const products = productsResult?.storeId === storeId ? productsResult.data : null;
  const product = products?.find((item) => item.id === productId) ?? null;
  const ratings = ratingsResult?.storeId === storeId ? ratingsResult.data.ratings : null;
  const reviewAverage = ratings?.length ? ratings.reduce((sum, rating) => sum + rating.rating, 0) / ratings.length : null;
  const sameStoreProducts = useMemo(
    () => (products ?? []).filter((item) => item.id !== productId).sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id - b.id),
    [products, productId],
  );
  const session = useSessaoLoja(store?.ownerId);

  const fecharEdicao = useCallback(() => setEditando(false), []);
  const recarregarProdutos = useCallback(() => {
    listarProdutosDaLoja(storeId)
      .then((data) => setProductsResult({ storeId, data }))
      .catch(() => setProductsErrorId(storeId));
  }, [storeId]);

  const badge = store ? { name: store.name, imageUrl: store.stickerUrl || store.logoUrl } : undefined;
  const productImages = useMemo(() => [...(product?.images ?? [])].sort((a, b) => a.order - b.order || a.id - b.id), [product]);
  const mainImage = productImages[selectedImage]?.imageUrl;

  return (
    <main className="min-h-screen bg-[#f6f3e4] text-black">
      <Header variant={session.authenticated ? 'authenticated' : 'guest'} profileHref={session.userId ? `/perfil/${session.userId}` : '/login'} />

      <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 lg:px-[5%] lg:py-[60px]">
        {storeErrorId === storeId ? (
          <p role="alert" className="py-20 text-center">Não foi possível carregar esta loja.</p>
        ) : !store ? (
          <p className="py-20 text-center">Carregando loja...</p>
        ) : productsErrorId === storeId ? (
          <p role="alert" className="py-20 text-center">Não foi possível carregar os produtos desta loja.</p>
        ) : products === null ? (
          <p className="py-20 text-center">Carregando produto...</p>
        ) : !product ? (
          <p className="py-20 text-center">Produto não encontrado nesta loja.</p>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(360px,0.9fr)] lg:gap-10">
            <div className="grid min-w-0 gap-4 sm:grid-cols-[110px_minmax(0,1fr)] lg:grid-cols-[132px_minmax(0,1fr)]">
              <Link href={`/lojas/${storeId}`} aria-label={`Voltar para ${store.name}`} className="hidden h-12 w-12 place-items-center text-5xl leading-none sm:grid">
                <ArrowLeft aria-hidden="true" className="h-9 w-9" strokeWidth={1.5} />
              </Link>
              <div className="order-2 flex gap-3 overflow-x-auto sm:order-none sm:col-start-1 sm:row-start-2 sm:flex-col sm:overflow-y-auto">
                {productImages.map((image, index) => (
                  <button key={image.id} type="button" onClick={() => setSelectedImage(index)} aria-label={`Ver imagem ${index + 1} do produto`} aria-pressed={selectedImage === index} className={`relative h-[86px] w-[86px] shrink-0 overflow-hidden rounded-[22px] bg-white p-2 sm:h-[110px] sm:w-[110px] lg:h-[132px] lg:w-[132px] ${selectedImage === index ? 'ring-2 ring-[#6a38f3]' : ''}`}>
                    <Image src={image.imageUrl} alt={`${product.name}, imagem ${index + 1}`} fill unoptimized sizes="132px" className="object-contain p-2" />
                  </button>
                ))}
                {!productImages.length && <div className="grid h-[86px] w-[86px] shrink-0 place-items-center rounded-[22px] bg-white text-purple-500/60 sm:h-[110px] sm:w-[110px] lg:h-[132px] lg:w-[132px]"><Package aria-hidden="true" /></div>}
              </div>
              <div className="relative order-1 min-h-[300px] overflow-hidden rounded-[28px] bg-white sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:min-h-[560px] lg:min-h-[690px]">
                <Link href={`/lojas/${storeId}`} aria-label={`Voltar para ${store.name}`} className="absolute left-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-[#f6f3e4] sm:hidden"><ArrowLeft aria-hidden="true" /></Link>
                {mainImage ? (
                  <Image key={mainImage} src={mainImage} alt={product.name} fill priority unoptimized sizes="(max-width: 640px) 100vw, 60vw" className="object-contain p-6 sm:p-10" />
                ) : (
                  <div className="grid h-full min-h-[300px] place-items-center text-purple-500/50"><Package className="h-16 w-16" strokeWidth={1.2} /></div>
                )}
                {badge && <div className="absolute right-4 top-4 grid h-[68px] w-[68px] place-items-center overflow-hidden rounded-full bg-[#fff5ef] p-2 text-center text-[9px] text-[#823049] sm:h-[88px] sm:w-[88px]">
                  {badge.imageUrl ? <Image src={badge.imageUrl} alt={badge.name} fill unoptimized sizes="88px" className="object-contain p-2" /> : <span>{badge.name}</span>}
                </div>}
              </div>
            </div>

            <article className="min-w-0 lg:pt-0">
              <div className="flex items-start gap-3">
                <h1 className="text-3xl font-medium leading-tight sm:text-4xl lg:text-[48px]">{product.name}</h1>
                {session.isOwner && (
                  <button
                    type="button"
                    onClick={() => setEditando(true)}
                    aria-label={`Editar produto ${product.name}`}
                    className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#8a38f5] text-white transition hover:bg-[#6a38f3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6a38f3] sm:mt-2 lg:mt-3"
                  >
                    <Pencil aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
                  </button>
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-base sm:text-lg">
                <Link href={`/lojas/${storeId}/avaliacoes`} className="inline-flex items-center gap-1 hover:underline" aria-label={ratings ? `${(reviewAverage ?? 0).toFixed(1)} estrelas, ${ratings.length} avaliações da loja` : 'Consultar avaliações da loja'}>
                  {ratingsErrorId === storeId ? 'Avaliações indisponíveis' : ratings === null ? 'Carregando avaliações...' : <><span className="text-[#ffe500]" aria-hidden="true">★</span>{(reviewAverage ?? 0).toFixed(1)} | {ratings.length} {ratings.length === 1 ? 'review' : 'reviews'}</>}
                </Link>
                <span className="text-[#6a38f3]">{product.categoryName}</span>
                <span className={product.stock > 0 ? 'text-[#6a38f3]' : 'text-[#af052a]'}>{product.stock} {product.stock === 1 ? 'disponível' : 'disponíveis'}</span>
              </div>
              <p className="mt-3 text-4xl sm:text-5xl">{formatPrice(product.price)}</p>
              <div className="mt-7">
                <h2 className="text-2xl font-medium">Descrição</h2>
                <div className="mt-1 h-1 w-6 rounded-full bg-[#c9c9c9]" />
                <p className="mt-3 whitespace-pre-line text-base leading-snug sm:text-lg">{product.description?.trim() || 'Sem descrição disponível.'}</p>
              </div>
            </article>
          </div>
        )}
      </section>

      {editando && product && store && session.isOwner && (
        <ModalEditarProduto
          key={product.id}
          produto={product}
          storeCategoryId={store.categoryId}
          onFechar={fecharEdicao}
          onSalvo={() => {
            setEditando(false);
            setSelectedImage(0);
            recarregarProdutos();
          }}
          onDeletado={() => {
            setEditando(false);
            router.push(`/lojas/${storeId}`);
          }}
        />
      )}

      <section className="bg-[#f6f3e4] pb-12 pt-4 text-black">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-[5%]">
          <h2 className="text-3xl font-medium sm:text-[44px]">Da mesma loja</h2>
          {productsErrorId === storeId ? <p className="py-10" role="alert">Não foi possível carregar os produtos da loja.</p> : products === null ? <p className="py-10">Carregando produtos...</p> : sameStoreProducts.length ? (
            <div className="mt-6 overflow-x-auto overflow-y-hidden">
              <div className="flex w-max gap-8 pb-4">
                {sameStoreProducts.map((item) => <div key={item.id} className="w-[220px] shrink-0 sm:w-[285px]"><CardProdutoLoja product={item} storeId={storeId} storeBadge={badge} /></div>)}
              </div>
            </div>
          ) : <p className="py-10 text-black/70">Não há outros produtos cadastrados nesta loja.</p>}
        </div>
      </section>
    </main>
  );
}
