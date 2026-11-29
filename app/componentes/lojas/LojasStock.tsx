'use client';

import { useEffect, useMemo, useState } from 'react';
import { Blocks, House, Laptop, Pill, Search, Shirt, ShoppingBasket, Sparkles, Gamepad2, type LucideIcon } from 'lucide-react';
import Header from '../Header';
import { useSessaoLoja } from '@/src/hooks/useSessaoLoja';
import { listarLojas } from '@/src/services/lojasService';
import type { LojaResumo } from '@/src/types/loja';
import CardLojaCatalogo from './CardLojaCatalogo';
import FiltroCategoriaLojas from './FiltroCategoriaLojas';
import { CATEGORIAS_DO_DESIGN, categoriasFiltroLojas, normalizarCategoriaLoja, normalizarTextoLoja } from '@/src/utils/categoriasLoja';

const PAGE_SIZE = 15;
const ICONES_CATEGORIA: Record<string, LucideIcon> = {
  mercado: ShoppingBasket,
  farmacia: Pill,
  beleza: Sparkles,
  moda: Shirt,
  eletronico: Laptop,
  jogo: Gamepad2,
  brinquedo: Blocks,
  casa: House,
};

export default function LojasStock() {
  const session = useSessaoLoja();
  const [stores, setStores] = useState<LojaResumo[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    listarLojas()
      .then((items) => { if (active) setStores(items); })
      .catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, []);

  const categories = useMemo(() => {
    const fromStores = (stores ?? []).map((store) => store.categoryName).filter(Boolean);
    return categoriasFiltroLojas(fromStores);
  }, [stores]);

  const filteredStores = useMemo(() => {
    const searchTerm = normalizarTextoLoja(search.trim());
    return (stores ?? []).filter((store) => {
      const matchesSearch = !searchTerm || normalizarTextoLoja(store.name).includes(searchTerm);
      const matchesCategory = !category || normalizarCategoriaLoja(store.categoryName) === normalizarCategoriaLoja(category);
      return matchesSearch && matchesCategory;
    });
  }, [stores, search, category]);

  const pageCount = Math.ceil(filteredStores.length / PAGE_SIZE);
  const visibleStores = filteredStores.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function changeSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function changeCategory(value: string) {
    setCategory(value);
    setPage(1);
  }

  return (
    <main className="min-h-screen bg-black text-white">
      <Header variant={session.authenticated ? 'authenticated' : 'guest'} profileHref={session.userId ? `/perfil/${session.userId}` : '/login'} activeItem="stores" />
      <section className="bg-black pb-12 pt-20 sm:pb-14 sm:pt-24">
        <div className="mx-auto max-w-[1500px] px-5 sm:px-8 lg:px-[7.5%]">
          <h1 className="mb-10 text-[32px] font-medium sm:mb-12 sm:text-[42px]">Categoria</h1>
          <nav aria-label="Categorias de lojas" className="-mx-5 flex gap-6 overflow-x-auto px-5 pb-1 sm:mx-0 sm:justify-between sm:gap-5 sm:overflow-visible sm:px-0">
            {CATEGORIAS_DO_DESIGN.map((item) => {
              const Icon = ICONES_CATEGORIA[normalizarCategoriaLoja(item)];
              return <button key={item} type="button" onClick={() => changeCategory(category === item ? '' : item)} aria-pressed={normalizarCategoriaLoja(category) === normalizarCategoriaLoja(item)} className={`flex h-[120px] w-[120px] shrink-0 flex-col items-center justify-center gap-2 rounded-[34px] bg-white text-black transition sm:h-[144px] sm:w-[144px] ${normalizarCategoriaLoja(category) === normalizarCategoriaLoja(item) ? 'ring-4 ring-[#6a38f3]' : ''}`}>
              <span aria-hidden="true" className="grid h-12 w-12 place-items-center text-[#6a38f3]"><Icon className="h-10 w-10" strokeWidth={1.5} /></span>
              <span className="text-base leading-tight sm:text-xl">{item}</span>
            </button>;
            })}
          </nav>
        </div>
      </section>

      <section className="min-h-[560px] bg-[#f6f3e4] py-8 text-black sm:py-10">
        <div className="mx-auto max-w-[1500px] px-5 sm:px-8 lg:px-[7.5%]">
          <div className="grid gap-6 sm:grid-cols-[1fr_minmax(300px,45%)] sm:items-end">
            <h2 className="text-[32px] font-medium sm:row-span-2 sm:self-center sm:text-[42px]">Lojas</h2>
            <label className="relative block">
              <span className="sr-only">Procurar loja</span>
              <input value={search} onChange={(event) => changeSearch(event.target.value)} placeholder="Procurar por..." className="h-[50px] w-full rounded-full bg-white pl-8 pr-14 text-lg font-light text-black outline-none placeholder:text-[#b49aff] focus-visible:ring-2 focus-visible:ring-[#6a38f3]" />
              <Search aria-hidden="true" className="absolute right-5 top-1/2 h-6 w-6 -translate-y-1/2 text-[#a68aff]" strokeWidth={1.4} />
            </label>
            <FiltroCategoriaLojas categories={categories} value={category} onChange={changeCategory} />
          </div>

          {stores === null && !loadError && <p role="status" className="py-24 text-center text-lg text-black/60">Carregando lojas...</p>}
          {loadError && <div className="py-24 text-center"><p role="alert" className="text-lg">Não foi possível carregar as lojas.</p><button type="button" onClick={() => { setStores(null); setLoadError(false); listarLojas().then(setStores).catch(() => setLoadError(true)); }} className="mt-3 text-[#6a38f3] hover:underline">Tentar novamente</button></div>}
          {stores !== null && !loadError && (filteredStores.length === 0 ? <p className="py-24 text-center text-lg text-black/60">Nenhuma loja encontrada.</p> : <>
            <div className="mt-14 grid grid-cols-2 gap-x-5 gap-y-12 sm:grid-cols-3 sm:gap-x-8 lg:grid-cols-5 lg:gap-x-12 lg:gap-y-[78px]">
              {visibleStores.map((store) => <CardLojaCatalogo key={store.id} store={store} />)}
            </div>
            {pageCount > 1 && <nav aria-label="Paginação de lojas" className="mt-16 flex items-center justify-center gap-5 text-2xl sm:gap-8 sm:text-[38px]">
              <button type="button" disabled={page === 1} onClick={() => setPage((current) => current - 1)} aria-label="Página anterior" className="disabled:opacity-35">‹</button>
              {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => <button key={number} type="button" aria-current={page === number ? 'page' : undefined} onClick={() => setPage(number)} className={page === number ? 'font-medium' : 'font-light'}>{number}</button>)}
              <button type="button" disabled={page === pageCount} onClick={() => setPage((current) => current + 1)} aria-label="Próxima página" className="disabled:opacity-35">›</button>
            </nav>}
          </>)}
        </div>
      </section>
    </main>
  );
}
