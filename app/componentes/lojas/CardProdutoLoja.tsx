'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Package } from 'lucide-react';
import type { ProdutoLoja } from '@/src/types/loja';

function parsePrice(price: unknown) {
  if (typeof price === 'number') return Number.isFinite(price) ? price : null;

  let rawPrice: string;
  if (typeof price === 'string') {
    rawPrice = price;
  } else if (price !== null && typeof price === 'object') {
    const decimal = price as {
      d?: number[];
      e?: number;
      s?: number;
      toNumber?: () => number;
      toString?: () => string;
    };

    if (Array.isArray(decimal.d) && Number.isInteger(decimal.e) && (decimal.s === 1 || decimal.s === -1)) {
      const digits = decimal.d.map((part, index) => index === 0 ? String(part) : String(part).padStart(7, '0')).join('');
      const decimalPoint = (decimal.e as number) + 1;
      const magnitude = decimalPoint <= 0
        ? `0.${'0'.repeat(-decimalPoint)}${digits}`
        : decimalPoint >= digits.length
          ? `${digits}${'0'.repeat(decimalPoint - digits.length)}`
          : `${digits.slice(0, decimalPoint)}.${digits.slice(decimalPoint)}`;
      rawPrice = decimal.s === -1 ? `-${magnitude}` : magnitude;
    } else if (typeof decimal.toNumber === 'function') {
      const value = decimal.toNumber();
      return Number.isFinite(value) ? value : null;
    } else {
      try {
        rawPrice = String(price);
      } catch {
        return null;
      }
      if (rawPrice === '[object Object]') return null;
    }
  } else {
    return null;
  }

  const normalized = rawPrice.trim().replace(/[^\d,.-]/g, '');
  const decimalValue = normalized.includes(',')
    ? normalized.replace(/\./g, '').replace(',', '.')
    : normalized;
  const value = Number(decimalValue);
  return Number.isFinite(value) ? value : null;
}

export function formatPrice(price: unknown) {
  const value = parsePrice(price);
  return value === null
    ? 'Preço indisponível'
    : value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

type ProductStoreBadge = { name: string; imageUrl: string | null };

export default function CardProdutoLoja({ product, storeId, storeBadge, compact = false }: { product: ProdutoLoja; storeId: number; storeBadge?: ProductStoreBadge; compact?: boolean }) {
  const [imageError, setImageError] = useState(false);
  const image = product.images[0]?.imageUrl;

  return (
    <Link href={`/lojas/${storeId}/produtos/${product.id}`} aria-label={`Ver produto ${product.name}`} className="group block rounded-[28px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6a38f3] sm:rounded-[35px]">
    <article className={`flex w-full min-w-0 flex-col rounded-[28px] bg-white p-4 transition-shadow group-hover:shadow-md sm:rounded-[35px] sm:p-5 ${compact ? 'min-h-[235px] p-3 sm:p-4' : 'min-h-[310px]'}`}>
      <div className={`relative mx-auto w-full shrink-0 ${compact ? 'h-[120px] sm:h-[135px] sm:max-w-[150px]' : 'h-[180px] sm:h-[190px] sm:max-w-[190px]'}`}>
        {image && !imageError ? (
          <Image src={image} alt={product.name} fill unoptimized sizes="(max-width: 640px) 45vw, 190px" onError={() => setImageError(true)} className="object-contain" />
        ) : (
          <div className="grid h-full place-items-center rounded-xl bg-[#f6f3e4] text-purple-600/50"><Package className="h-10 w-10" strokeWidth={1.5} /></div>
        )}
        {storeBadge && <div className={`absolute right-0 top-0 z-10 grid place-items-center overflow-hidden rounded-full bg-[#fff5ef] p-2 text-center text-[9px] text-[#823049] ${compact ? 'h-[50px] w-[50px] sm:h-[56px] sm:w-[56px]' : 'h-[68px] w-[68px] sm:h-[74px] sm:w-[74px]'}`} aria-label={`Loja ${storeBadge.name}`}>
          {storeBadge.imageUrl ? <Image src={storeBadge.imageUrl} alt={storeBadge.name} fill unoptimized sizes={compact ? '64px' : '74px'} className="object-contain p-2" /> : <span className="line-clamp-3">{storeBadge.name}</span>}
        </div>}
      </div>
      <h3 className={`break-words whitespace-normal font-medium leading-tight text-black ${compact ? 'text-sm sm:text-lg' : 'text-lg sm:text-[26px]'}`}>{product.name}</h3>
      <p className={`mt-0.5 text-black ${compact ? 'text-xs sm:text-base' : 'text-base sm:text-[23px]'}`}>{formatPrice(product.price)}</p>
      <p className={`mt-1 font-medium ${compact ? 'text-[10px] sm:text-xs' : 'text-[11px] sm:text-[14px]'} ${product.stock > 0 ? 'text-[#c6e700]' : 'text-[#af052a]'}`}>
        {product.stock > 0 ? 'DISPONÍVEL' : 'INDISPONÍVEL'}
      </p>
    </article>
    </Link>
  );
}
