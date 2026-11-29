'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Blocks,
  ChevronLeft,
  ChevronRight,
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
import Header from '../Header';
import CardProdutoLoja from '../lojas/CardProdutoLoja';
import { useSessaoLoja } from '@/src/hooks/useSessaoLoja';
import { listarLojas, listarProdutosDaLoja } from '@/src/services/lojasService';
import type { LojaResumo, ProdutoLoja } from '@/src/types/loja';
import { CATEGORIAS_DO_DESIGN, normalizarCategoriaLoja, normalizarTextoLoja } from '@/src/utils/categoriasLoja';

const PAGE_SIZE = 15;

const CATEGORIAS: Array<{ name: string; slug: string; Icon: LucideIcon }> = [
  { name: 'Mercado', slug: 'mercado', Icon: ShoppingBasket },
  { name: 'Farmácia', slug: 'farmacia', Icon: Pill },
  { name: 'Beleza', slug: 'beleza', Icon: Sparkles },
  { name: 'Moda', slug: 'moda', Icon: Shirt },
  { name: 'Eletrônicos', slug: 'eletronicos', Icon: Laptop },
  { name: 'Jogos', slug: 'jogos', Icon: Gamepad2 },
  { name: 'Brinquedos', slug: 'brinquedos', Icon: Blocks },
  { name: 'Casa', slug: 'casa', Icon: House },
];

type ProdutoCatalogo = { product: ProdutoLoja; store: LojaResumo };

function embaralhar<T>(items: T[]) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export default function PaginaProdutos() {
  const session = useSessaoLoja();
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState<ProdutoCatalogo[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    listarLojas()
      .then(async (stores) => {
        const results = await Promise.allSettled(stores.map(async (store) => {
          const storeProducts = await listarProdutosDaLoja(store.id);
          return storeProducts.map((product) => ({ product, store }));
        }));
        if (!active) return;
        const successful = results.flatMap((result) => result.status === 'fulfilled' ? result.value : []);
        setProducts(embaralhar(successful));
        setLoadError(results.some((result) => result.status === 'rejected'));
      })
      .catch(() => {
        if (active) {
          setProducts([]);
          setLoadError(true);
        }
      });
    return () => { active = false; };
  }, []);

  const searchedProducts = useMemo(() => {
    const term = normalizarTextoLoja(search.trim());
    return (products ?? []).filter(({ product, store }) => !term || normalizarTextoLoja(`${product.name} ${product.description ?? ''} ${store.name} ${store.categoryName}`).includes(term));
  }, [products, search]);

  const pageCount = Math.max(1, Math.ceil(searchedProducts.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageProducts = searchedProducts.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const pageNumbers = Array.from({ length: pageCount }, (_, index) => index + 1);

  function changeSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  return (
    <main className="min-h-screen bg-[#f6f3e4] text-black">
      <div className="bg-black text-white">
        <Header variant={session.authenticated ? 'authenticated' : 'guest'} profileHref={session.userId ? `/perfil/${session.userId}` : '/login'} activeItem="products" />
        <section className="mx-auto max-w-[1450px] px-5 pb-12 pt-10 sm:px-8 sm:pb-14 sm:pt-16 lg:px-14">
          <h1 className="mb-8 text-[32px] font-medium sm:mb-10 sm:text-[42px]">Categoria</h1>
          <nav aria-label="Categorias" className="-mx-5 flex gap-5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:justify-between sm:gap-4 sm:overflow-visible sm:px-0">
            {CATEGORIAS.map(({ name, slug, Icon }) => <Link key={slug} href={`/home/categoria/${slug}`} className="flex h-[116px] w-[116px] shrink-0 flex-col items-center justify-center gap-2 rounded-[34px] bg-white text-black transition hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6a38f3] sm:h-[144px] sm:w-[144px]">
              <Icon aria-hidden="true" className="h-10 w-10 text-[#6a38f3]" strokeWidth={1.5} />
              <span className="text-base leading-tight sm:text-xl">{name}</span>
            </Link>)}
          </nav>
        </section>
      </div>

      <section className="mx-auto max-w-[1500px] px-5 pb-16 pt-8 sm:px-8 sm:pt-10 lg:px-[7.5%]">
        <label className="relative ml-auto block w-full sm:max-w-[600px]">
          <span className="sr-only">Procurar produtos</span>
          <input type="search" value={search} onChange={(event) => changeSearch(event.target.value)} placeholder="Procurar por..." className="h-[50px] w-full rounded-full bg-white pl-8 pr-14 text-lg text-black outline-none placeholder:text-[#b49aff] focus-visible:ring-2 focus-visible:ring-[#6a38f3]" />
          <Search aria-hidden="true" className="absolute right-5 top-1/2 h-6 w-6 -translate-y-1/2 text-[#a68aff]" strokeWidth={1.4} />
        </label>

        <div className="mt-8 space-y-10 sm:mt-12 sm:space-y-14">
          {CATEGORIAS_DO_DESIGN.map((category) => {
            const categoryProducts = searchedProducts.filter(({ store }) => normalizarCategoriaLoja(store.categoryName) === normalizarCategoriaLoja(category));
            const slug = CATEGORIAS.find((item) => normalizarCategoriaLoja(item.name) === normalizarCategoriaLoja(category))?.slug;
            return <section key={category} aria-labelledby={`produtos-${slug}`}>
              <div className="mb-5 flex items-baseline justify-between gap-4 sm:mb-7">
                <h2 id={`produtos-${slug}`} className="text-2xl font-medium sm:text-[34px]">Produtos<span className="ml-1 text-sm text-[#6a38f3] sm:text-base">em {category}</span></h2>
                {slug && <Link href={`/home/categoria/${slug}`} className="shrink-0 text-sm font-semibold text-[#6a38f3] hover:underline">ver mais</Link>}
              </div>
              {products === null ? <p role="status" className="py-10 text-center text-black/55">Carregando produtos...</p> : categoryProducts.length ? (
                <div className="-mx-5 overflow-x-auto px-5 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-8 sm:px-8 lg:-mx-[7.5%] lg:px-[7.5%]">
                  <div className="flex w-max gap-5 sm:gap-7">
                    {categoryProducts.map(({ product, store }) => <div key={`${store.id}-${product.id}`} className="w-[185px] shrink-0 sm:w-[215px]"><CardProdutoLoja compact product={product} storeId={store.id} storeBadge={{ name: store.name, imageUrl: store.stickerUrl || store.logoUrl }} /></div>)}
                  </div>
                </div>
              ) : <p className="rounded-3xl bg-white/60 py-8 text-center text-black/55">{search.trim() ? `Nenhum produto de ${category} corresponde à busca.` : `Ainda não há produtos cadastrados em ${category}.`}</p>}
            </section>;
          })}
        </div>

        <section id="todos-produtos" className="mt-14 scroll-mt-6 sm:mt-20">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-3xl font-medium sm:text-[42px]">Todos os produtos</h2>
            {products !== null && <p className="text-sm text-black/55">{searchedProducts.length} encontrados</p>}
          </div>
          {loadError && <p role="status" className="mt-3 text-sm text-amber-800">Alguns produtos podem não ter sido carregados.</p>}
          {products === null ? <p role="status" className="py-16 text-center text-black/55">Carregando produtos...</p> : pageProducts.length ? <>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5 lg:gap-6">
              {pageProducts.map(({ product, store }) => <CardProdutoLoja key={`${store.id}-${product.id}`} compact product={product} storeId={store.id} storeBadge={{ name: store.name, imageUrl: store.stickerUrl || store.logoUrl }} />)}
            </div>
            {pageCount > 1 && <nav aria-label="Paginação de produtos" className="mt-10 flex items-center justify-center gap-3 sm:gap-5">
              <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage === 1} aria-label="Página anterior" className="p-2 disabled:opacity-30"><ChevronLeft className="h-7 w-7" /></button>
              {pageNumbers.map((number) => <button key={number} type="button" onClick={() => setPage(number)} aria-current={currentPage === number ? 'page' : undefined} className={`w-8 text-2xl ${currentPage === number ? 'font-semibold' : 'font-light'}`}>{number}</button>)}
              <button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={currentPage === pageCount} aria-label="Próxima página" className="p-2 disabled:opacity-30"><ChevronRight className="h-7 w-7" /></button>
            </nav>}
          </> : <p className="py-16 text-center text-black/55">{products.length ? 'Nenhum produto corresponde à busca.' : 'Ainda não há produtos cadastrados.'}</p>}
        </section>
      </section>
    </main>
  );
}
