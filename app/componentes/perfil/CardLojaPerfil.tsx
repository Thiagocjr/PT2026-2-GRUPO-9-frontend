'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Store } from 'lucide-react';
import type { LojaPerfil } from '@/src/types/loja';

export default function CardLojaPerfil({ store }: { store: LojaPerfil }) {
  const [image, setImage] = useState(store.stickerUrl || store.logoUrl);

  useEffect(() => {
    setImage(store.stickerUrl || store.logoUrl);
  }, [store.stickerUrl, store.logoUrl]);

  function useLogoFallback() {
    if (image === store.stickerUrl && store.logoUrl && store.logoUrl !== image) setImage(store.logoUrl);
    else setImage(null);
  }

  return (
    <Link href={`/lojas/${store.id}`} className="flex min-h-[145px] w-full max-w-[620px] items-center justify-between gap-4 rounded-[24px] bg-white px-5 py-5 transition hover:shadow-md sm:min-h-[170px] sm:px-7 sm:py-6">
      <div className="min-w-0">
        <h3 className="break-words text-2xl font-light leading-tight text-black sm:text-[36px]">{store.name}</h3>
        <p className="mt-1 text-lg font-light text-[#6a38f3] sm:text-[28px]">{store.categoryName}</p>
      </div>
      <div className="relative grid h-[88px] w-[88px] shrink-0 place-items-center overflow-hidden rounded-full bg-[#fff5ef] sm:h-[112px] sm:w-[112px]">
        {image ? <Image src={image} alt={`Identidade visual de ${store.name}`} fill unoptimized sizes="112px" onError={useLogoFallback} className="object-contain p-3" /> : <span className="flex flex-col items-center gap-1 text-center text-[#823049]">
          <Store aria-hidden="true" className="h-8 w-8" />
          <span className="line-clamp-2 px-3 text-xs">{store.name}</span>
        </span>}
      </div>
    </Link>
  );
}
