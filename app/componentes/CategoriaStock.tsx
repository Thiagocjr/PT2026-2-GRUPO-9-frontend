'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronDown, ChevronLeft, ChevronRight, LogOut, Search, ShoppingBag, Store, User } from 'lucide-react';
import { useSessaoLoja } from '@/src/hooks/useSessaoLoja';
import { logoutUser } from '@/src/services/authService';
import { listarLojas, listarProdutosDaLoja } from '@/src/services/lojasService';
import type { LojaResumo, ProdutoLoja } from '@/src/types/loja';
import { normalizarTextoLoja } from '@/src/utils/categoriasLoja';
import CardProdutoLoja from './lojas/CardProdutoLoja';
import CardLojaCatalogo from './lojas/CardLojaCatalogo';

type Props = {
  categoria: string;
  titulo: [string, string];
  mascote: string;
  filtros: string[];
  itensPorPagina?: number;
};

type Ordem = 'padrao' | 'preco' | 'avaliacao' | 'recente';
type ItemProduto = { product: ProdutoLoja; store: LojaResumo };

function mesmaCategoria(a: string, b: string) {
  return normalizarTextoLoja(a).trim().replace(/s$/, '') === normalizarTextoLoja(b).trim().replace(/s$/, '');
}

function dataProduto(item: ItemProduto) {
  const value = Date.parse(item.product.createdAt);
  return Number.isFinite(value) ? value : 0;
}

function precoNumerico(price: ProdutoLoja['price']) {
  if (typeof price === 'number') return Number.isFinite(price) ? price : 0;
  if (typeof price === 'string') {
    const normalized = price.trim().replace(/[^\d,.-]/g, '');
    const value = Number(normalized.includes(',') ? normalized.replace(/\./g, '').replace(',', '.') : normalized);
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof price === 'object' && price !== null) {
    if (typeof price.toNumber === 'function') return price.toNumber();
    if (Array.isArray(price.d) && typeof price.e === 'number' && Number.isInteger(price.e) && (price.s === 1 || price.s === -1)) {
      const digits = price.d.map((part, index) => index === 0 ? String(part) : String(part).padStart(7, '0')).join('');
      const point = price.e + 1;
      const magnitude = point <= 0 ? `0.${'0'.repeat(-point)}${digits}` : point >= digits.length ? `${digits}${'0'.repeat(point - digits.length)}` : `${digits.slice(0, point)}.${digits.slice(point)}`;
      const value = Number(price.s === -1 ? `-${magnitude}` : magnitude);
      return Number.isFinite(value) ? value : 0;
    }
  }
  return 0;
}

function Carousel<T>({
  title,
  items,
  renderItem,
  emptyMessage,
  dark = false,
  href,
}: {
  title: string;
  items: T[];
  renderItem: (item: T) => ReactNode;
  emptyMessage: string;
  dark?: boolean;
  href?: string;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const move = (direction: -1 | 1) => rail.current?.scrollBy({ left: direction * 620, behavior: 'smooth' });

  return (
    <section className={`py-10 sm:py-14 ${dark ? 'bg-black text-[#f6f3e4]' : 'bg-[#f6f3e4] text-black'}`}>
      <div className="mx-auto max-w-[1450px] px-4 sm:px-8 lg:px-14">
        <div className="mb-7 flex items-center justify-between gap-4">
          <h2 className="text-3xl font-semibold sm:text-[40px]">{title}</h2>
          {href && <Link href={href} className="shrink-0 text-sm font-semibold text-[#6a38f3] hover:underline">ver mais</Link>}
          {items.length > 4 && <div className="flex gap-2">
            <button type="button" onClick={() => move(-1)} aria-label={`Rolar ${title} para esquerda`} className="rounded-full p-2 text-[#6a38f3] hover:bg-[#6a38f3]/10"><ChevronLeft /></button>
            <button type="button" onClick={() => move(1)} aria-label={`Rolar ${title} para direita`} className="rounded-full p-2 text-[#6a38f3] hover:bg-[#6a38f3]/10"><ChevronRight /></button>
          </div>}
        </div>
        {items.length ? (
          <div ref={rail} className="flex gap-5 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-8">
            {items.map((item, index) => <div key={index} className="w-[230px] shrink-0 sm:w-[286px]">{renderItem(item)}</div>)}
          </div>
        ) : <p className={`py-6 text-center ${dark ? 'text-white/70' : 'text-black/60'}`}>{emptyMessage}</p>}
      </div>
    </section>
  );
}

export default function CategoriaStock({ categoria, titulo, mascote, filtros, itensPorPagina = 15 }: Props) {
  const router = useRouter();
  const session = useSessaoLoja();
  const [busca, setBusca] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState('');
  const [ordem, setOrdem] = useState<Ordem>('padrao');
  const [pagina, setPagina] = useState(1);
  const [mascoteSrc, setMascoteSrc] = useState(mascote);
  const [lojas, setLojas] = useState<LojaResumo[]>([]);
  const [produtos, setProdutos] = useState<ItemProduto[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const topoGrade = useRef<HTMLDivElement>(null);
  const logado = session.authenticated;

  const carregar = useCallback(async (signal: AbortSignal) => {
    setCarregando(true);
    setErro('');
    try {
      const todasLojas = await listarLojas();
      if (signal.aborted) return;
      const daCategoria = todasLojas.filter((store) => mesmaCategoria(store.categoryName, categoria));
      setLojas(daCategoria);
      const resultados = await Promise.allSettled(daCategoria.map(async (store) => {
        const products = await listarProdutosDaLoja(store.id);
        return products.map((product) => ({ product, store }));
      }));
      if (signal.aborted) return;
      const encontrados = resultados.flatMap((result) => result.status === 'fulfilled' ? result.value : []);
      setProdutos(encontrados);
      if (resultados.length && resultados.every((result) => result.status === 'rejected')) {
        setErro('Não foi possível carregar os produtos desta categoria.');
      } else if (resultados.some((result) => result.status === 'rejected')) {
        setErro('Alguns produtos não puderam ser carregados.');
      }
    } catch {
      if (!signal.aborted) setErro('Não foi possível carregar as lojas desta categoria.');
    } finally {
      if (!signal.aborted) setCarregando(false);
    }
  }, [categoria]);

  useEffect(() => {
    const controller = new AbortController();
    void carregar(controller.signal);
    return () => controller.abort();
  }, [carregar]);

  function handleSair() {
    logoutUser();
    router.replace('/login');
  }

  const filtrados = useMemo(() => {
    const termo = normalizarTextoLoja(busca.trim());
    let result = produtos.filter(({ product }) => {
      const passaSubcategoria = !filtroAtivo || mesmaCategoria(product.categoryName, filtroAtivo);
      const passaBusca = !termo || normalizarTextoLoja(`${product.name} ${product.description || ''} ${product.categoryName}`).includes(termo);
      return passaSubcategoria && passaBusca;
    });
    if (ordem === 'preco') result = [...result].sort((a, b) => precoNumerico(a.product.price) - precoNumerico(b.product.price));
    if (ordem === 'avaliacao') result = [...result].sort((a, b) => (b.product.averageRating ?? -1) - (a.product.averageRating ?? -1));
    if (ordem === 'recente') result = [...result].sort((a, b) => dataProduto(b) - dataProduto(a));
    return result;
  }, [produtos, filtroAtivo, busca, ordem]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / itensPorPagina));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const visiveis = filtrados.slice((paginaAtual - 1) * itensPorPagina, paginaAtual * itensPorPagina);
  const inicio = Math.max(1, Math.min(paginaAtual - 2, totalPaginas - 4));
  const fim = Math.min(totalPaginas, inicio + 4);
  const numeros = Array.from({ length: fim - inicio + 1 }, (_, i) => inicio + i);
  const populares = useMemo(() => [...produtos].filter(({ product }) => product.ratingCount > 0)
    .sort((a, b) => b.product.ratingCount - a.product.ratingCount || (b.product.averageRating ?? 0) - (a.product.averageRating ?? 0)).slice(0, 12), [produtos]);
  const recentes = useMemo(() => [...produtos].sort((a, b) => dataProduto(b) - dataProduto(a)).slice(0, 12), [produtos]);

  function irParaPagina(n: number) {
    setPagina(Math.min(Math.max(1, n), totalPaginas));
    topoGrade.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const renderProduto = (item: ItemProduto) => <CardProdutoLoja product={item.product} storeId={item.store.id} storeBadge={{ name: item.store.name, imageUrl: item.store.stickerUrl || item.store.logoUrl }} />;

  return (
    <main className="min-h-screen w-full bg-[#f6f3e4]">
      <section className="w-full bg-black text-white">
        <div className="mx-auto w-full max-w-[1450px] px-4 sm:px-6 lg:px-14">
          <header className="flex items-center justify-between py-5">
            <Link href="/home" aria-label="Página inicial">
              <Image src="/LOGO-Stock.io.png" alt="Logo Stock.io" width={443} height={88} priority className="block h-auto w-[120px] object-contain sm:w-[150px] lg:w-[165px]" />
            </Link>
            <nav aria-label="Navegação principal" className="flex items-center gap-4 sm:gap-6">
              <Link href="/produtos" aria-label="Produtos" className="hover:text-[#9a5cff]"><ShoppingBag className="h-5 w-5 sm:h-6 sm:w-6" /></Link>
              <Link href="/lojas" aria-label="Lojas" className="hover:text-[#9a5cff]"><Store className="h-5 w-5 sm:h-6 sm:w-6" /></Link>
              {logado ? <>
                <Link href={session.userId ? `/perfil/${session.userId}` : '/login'} aria-label="Perfil" className="hover:text-[#9a5cff]"><User className="h-5 w-5 sm:h-6 sm:w-6" /></Link>
                <button type="button" onClick={handleSair} aria-label="Sair" className="hover:text-[#9a5cff]"><LogOut className="h-5 w-5 sm:h-6 sm:w-6" /></button>
              </> : <>
                <Link href="/login" className="text-xs font-semibold tracking-wide hover:text-[#9a5cff] sm:text-sm">LOGIN</Link>
                <Link href="/cadastro" className="rounded-full bg-purple-600 px-5 py-1.5 text-xs font-bold transition hover:bg-purple-700 sm:px-10 sm:text-sm">CADASTRE-SE</Link>
              </>}
            </nav>
          </header>
          <div className="flex flex-col items-center gap-2 md:flex-row md:items-end md:justify-center md:gap-6">
            <h1 className="self-center pb-4 pt-8 text-center text-3xl font-extrabold leading-tight sm:text-4xl md:pt-0 md:text-right lg:text-5xl xl:text-6xl">{titulo[0]}<br />{titulo[1]}</h1>
            <div className="relative mt-6 h-[320px] w-[210px] shrink-0 overflow-hidden sm:mt-8 sm:h-[400px] sm:w-[255px] lg:mt-10 lg:h-[480px] lg:w-[310px] xl:mt-12 xl:h-[540px] xl:w-[350px]">
              <Image src={mascoteSrc} onError={() => setMascoteSrc('/StockLee-Hero.png')} alt="Mascote da Stock.io" width={0} height={0} priority sizes="(max-width: 640px) 210px, (max-width: 1024px) 255px, 350px" className="absolute left-0 top-0 block h-auto w-full" />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1450px] px-4 pb-12 sm:px-6 lg:px-14">
        <form onSubmit={(event) => event.preventDefault()} className="flex justify-center pt-6 md:justify-end">
          <div className="relative w-full max-w-[560px]">
            <input type="search" placeholder="Procurar por..." value={busca} onChange={(event) => { setBusca(event.target.value); setPagina(1); }} className="h-12 w-full rounded-full bg-white px-6 pr-12 text-base text-black shadow-sm outline-none placeholder:text-[#B9A7F5] focus:ring-2 focus:ring-[#7B2FF7]" />
            <Search aria-hidden="true" className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#B9A7F5]" />
          </div>
        </form>
        <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-3 overflow-x-auto px-1 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-wrap lg:overflow-visible">
            {filtros.map((filtro) => {
              const ativo = filtroAtivo === filtro;
              return <button key={filtro} type="button" onClick={() => { setFiltroAtivo(ativo ? '' : filtro); setPagina(1); }} aria-pressed={ativo} className={`h-10 shrink-0 rounded-full px-7 text-sm shadow-sm transition sm:px-8 ${ativo ? 'bg-[#6a38f3] text-white' : 'bg-white text-[#B9A7F5] hover:text-purple-600'}`}>{filtro}</button>;
            })}
          </div>
          <div className="relative w-full lg:w-[460px]">
            <select value={ordem} onChange={(event) => { setOrdem(event.target.value as Ordem); setPagina(1); }} aria-label="Ordenar produtos" className="h-14 w-full cursor-pointer appearance-none rounded-full bg-white px-7 pr-14 text-2xl text-[#B9A7F5] shadow-sm outline-none focus:ring-2 focus:ring-[#7B2FF7]">
              <option value="padrao">ordenar por</option><option value="preco">Preço</option><option value="avaliacao">Avaliação</option><option value="recente">Mais Recente</option>
            </select>
            <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-5 top-1/2 h-6 w-6 -translate-y-1/2 text-[#B9A7F5]" />
          </div>
        </div>
        <div id="grade-produtos" ref={topoGrade} className="scroll-mt-4" />
        {erro && <p role="status" className="mt-5 text-center text-sm text-red-700">{erro}</p>}
        {carregando ? <p className="py-20 text-center text-black/60" role="status">Carregando produtos...</p> : visiveis.length ? <>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5 lg:gap-5">{visiveis.map((item) => <div key={`${item.store.id}-${item.product.id}`} className="min-w-0">{renderProduto(item)}</div>)}</div>
          <nav aria-label="Paginação dos produtos" className="mt-10 flex items-center justify-center gap-2 text-black sm:gap-4">
            <button type="button" onClick={() => irParaPagina(paginaAtual - 1)} disabled={paginaAtual === 1} aria-label="Página anterior" className="p-2 transition hover:text-purple-600 disabled:opacity-30"><ChevronLeft className="h-7 w-7" strokeWidth={1.5} /></button>
            {numeros.map((n) => <button key={n} type="button" onClick={() => irParaPagina(n)} aria-current={n === paginaAtual ? 'page' : undefined} className={`w-9 text-2xl transition hover:text-purple-600 sm:w-12 sm:text-3xl ${n === paginaAtual ? 'font-bold' : 'font-light'}`}>{n}</button>)}
            <button type="button" onClick={() => irParaPagina(paginaAtual + 1)} disabled={paginaAtual === totalPaginas} aria-label="Próxima página" className="p-2 transition hover:text-purple-600 disabled:opacity-30"><ChevronRight className="h-7 w-7" strokeWidth={1.5} /></button>
          </nav>
        </> : <p className="mt-16 py-10 text-center text-black/60">{produtos.length ? 'Nenhum produto corresponde aos filtros selecionados.' : 'Ainda não há produtos cadastrados nesta categoria.'}</p>}
      </section>

      <Carousel title="Principais Lojas" items={lojas} emptyMessage="Ainda não há lojas cadastradas nesta categoria." dark href="/lojas" renderItem={(store) => <CardLojaCatalogo store={store} />} />
      <Carousel title="Mais populares" items={populares} emptyMessage="Esta categoria ainda não possui produtos avaliados." renderItem={renderProduto} href="#grade-produtos" />
      <Carousel title="Recém adicionados" items={recentes} emptyMessage="Ainda não há produtos cadastrados nesta categoria." renderItem={renderProduto} href="#grade-produtos" />
    </main>
  );
}
