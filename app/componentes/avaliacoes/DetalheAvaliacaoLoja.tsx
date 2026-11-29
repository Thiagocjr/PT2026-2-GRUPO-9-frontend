'use client';

import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Pencil, Send, UserRound } from 'lucide-react';
import { League_Spartan } from 'next/font/google';
import Header from '../Header';
import Estrelas from './Estrelas';
import ModalAvaliacaoLoja from './ModalAvaliacaoLoja';
import { atualizarComentarioAvaliacao, criarComentarioAvaliacao, obterAvaliacaoLoja } from '@/src/services/avaliacoesService';
import { obterLoja } from '@/src/services/lojasService';
import { useSessaoLoja } from '@/src/hooks/useSessaoLoja';
import type { AvaliacaoDetalhada, ComentarioAvaliacao } from '@/src/types/avaliacoes';
import type { LojaPublica } from '@/src/types/loja';

const leagueSpartan = League_Spartan({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'] });

function mensagemErro(error: unknown) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: number; data?: { message?: string } } }).response;
    if (response?.status === 404) return 'Esta avaliação não foi encontrada.';
    if (response?.data?.message) return response.data.message;
  }
  return 'Não foi possível carregar esta avaliação.';
}

function tempo(data: string) {
  const elapsed = Math.max(0, Date.now() - new Date(data).getTime());
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}

export default function DetalheAvaliacaoLoja({ storeId, ratingId }: { storeId: number; ratingId: number }) {
  const router = useRouter();
  const [rating, setRating] = useState<AvaliacaoDetalhada | null>(null);
  const [store, setStore] = useState<LojaPublica | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [actionError, setActionError] = useState('');
  const session = useSessaoLoja();
  const isRatingAuthor = session.authenticated && rating?.userId === session.userId;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ratingData, storeData] = await Promise.all([obterAvaliacaoLoja(storeId, ratingId), obterLoja(storeId)]);
      setRating(ratingData);
      setStore(storeData);
    } catch (loadError) {
      setError(mensagemErro(loadError));
    } finally {
      setLoading(false);
    }
  }, [storeId, ratingId]);

  useEffect(() => { void load(); }, [load]);

  async function sendReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = reply.trim();
    if (!content || sending) return;
    setSending(true);
    setActionError('');
    try {
      const created = await criarComentarioAvaliacao(storeId, ratingId, content);
      setRating((current) => current ? { ...current, comments: [...current.comments, created] } : current);
      setReply('');
    } catch (requestError) {
      setActionError(mensagemErro(requestError));
    } finally {
      setSending(false);
    }
  }

  async function saveComment(comment: ComentarioAvaliacao) {
    const content = editingContent.trim();
    if (!content) return;
    setSending(true);
    setActionError('');
    try {
      const updated = await atualizarComentarioAvaliacao(storeId, ratingId, comment.id, content);
      setRating((current) => current ? { ...current, comments: current.comments.map((item) => item.id === updated.id ? updated : item) } : current);
      setEditingCommentId(null);
      setEditingContent('');
    } catch (requestError) {
      setActionError(mensagemErro(requestError));
    } finally {
      setSending(false);
    }
  }

  return <main className={`${leagueSpartan.className} min-h-screen bg-black text-[#f6f3e4]`}>
    <Header variant={session.authenticated ? 'authenticated' : 'guest'} profileHref={session.userId ? `/perfil/${session.userId}` : '/login'} />
    {loading ? <p role="status" className="grid min-h-[55vh] place-items-center">Carregando avaliação...</p> : error || !rating ? <p role="alert" className="grid min-h-[55vh] place-items-center px-6 text-center">{error || 'Esta avaliação não foi encontrada.'}</p> : <>
      <section className="mx-auto min-h-[490px] max-w-[1510px] px-5 pb-16 pt-10 sm:px-10 lg:min-h-[493px] lg:px-16 lg:pt-[70px]">
        <div className="flex items-center justify-between gap-4">
          <Link href={`/lojas/${storeId}/avaliacoes`} aria-label="Voltar para avaliações" className="text-[#f6f3e4] hover:text-[#6a38f3]"><ArrowLeft className="h-9 w-9" strokeWidth={1.5} /></Link>
          {isRatingAuthor && <button type="button" onClick={() => setEditModalOpen(true)} aria-label="Editar minha avaliação" className="text-[#bdbdbd] hover:text-white"><Pencil className="h-7 w-7" /></button>}
        </div>
        <div className="mt-7 flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-4">
            {rating.user.profilePictureUrl ? <Image src={rating.user.profilePictureUrl} alt="" width={92} height={92} unoptimized className="h-[72px] w-[72px] shrink-0 rounded-full object-cover sm:h-[92px] sm:w-[92px]" /> : <div className="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-full bg-[#6a38f3] text-3xl sm:h-[92px] sm:w-[92px]">{rating.user.name.slice(0, 1).toUpperCase()}</div>}
            <div className="min-w-0"><h1 className="break-words text-3xl font-medium sm:text-[46px]">{rating.user.name}</h1><p className="text-lg text-[#f6f3e4]/70">{tempo(rating.createdAt)}</p></div>
          </div>
          <div className="sm:ml-auto"><Estrelas value={rating.rating} size={42} /></div>
        </div>
        <p className="mt-8 whitespace-pre-wrap break-words text-xl font-light leading-snug sm:text-[32px]">{rating.comment || 'Esta avaliação não possui texto.'}</p>
        {store && <Link href={`/lojas/${storeId}`} className="mt-5 inline-block text-lg text-[#9a5cff] hover:underline">{store.name}</Link>}
      </section>

      <section className="min-h-[430px] bg-[#f6f3e4] px-5 py-8 text-black sm:px-12 lg:px-0">
        <div className="mx-auto max-w-[1260px]">
          <div className="space-y-8 border-l border-black pl-6 sm:pl-[76px]">
            {rating.comments.map((comment) => {
              const ownComment = session.authenticated && session.userId === comment.userId;
              const ownerComment = store?.ownerId === comment.userId;
              const editing = editingCommentId === comment.id;
              return <article key={comment.id} className="relative flex gap-4 sm:gap-5">
                {comment.user.profilePictureUrl ? <Image src={comment.user.profilePictureUrl} alt="" width={76} height={76} unoptimized className="h-14 w-14 shrink-0 rounded-full object-cover sm:h-[76px] sm:w-[76px]" /> : <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#c9c3af] text-xl text-white sm:h-[76px] sm:w-[76px]"><UserRound /></div>}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h2 className="text-xl font-medium sm:text-[32px]">{comment.user.name}</h2><span className="text-sm text-black/60">{tempo(comment.createdAt)}</span>{ownerComment && <span className="w-full text-sm text-[#6a38f3]">dono da loja</span>}</div>
                  {editing ? <div className="mt-2"><textarea autoFocus value={editingContent} onChange={(event) => setEditingContent(event.target.value)} aria-label="Editar comentário" className="min-h-24 w-full rounded-xl bg-white p-3 text-lg outline-none focus:ring-2 focus:ring-[#6a38f3]" /><div className="mt-2 flex gap-3"><button type="button" onClick={() => saveComment(comment)} disabled={sending || !editingContent.trim()} className="rounded-full bg-[#6a38f3] px-6 py-2 text-white disabled:opacity-50">Salvar</button><button type="button" onClick={() => { setEditingCommentId(null); setEditingContent(''); }} className="px-4 py-2 text-black/60">Cancelar</button></div></div> : <p className="mt-2 whitespace-pre-wrap break-words text-lg font-light sm:text-[27px]">{comment.content}</p>}
                  {ownComment && !editing && <button type="button" onClick={() => { setEditingCommentId(comment.id); setEditingContent(comment.content); }} aria-label="Editar comentário" className="absolute right-0 top-0 text-[#999] hover:text-[#6a38f3]"><Pencil className="h-5 w-5" /></button>}
                </div>
              </article>;
            })}
          </div>
          {actionError && <p role="alert" className="mt-5 text-center text-sm text-red-700">{actionError}</p>}
          {session.authenticated ? <form onSubmit={sendReply} className="mt-10 flex items-center gap-4 rounded-full bg-white px-5 py-3 sm:mt-16 sm:px-12 sm:py-5">
            <label htmlFor="rating-reply" className="sr-only">Adicionar comentário</label><input id="rating-reply" value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Adicionar comentário" className="min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-[#b5b5b5] sm:text-2xl" />
            <button type="submit" disabled={sending || !reply.trim()} aria-label="Enviar comentário" className="shrink-0 text-[#999] hover:text-[#6a38f3] disabled:opacity-40"><Send className="h-7 w-7" /></button>
          </form> : <p className="mt-10 text-center text-lg text-black/60">Faça <Link href="/login" className="text-[#6a38f3] underline">login</Link> para comentar nesta avaliação.</p>}
        </div>
      </section>
    </>}
    {rating && <ModalAvaliacaoLoja open={editModalOpen} storeId={storeId} storeName={store?.name ?? rating.store.name} initial={rating} onClose={() => setEditModalOpen(false)} onSaved={(updated) => setRating(updated)} onDeleted={() => router.push(`/lojas/${storeId}/avaliacoes`)} />}
  </main>;
}
