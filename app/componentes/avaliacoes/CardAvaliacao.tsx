'use client';

import { useState } from 'react';
import type { AvaliacaoLoja } from '@/src/types/avaliacoes';
import Estrelas from './Estrelas';
import Link from 'next/link';

export default function CardAvaliacao({ review, variant = 'store', storeId }: { review: AvaliacaoLoja; variant?: 'store' | 'profile'; storeId?: number }) {
  const [expanded, setExpanded] = useState(false);
  const compact = variant === 'profile';
  return (
    <article className={`grid ${compact ? 'min-h-[140px] grid-cols-[72px_1fr] gap-x-4 rounded-[24px] bg-white p-4 sm:min-h-[165px] sm:grid-cols-[112px_1fr] sm:gap-x-5 sm:px-6 sm:py-5' : 'min-h-[205px] grid-cols-[100px_1fr] gap-x-5 rounded-[28px] bg-[#f6f3e4] p-5 sm:grid-cols-[154px_1fr] sm:gap-x-6 sm:px-[30px] sm:py-[26px]'} text-black`}>
      {review.user.profilePictureUrl ? (
        <div aria-hidden="true" className={`row-span-2 rounded-full bg-cover bg-center ${compact ? 'h-[72px] w-[72px] sm:h-[112px] sm:w-[112px]' : 'h-24 w-24 sm:h-[154px] sm:w-[154px]'}`} style={{ backgroundImage: `url("${review.user.profilePictureUrl}")` }} />
      ) : (
        <div className={`row-span-2 grid place-items-center rounded-full bg-[#d9d2b8] text-white ${compact ? 'h-[72px] w-[72px] text-xl sm:h-[112px] sm:w-[112px] sm:text-3xl' : 'h-24 w-24 text-2xl sm:h-[154px] sm:w-[154px]'}`} aria-hidden="true">{review.user.name.slice(0, 1).toUpperCase()}</div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className={`font-medium ${compact ? 'text-lg sm:text-2xl' : 'text-xl sm:text-[28px]'}`}>{review.user.name}</h2>
        <Estrelas value={review.rating} size={compact ? 18 : 22} />
      </div>
      <div className="min-w-0">
        <p className={`${expanded ? '' : 'line-clamp-3'} ${compact ? 'text-sm sm:text-lg' : 'text-base sm:text-xl'}`}>{review.comment || 'Avaliação sem comentário.'}</p>
        {variant === 'store' && storeId ? (
          <Link href={`/lojas/${storeId}/avaliacoes/${review.id}`} className="mt-1 inline-block text-[#8a38f5] hover:underline">ver mais</Link>
        ) : review.comment && review.comment.length > 130 && (
          <button type="button" onClick={() => setExpanded((current) => !current)} className="mt-1 text-[#8a38f5] hover:underline">
            {expanded ? 'ver menos' : 'ver mais'}
          </button>
        )}
      </div>
    </article>
  );
}
