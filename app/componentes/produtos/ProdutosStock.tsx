'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  Blocks,
  Gamepad2,
  House,
  Laptop,
  Pill,
  Search,
  Shirt,
  ShoppingBasket,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { useSessaoLoja } from '@/src/hooks/useSessaoLoja';
import { listarLojas, listarProdutosDaLoja } from '@/src/services/lojasService';
import type { LojaResumo, ProdutoLoja } from '@/src/types/loja';
import { normalizarCategoriaLoja, normalizarTextoLoja } from '@/src/utils/categoriasLoja';
import Header from '../Header';
import CardProdutoLoja from '../lojas/CardProdutoLoja';

type Categoria = { nome: string; slug: string; icone: LucideIcon };
type ProdutoDaLoja = { product: ProdutoLoja; store: LojaResumo };

const categorias: Categoria[] = [
  { nome: 'Mercado', slug: 'mercado', icone: ShoppingBasket },
  { nome: 'Farmácia', slug: 'farmacia', icone: Pill },
  { nome: 'Beleza', slug: 'beleza', icone: Sparkles },
  { nome: 'Moda', slug: 'moda', icone: Shirt },
  { nome: 'Eletrônicos', slug: 'eletronicos', icone: Laptop },
  { nome: 'Jogos', slug: 'jogos', icone: Gamepad2 },
  { nome: 'Brinquedos', slug: 'brinquedos', icone: Blocks },
  { nome: 'Casa', slug: 'casa', icone: House },
];

export default function ProdutosStock() {
  const session = useSessaoLoja();
  const [busca, setBusca] = useState('');
  const [products, setProducts] = useState<ProdutoDaLoja[]>([]);
  const [loading, setLoading] = useState(true);
  const [storesError, setStoresError] = useState(false);
  const [productsError, setProductsError] = useState(false);

  // Rotas públicas do backend: GET /stores e GET /stores/:storeId/products.
  useEffect(() => {
    let active = true;
    listarLojas()
      .then(async (stores) => {
        const results = await Promise.allSettled(stores.map(async (store) => {
          const storeProducts = await listarProdutosDaLoja(store.id);
          return storeProducts.map((product) => ({ product, store }));
        }));
        if (!active) return;
        setProducts(results.flatMap((result) => result.status === 'fulfilled' ? result.value : []));
        setProductsError(results.some((result) => result.status === 'rejected'));
      })
      .catch(() => { if (active) setStoresError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const searchedProducts = useMemo(() => {
    const termo = normalizarTextoLoja(busca.trim());
    return products.filter(({ product }) => !termo || normalizarTextoLoja(product.name).includes(termo));
  }, [products, busca]);

  const falhaTotal = storesError || (productsError && products.length === 0);

  return (
    <main className="min-h-screen w-full bg-[#F6F3E4] text-black">
      <Header
        variant={session.authenticated ? 'authenticated' : 'guest'}
        profileHref={session.userId ? `/perfil/${session.userId}` : '/login'}
        activeItem="products"
      />

      <section aria-labelledby="titulo-categorias" className="w-full bg-black pb-12 pt-6 text-white sm:pb-14">
        <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[5%]">
          <h1 id="titulo-categorias" className="text-xl font-extrabold sm:text-2xl">Categoria</h1>
          <div className="-mx-1 mt-4 flex gap-4 overflow-x-auto px-1 py-2 sm:gap-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {categorias.map(({ nome, slug, icone: Icone }) => (
              <Link
                key={slug}
                href={`/home/categoria/${slug}`}
                className="flex h-[80px] w-[80px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-[22px] bg-white text-[11px] font-medium text-black shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c8e600] sm:h-[84px] sm:w-[84px]"
              >
                <Icone aria-hidden="true" className="h-6 w-6 text-purple-600" strokeWidth={1.8} />
                {nome}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1440px] px-5 pb-16 sm:px-8 lg:px-[5%]">
        <form role="search" onSubmit={(event: FormEvent<HTMLFormElement>) => event.preventDefault()} className="flex justify-center pt-6 md:justify-end">
          <div className="relative w-full max-w-[470px]">
            <label htmlFor="busca-produtos" className="sr-only">Procurar produtos</label>
            <input
              id="busca-produtos"
              type="search"
              placeholder="Procurar por..."
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
              className="h-10 w-full rounded-full bg-white px-6 pr-12 text-sm text-black shadow-sm outline-none placeholder:text-[#B9A7F5] focus:ring-2 focus:ring-[#7B2FF7]"
            />
            <button type="submit" aria-label="Buscar" className="absolute right-4 top-1/2 -translate-y-1/2 text-[#B9A7F5] hover:text-purple-600">
              <Search aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        </form>

        <div className="mt-8 space-y-10 sm:space-y-12">
          {productsError && !falhaTotal && <p role="status" className="text-sm text-amber-800">Alguns produtos não puderam ser carregados.</p>}
          {categorias.map(({ nome, slug }) => {
            const categoryProducts = searchedProducts.filter(({ store }) => normalizarCategoriaLoja(store.categoryName) === normalizarCategoriaLoja(nome));
            return (
              <section key={slug} aria-labelledby={`produtos-${slug}`}>
                <div className="flex items-baseline justify-between gap-4">
                  <h2 id={`produtos-${slug}`} className="text-xl font-extrabold sm:text-2xl">
                    Produtos<span className="ml-1 text-[10px] font-medium text-purple-600"> em {nome}</span>
                  </h2>
                  <Link href={`/home/categoria/${slug}`} aria-label={`Ver mais produtos em ${nome}`} className="shrink-0 text-xs font-semibold text-purple-600 hover:text-purple-800">ver mais</Link>
                </div>

                {loading ? (
                  <p role="status" className="mt-5 py-12 text-center text-sm text-black/55">Carregando produtos...</p>
                ) : falhaTotal ? (
                  <p role="alert" className="mt-5 py-12 text-center text-sm text-red-700">Não foi possível carregar os produtos desta categoria.</p>
                ) : categoryProducts.length > 0 ? (
                  <div className="-mx-5 mt-5 overflow-x-auto px-5 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <div className="flex w-max gap-5 sm:gap-8">
                      {categoryProducts.map(({ product, store }) => (
                        <div key={`${store.id}-${product.id}`} className="w-[185px] shrink-0 sm:w-[215px]">
                          <CardProdutoLoja compact product={product} storeId={store.id} storeBadge={{ name: store.name, imageUrl: store.stickerUrl || store.logoUrl }} />
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="mt-5 py-8 text-center text-sm text-gray-500">{busca.trim() ? 'Nenhum produto encontrado nesta categoria.' : 'Ainda não há produtos nesta categoria.'}</p>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </main>
  );
}
