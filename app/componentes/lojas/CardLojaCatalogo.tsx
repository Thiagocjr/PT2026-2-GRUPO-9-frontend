'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Store } from 'lucide-react';
import type { LojaResumo } from '@/src/types/loja';

export default function CardLojaCatalogo({ store }: { store: LojaResumo }) {
  const [imageFailed, setImageFailed] = useState(false);
  const image = store.stickerUrl || store.logoUrl;

  return (
    <Link href={`/lojas/${store.id}`} className="group flex min-w-0 flex-col items-center text-center text-black">
      <div className="relative grid h-[132px] w-[132px] place-items-center overflow-hidden rounded-full bg-white transition-transform group-hover:scale-[1.03] sm:h-[150px] sm:w-[150px]">
        {image && !imageFailed ? <Image src={image} alt={`Logo de ${store.name}`} fill unoptimized sizes="150px" onError={() => setImageFailed(true)} className="object-contain p-3" /> : <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-[#6a38f3]"><Store aria-hidden="true" className="h-10 w-10" strokeWidth={1.4} /><span className="line-clamp-2 text-sm">{store.name}</span></div>}
      </div>
      <span className="mt-3 line-clamp-2 max-w-full text-lg font-light leading-tight sm:text-[23px]">{store.name}</span>
      <span className="mt-0.5 text-base font-light leading-tight text-[#6a38f3] sm:text-[19px]">{store.categoryName}</span>
    </Link>
  );
}
