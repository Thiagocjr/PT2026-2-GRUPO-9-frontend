'use client';

import { useEffect, useState } from 'react';
import axios from 'axios';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { League_Spartan } from 'next/font/google';
import { AtSign, ChevronLeft, Mail, Plus, User } from 'lucide-react';
import Header from './Header';
import CardAvaliacao from './avaliacoes/CardAvaliacao';
import CardProdutoLoja from './lojas/CardProdutoLoja';
import CardLojaPerfil from './perfil/CardLojaPerfil';
import CardComentarioPerfil from './perfil/CardComentarioPerfil';
import ModalCriarLoja from './perfil/ModalCriarLoja';
import ModalEditarPerfil from './ModalEditarPerfil';
import ModalAlterarSenha from './ModalAlterarSenha';
import { listarProdutosDaLoja } from '@/src/services/lojasService';
import { listarAvaliacoesDoUsuario, listarComentariosDoUsuario, obterPerfilPublico } from '@/src/services/perfilService';
import { alterarSenha, atualizarPerfil } from '@/src/services/perfilService';
import { useSessaoLoja } from '@/src/hooks/useSessaoLoja';
import type { AvaliacaoPerfil, ComentarioPerfil, PerfilPublico } from '@/src/types/perfil';
import type { LojaPerfil, ProdutoLoja } from '@/src/types/loja';

const leagueSpartan = League_Spartan({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'] });

type ProdutoPerfil = { product: ProdutoLoja; store: LojaPerfil };
type PerfilResult = { userId: number; data?: PerfilPublico; error?: string };
type ProductsResult = { userId: number; items: ProdutoPerfil[]; hasError: boolean };
type ReviewsResult = { userId: number; items: AvaliacaoPerfil[]; error: boolean };
type CommentsResult = { userId: number; items: ComentarioPerfil[]; error: boolean };

function mensagemErro(error: unknown) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: number } }).response;
    if (response?.status === 404) return 'Este perfil não foi encontrado.';
  }
  return 'Não foi possível carregar este perfil.';
}

export default function PerfilStock({ userId }: { userId: number }) {
  const router = useRouter();
  const session = useSessaoLoja();
  const [profileResult, setProfileResult] = useState<PerfilResult | null>(null);
  const [productsResult, setProductsResult] = useState<ProductsResult | null>(null);
  const [reviewsResult, setReviewsResult] = useState<ReviewsResult | null>(null);
  const [commentsResult, setCommentsResult] = useState<CommentsResult | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [productsExpandedFor, setProductsExpandedFor] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    obterPerfilPublico(userId)
      .then(async (profile) => {
        if (!active) return;
        setProfileResult({ userId, data: profile });
        if (profile.stores.length === 0) {
          setProductsResult({ userId, items: [], hasError: false });
          return;
        }

        const results = await Promise.allSettled(profile.stores.map(async (store) => {
          const storeProducts = await listarProdutosDaLoja(store.id);
          return storeProducts.map((product) => ({ product, store }));
        }));
        if (!active) return;
        setProductsResult({
          userId,
          items: results.flatMap((result) => result.status === 'fulfilled' ? result.value : []),
          hasError: results.some((result) => result.status === 'rejected'),
        });
      })
      .catch((error: unknown) => {
        if (active) setProfileResult({ userId, error: mensagemErro(error) });
      });

    return () => { active = false; };
  }, [userId]);

  useEffect(() => {
    let active = true;
    listarComentariosDoUsuario(userId)
      .then((items) => { if (active) setCommentsResult({ userId, items, error: false }); })
      .catch(() => { if (active) setCommentsResult({ userId, items: [], error: true }); });
    return () => { active = false; };
  }, [userId]);

  useEffect(() => {
    let active = true;
    listarAvaliacoesDoUsuario(userId)
      .then((items) => { if (active) setReviewsResult({ userId, items, error: false }); })
      .catch(() => { if (active) setReviewsResult({ userId, items: [], error: true }); });
    return () => { active = false; };
  }, [userId]);

  const profile = profileResult?.userId === userId ? profileResult.data : null;
  const profileError = profileResult?.userId === userId ? profileResult.error : null;
  const products = productsResult?.userId === userId ? productsResult.items : null;
  const productsError = productsResult?.userId === userId && productsResult.hasError;
  const ownProfile = session.status === 'authenticated' && session.userId === userId;
  const productsExpanded = productsExpandedFor === userId;
  const displayedProducts = productsExpanded ? products ?? [] : (products ?? []).slice(0, 7);

  function errorMessage(error: unknown, fallback: string) {
    if (axios.isAxiosError(error)) {
      const message = error.response?.data?.message;
      if (Array.isArray(message)) return message.join(' ');
      if (typeof message === 'string') return message;
    }
    return error instanceof Error ? error.message : fallback;
  }

  async function saveProfile(dados: { nome: string; username: string; email: string; foto: File | null }) {
    try {
      const emailMudou = dados.email !== session.user?.email.toLowerCase();
      const updated = await atualizarPerfil({ name: dados.nome, username: dados.username, ...(emailMudou ? { email: dados.email } : {}) }, dados.foto);
      setProfileResult((current) => current?.userId === userId && current.data
        ? { userId, data: { ...current.data, name: updated.name, username: updated.username, profilePictureUrl: updated.profilePictureUrl } }
        : current);
      setReviewsResult((current) => current?.userId === userId
        ? { ...current, items: current.items.map((review) => ({ ...review, user: { ...review.user, name: updated.name, profilePictureUrl: updated.profilePictureUrl } })) }
        : current);
      window.dispatchEvent(new Event('stockio:auth-change'));
    } catch (error) {
      throw new Error(errorMessage(error, 'Não foi possível salvar o perfil.'));
    }
  }

  async function savePassword(dados: { senhaAtual: string; novaSenha: string; confirmacaoNovaSenha: string }) {
    try {
      await alterarSenha({ currentPassword: dados.senhaAtual, newPassword: dados.novaSenha, confirmNewPassword: dados.confirmacaoNovaSenha });
    } catch (error) {
      throw new Error(errorMessage(error, 'Não foi possível alterar a senha.'));
    }
  }

  function handleStoreCreated(store: LojaPerfil) {
    setProfileResult((current) => current?.userId === userId && current.data
      ? { userId, data: { ...current.data, stores: [...current.data.stores, store] } }
      : current);

    obterPerfilPublico(userId)
      .then((freshProfile) => setProfileResult({ userId, data: freshProfile }))
      .catch(() => undefined);
  }

  return <>
    <main data-profile-background className={`${leagueSpartan.className} min-h-screen bg-[#f6f3e4] text-black`}>
      <Header
        variant={session.authenticated ? 'authenticated' : 'guest'}
        profileHref={`/perfil/${session.userId ?? userId}`}
        activeItem="profile"
      />

      <section className="relative h-[300px] bg-black text-white sm:h-[330px] lg:h-[345px]">
        <div className="relative mx-auto h-full w-full max-w-[1210px] px-4 sm:px-6 lg:px-0">
          <button type="button" onClick={() => router.back()} aria-label="Voltar" className="absolute bottom-[53px] left-4 z-10 text-white transition hover:text-[#6a38f3] sm:left-6 lg:bottom-[55px] lg:left-0">
            <ChevronLeft aria-hidden="true" className="h-10 w-10" strokeWidth={1.5} />
          </button>
          <div className="absolute bottom-[-60px] left-[68px] grid h-[150px] w-[150px] place-items-center overflow-hidden rounded-full bg-[#d9d2b8] text-white sm:left-[74px] sm:h-[190px] sm:w-[190px] lg:left-[65px] lg:h-[230px] lg:w-[230px]">
            {profile?.profilePictureUrl ? <Image src={profile.profilePictureUrl} alt={`Foto de perfil de ${profile.name}`} fill unoptimized sizes="230px" className="object-cover" /> : <User aria-hidden="true" className="h-1/2 w-1/2" strokeWidth={1.2} />}
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1080px] px-5 pb-7 pt-[76px] sm:px-8 lg:px-0 lg:pt-[74px]">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="min-w-0">
            {profile ? <h1 className="break-words text-[38px] font-medium leading-none sm:text-[46px] lg:text-[52px]">{profile.name}</h1> : <p role={profileError ? 'alert' : 'status'} className="min-h-[52px] text-lg text-black/60">{profileError ?? 'Carregando perfil...'}</p>}
            {profile && <>
            <p className="mt-2 flex items-center gap-2 text-xl font-light text-black/60 sm:text-[25px] lg:text-[29px]">
              <AtSign aria-hidden="true" className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />{profile.username}
            </p>
            {ownProfile && session.user?.email && <p className="mt-1 flex items-center gap-2 break-all text-base font-light text-black/60 sm:text-xl lg:text-[25px]">
              <Mail aria-hidden="true" className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />{session.user.email}
            </p>}
            </>}
          </div>
          {ownProfile && <button type="button" aria-haspopup="dialog" aria-expanded={editProfileOpen || changePasswordOpen} onClick={() => { setChangePasswordOpen(false); setEditProfileOpen(true); }} className="flex h-11 w-[220px] shrink-0 items-center justify-center rounded-full bg-[#6a38f3] text-lg text-white shadow-[0_3px_4px_rgba(0,0,0,0.25)] transition hover:bg-purple-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6a38f3] sm:mt-1">
            Editar Perfil
          </button>}
        </div>
      </div>

      {profile && <div className="mx-auto w-full max-w-[1212px] px-5 pb-20 sm:px-8 lg:px-0">
        <section id="produtos" className="mt-4 scroll-mt-6 sm:mt-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-3xl font-medium sm:text-[36px]">Produtos</h2>
            {(products?.length ?? 0) > 7 && <button type="button" onClick={() => setProductsExpandedFor(productsExpanded ? null : userId)} className="shrink-0 text-sm font-medium text-[#6a38f3] hover:underline sm:text-base">{productsExpanded ? 'ver menos' : 'ver mais'}</button>}
          </div>
          {products === null ? <p role="status" className="py-10 text-center text-black/60">Carregando produtos...</p> : products.length === 0 && !productsError ? <p className="py-10 text-center text-black/60">Este usuário ainda não possui produtos cadastrados.</p> : <>
            {productsError && <p role={products.length === 0 ? 'alert' : 'status'} className="mt-3 text-sm text-amber-800">{products.length === 0 ? 'Não foi possível carregar os produtos.' : 'Alguns produtos não puderam ser carregados.'}</p>}
            <div className={productsExpanded ? 'mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5' : 'mt-6 flex gap-8 overflow-x-auto overflow-y-hidden pb-4'}>
              {displayedProducts.map(({ product, store }) => <div className={productsExpanded ? 'min-w-0' : 'w-[229px] shrink-0'} key={`${store.id}-${product.id}`}>
                <CardProdutoLoja product={product} storeId={store.id} storeBadge={{ name: store.name, imageUrl: store.stickerUrl || store.logoUrl }} />
              </div>)}
            </div>
          </>}
        </section>

        <section id="lojas" className="mt-16 scroll-mt-6 sm:mt-20">
          <div className="mb-7 flex items-center justify-between gap-4">
            <h2 className="text-4xl font-medium sm:text-[52px]">Lojas</h2>
            {ownProfile && <button type="button" onClick={() => setModalOpen(true)} aria-label="Adicionar loja" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#6a38f3] text-white transition hover:bg-purple-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6a38f3] sm:h-[52px] sm:w-[52px]">
              <Plus aria-hidden="true" className="h-9 w-9" strokeWidth={1.5} />
            </button>}
          </div>
          {profile.stores.length > 0 ? <div className="flex flex-col gap-6">
            {profile.stores.map((store) => <CardLojaPerfil key={store.id} store={store} />)}
          </div> : <p className="rounded-[26px] bg-white px-6 py-8 text-center text-black/60">{ownProfile ? 'Você ainda não cadastrou uma loja.' : 'Este usuário ainda não possui lojas.'}</p>}
        </section>

        <section id="avaliacoes" className="mt-16 scroll-mt-6 sm:mt-20">
          <h2 className="mb-6 text-3xl font-medium sm:text-[36px]">Avaliações</h2>
          {reviewsResult?.userId !== userId ? <p role="status" className="rounded-[28px] bg-white p-8 text-center text-black/60">Carregando avaliações...</p> : reviewsResult.error ? <p role="alert" className="rounded-[28px] bg-white p-8 text-center text-black/60">Não foi possível carregar as avaliações deste usuário.</p> : reviewsResult.items.length === 0 ? <p className="rounded-[28px] bg-white p-8 text-center text-black/60">Este usuário ainda não escreveu avaliações.</p> : <div className="mx-auto flex max-w-[930px] flex-col gap-5">
            {reviewsResult.items.map((review) => <CardAvaliacao key={`${review.source}-${review.id}`} review={review} variant="profile" />)}
          </div>}
        </section>

        <section id="comentarios" className="mt-16 scroll-mt-6 sm:mt-20">
          <h2 className="mb-6 text-3xl font-medium sm:text-[36px]">Comentários</h2>
          {commentsResult?.userId !== userId ? <p role="status" className="rounded-[28px] bg-white p-8 text-center text-black/60">Carregando comentários...</p> : commentsResult.error ? <p role="alert" className="rounded-[28px] bg-white p-8 text-center text-black/60">Não foi possível carregar os comentários deste usuário.</p> : commentsResult.items.length === 0 ? <p className="rounded-[28px] bg-white p-8 text-center text-black/60">Este usuário ainda não escreveu comentários.</p> : <div className="flex flex-col gap-6">
            {commentsResult.items.map((comment) => <CardComentarioPerfil key={comment.id} comment={comment} />)}
          </div>}
        </section>
      </div>}
    </main>
    {ownProfile && <ModalCriarLoja open={modalOpen} onClose={() => setModalOpen(false)} onCreated={handleStoreCreated} />}
    {ownProfile && session.user && <>
      <ModalEditarPerfil aberto={editProfileOpen && !changePasswordOpen} onFechar={() => setEditProfileOpen(false)} nomeInicial={profile?.name ?? session.user.name} usernameInicial={profile?.username ?? session.user.username} email={session.user.email} fotoInicial={profile?.profilePictureUrl ?? session.user.profilePictureUrl} onSalvar={saveProfile} onAlterarSenha={() => setChangePasswordOpen(true)} />
      <ModalAlterarSenha aberto={changePasswordOpen} onFechar={() => { setChangePasswordOpen(false); setEditProfileOpen(false); }} onVoltar={() => setChangePasswordOpen(false)} onSalvar={savePassword} />
    </>}
  </>;
}
