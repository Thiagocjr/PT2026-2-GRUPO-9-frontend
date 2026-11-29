'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSessaoLoja } from '@/src/hooks/useSessaoLoja';
import { logoutUser } from '@/src/services/authService';
import { listarLojas, listarProdutosDaLoja } from '@/src/services/lojasService';
import type { LojaResumo, ProdutoLoja } from '@/src/types/loja';
import CardProdutoLoja from './lojas/CardProdutoLoja';
import CardLojaCatalogo from './lojas/CardLojaCatalogo';
import FiltroCategoriaLojas from './lojas/FiltroCategoriaLojas';
import { categoriasFiltroLojas, normalizarCategoriaLoja, normalizarTextoLoja } from '@/src/utils/categoriasLoja';
import {
  Search,
  ShoppingBag,
  Store,
  ShoppingBasket,
  Pill,
  Sparkles,
  Shirt,
  Laptop,
  Gamepad2,
  Blocks,
  House,
  User,
  LogOut,
  type LucideIcon,
} from 'lucide-react';

type Categoria = { nome: string; slug: string; icone: LucideIcon };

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

const categoriasDosMenus = [
  { nome: 'Mercado', slug: 'mercado' },
  { nome: 'Beleza', slug: 'beleza' },
  { nome: 'Moda', slug: 'moda' },
  { nome: 'Farmácia', slug: 'farmacia' },
  { nome: 'Eletrônicos', slug: 'eletronicos' },
  { nome: 'Jogos', slug: 'jogos' },
  { nome: 'Brinquedos', slug: 'brinquedos' },
  { nome: 'Casa', slug: 'casa' },
];

type ProdutoDaLoja = { product: ProdutoLoja; store: LojaResumo };

export default function HomeStock() {
  const router = useRouter();
  const session = useSessaoLoja();
  const logado = session.authenticated;
  const home = '/home';
  const [busca, setBusca] = useState('');
  const [stores, setStores] = useState<LojaResumo[] | null>(null);
  const [storeError, setStoreError] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [products, setProducts] = useState<ProdutoDaLoja[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState(false);

  useEffect(() => {
    let active = true;
    listarLojas()
      .then(async (items) => {
        if (!active) return;
        setStores(items);
        const results = await Promise.allSettled(items.map(async (store) => {
          const storeProducts = await listarProdutosDaLoja(store.id);
          return storeProducts.map((product) => ({ product, store }));
        }));
        if (!active) return;
        setProducts(results.flatMap((result) => result.status === 'fulfilled' ? result.value : []));
        setProductsError(results.some((result) => result.status === 'rejected'));
      })
      .catch(() => { if (active) setStoreError(true); })
      .finally(() => { if (active) setProductsLoading(false); });
    return () => { active = false; };
  }, []);

  const storeCategories = useMemo(() => {
    const fromStores = (stores ?? []).map((store) => store.categoryName).filter(Boolean);
    return categoriasFiltroLojas(fromStores);
  }, [stores]);

  const searchedProducts = useMemo(() => {
    const searchTerm = normalizarTextoLoja(busca.trim());
    return products.filter(({ product }) => !searchTerm || normalizarTextoLoja(product.name).includes(searchTerm));
  }, [products, busca]);

  const filteredStores = useMemo(() => {
    const searchTerm = normalizarTextoLoja(busca.trim());
    return (stores ?? []).filter((store) => {
      const matchesSearch = !searchTerm || normalizarTextoLoja(store.name).includes(searchTerm);
      const matchesCategory = !categoryFilter || normalizarCategoriaLoja(store.categoryName) === normalizarCategoriaLoja(categoryFilter);
      return matchesSearch && matchesCategory;
    });
  }, [stores, busca, categoryFilter]);

  function handleSair() {
    logoutUser();
    router.replace('/login');
  }

  function handleBusca(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
  }

  return (
    <main className="min-h-screen w-full bg-[#F6F3E4]">
      <section className="w-full bg-black text-white">
        <div className="mx-auto w-full max-w-[1450px] px-4 sm:px-6 lg:px-14">
          <header className="flex items-center justify-between py-5">
            <Link href={home}>
              <Image
                src="/LOGO-Stock.io.png"
                alt="Logo Stock.io"
                width={443}
                height={88}
                priority
                className="block h-auto w-[120px] object-contain sm:w-[150px] lg:w-[165px]"
              />
            </Link>

            <nav className="flex items-center gap-4 sm:gap-6">
              <Link href="/produtos" aria-label="Produtos" className="hover:text-[#9a5cff]">
                <ShoppingBag className="h-5 w-5 sm:h-6 sm:w-6" />
              </Link>
              <Link href="/lojas" aria-label="Lojas" className="hover:text-[#9a5cff]">
                <Store className="h-5 w-5 sm:h-6 sm:w-6" />
              </Link>
              {logado ? (
                <>
                  <Link href={session.userId ? `/perfil/${session.userId}` : '/login'} aria-label="Perfil" className="hover:text-[#9a5cff]">
                    <User className="h-5 w-5 sm:h-6 sm:w-6" />
                  </Link>
                  <button
                    type="button"
                    onClick={handleSair}
                    aria-label="Sair"
                    className="hover:text-[#9a5cff]"
                  >
                    <LogOut className="h-5 w-5 sm:h-6 sm:w-6" />
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="text-xs font-semibold tracking-wide hover:text-[#9a5cff] sm:text-sm"
                  >
                    LOGIN
                  </Link>
                  <Link
                    href="/cadastro"
                    className="rounded-full bg-purple-600 px-5 py-1.5 text-xs font-bold transition hover:bg-purple-700 sm:px-10 sm:text-sm"
                  >
                    CADASTRE-SE
                  </Link>
                </>
              )}
            </nav>
          </header>
          <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-2">
            <h1 className="self-center pb-4 pt-8 text-3xl font-extrabold leading-tight sm:text-4xl md:pt-0 lg:text-5xl">
              Do CAOS à organização,
              <br />
              em alguns cliques
            </h1>

            <div className="flex justify-center md:justify-end">
              <div className="relative h-[255px] w-[340px] overflow-hidden sm:h-[315px] sm:w-[420px] lg:h-[375px] lg:w-[500px]">
                <Image
                  src="/StockLee-Hero.png"
                  alt="StockLee - Mascote da Stock.io"
                  width={1650}
                  height={2240}
                  priority
                  className="absolute left-0 top-0 block h-auto w-full"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1450px] px-4 pb-16 sm:px-6 lg:px-14">
        <form onSubmit={handleBusca} className="flex justify-center pt-6 md:justify-end">
          <div className="relative w-full max-w-[470px]">
            <input
              type="text"
              placeholder="Procurar por..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="h-10 w-full rounded-full bg-white px-6 pr-12 text-sm text-black shadow-sm outline-none placeholder:text-[#B9A7F5] focus:ring-2 focus:ring-[#7B2FF7]"
            />
            <button
              type="submit"
              aria-label="Buscar"
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[#B9A7F5] hover:text-purple-600"
            >
              <Search className="h-4 w-4" />
            </button>
          </div>
        </form>

        <section className="mt-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-extrabold text-black sm:text-2xl">Categoria</h2>
            <Link href={logado ? '/ver_mais_logado' : '/ver_mais_visitante'} aria-label="Ver mais: todos os produtos" className="shrink-0 text-xs font-semibold text-purple-600 hover:text-purple-800">ver mais</Link>
          </div>

          <div className="-mx-1 mt-3 flex gap-4 overflow-x-auto px-1 py-2 sm:gap-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {categorias.map(({ nome, slug, icone: Icone }) => {
              return (
                <Link
                  key={nome}
                  href={`${home}/categoria/${slug}`}
                  className="flex h-[80px] w-[80px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-[22px] bg-white text-[11px] font-medium text-black shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:h-[84px] sm:w-[84px]"
                >
                  <Icone className="h-6 w-6 text-purple-600" strokeWidth={1.8} />
                  {nome}
                </Link>
              );
            })}
          </div>
        </section>

        <div className="mt-8 space-y-10 sm:space-y-12">
          {productsError && <p role="status" className="text-sm text-amber-800">Alguns produtos não puderam ser carregados.</p>}
          {categoriasDosMenus.map(({ nome, slug }) => {
            const categoryProducts = searchedProducts.filter(({ store }) => normalizarCategoriaLoja(store.categoryName) === normalizarCategoriaLoja(nome));
            return (
              <section key={slug} aria-labelledby={`produtos-${slug}`}>
                <div className="flex items-baseline justify-between gap-4">
                  <h2 id={`produtos-${slug}`} className="text-xl font-extrabold text-black sm:text-2xl">
                    Produtos<span className="ml-1 text-[10px] font-medium text-purple-600"> em {nome}</span>
                  </h2>
                  <Link href={`${home}/categoria/${slug}`} className="shrink-0 text-xs font-semibold text-purple-600 hover:text-purple-800">ver mais</Link>
                </div>

                {productsLoading ? <p role="status" className="mt-5 py-12 text-center text-sm text-black/55">Carregando produtos...</p> : storeError || (productsError && products.length === 0) ? <p role="alert" className="mt-5 py-12 text-center text-sm text-red-700">Não foi possível carregar os produtos desta categoria.</p> : categoryProducts.length > 0 ? (
                  <div className="-mx-4 mt-5 overflow-x-auto px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <div className="flex w-max gap-5 sm:gap-8">
                      {categoryProducts.map(({ product, store }) => <div key={`${store.id}-${product.id}`} className="w-[185px] shrink-0 sm:w-[215px]">
                        <CardProdutoLoja compact product={product} storeId={store.id} storeBadge={{ name: store.name, imageUrl: store.stickerUrl || store.logoUrl }} />
                      </div>)}
                    </div>
                  </div>
                ) : <p className="mt-5 py-8 text-center text-sm text-gray-500">{busca.trim() ? 'Nenhum produto encontrado nesta categoria.' : 'Ainda não há produtos nesta categoria.'}</p>}
              </section>
            );
          })}

          <section className="pt-2">
            <div className="grid gap-4 sm:grid-cols-[1fr_minmax(260px,40%)_auto] sm:items-center">
              <h2 className="text-3xl font-extrabold text-black sm:text-[36px]">Lojas</h2>
              <FiltroCategoriaLojas categories={storeCategories} value={categoryFilter} onChange={setCategoryFilter} />
              <Link href="/lojas" className="justify-self-end text-sm font-semibold text-purple-600 hover:text-purple-800">ver mais</Link>
            </div>

            {stores === null && !storeError && <p role="status" className="py-16 text-center text-black/55">Carregando lojas...</p>}
            {storeError && <p role="alert" className="py-16 text-center text-black/65">Não foi possível carregar as lojas.</p>}
            {stores !== null && !storeError && (filteredStores.length === 0 ? <p className="py-16 text-center text-black/55">Nenhuma loja encontrada para este filtro.</p> : (
              <div className="-mx-4 mt-8 overflow-x-auto px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <div className="flex w-max gap-7 sm:gap-10">
                  {filteredStores.map((store) => <div key={store.id} className="w-[145px] shrink-0 text-center sm:w-[180px]"><CardLojaCatalogo store={store} /></div>)}
                </div>
              </div>
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}
