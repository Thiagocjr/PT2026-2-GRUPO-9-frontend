'use client';

import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import type { ComentarioPerfil } from '@/src/types/perfil';
import Estrelas from '../avaliacoes/Estrelas';

export default function CardComentarioPerfil({ comment }: { comment: ComentarioPerfil }) {
  return <Link href={`/lojas/${comment.storeRating.storeId}/avaliacoes/${comment.storeRating.id}`} className="block rounded-[28px] bg-white p-5 transition hover:shadow-md sm:p-7">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3"><MessageCircle aria-hidden="true" className="h-6 w-6 text-[#6a38f3]" /><h3 className="text-xl font-medium sm:text-2xl">{comment.storeRating.store.name}</h3></div>
      <Estrelas value={comment.storeRating.rating} size={21} />
    </div>
    <p className="mt-4 whitespace-pre-wrap break-words text-lg font-light sm:text-xl">{comment.content}</p>
    <span className="mt-4 inline-block text-sm text-[#6a38f3]">Ver conversa</span>
  </Link>;
}
