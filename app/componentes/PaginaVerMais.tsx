'use client';

import { useEffect, useMemo, useState } from 'react';
import Header from './Header';
import CardProdutoReservado from './CardProdutoReservado';
import CardProdutoLoja from './lojas/CardProdutoLoja';
import { categorias } from '../dados/categorias';
import { useSessaoLoja } from '@/src/hooks/useSessaoLoja';
import { listarLojas, listarProdutosDaLoja } from '@/src/services/lojasService';
import type { LojaResumo, ProdutoLoja } from '@/src/types/loja';
import { normalizarCategoriaLoja } from '@/src/utils/categoriasLoja';

const ESPACOS_RESERVADOS = 10;

type ProdutoDaLoja = { product: ProdutoLoja; store: LojaResumo };

export default function PaginaVerMais({
  categoria,
  logado = false,
}: {
  categoria?: string; // slug da categoria, ex: 'mercado'
  logado?: boolean;
}) {
  const session = useSessaoLoja();
  const slugInicial = categoria && categorias.some((c) => c.slug === categoria) ? categoria : '';
  const [categoriaAtiva, setCategoriaAtiva] = useState(slugInicial);
  const [produtos, setProdutos] = useState<ProdutoDaLoja[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  // Todos os produtos do site, pelas rotas públicas GET /stores e GET /stores/:storeId/products.
  useEffect(() => {
    let ativo = true;
    listarLojas()
      .then(async (lojas) => {
        const resultados = await Promise.allSettled(lojas.map(async (store) => {
          const produtosDaLoja = await listarProdutosDaLoja(store.id);
          return produtosDaLoja.map((product) => ({ product, store }));
        }));
        if (!ativo) return;
        setProdutos(resultados.flatMap((r) => r.status === 'fulfilled' ? r.value : []));
        if (resultados.length && resultados.every((r) => r.status === 'rejected')) setErro('Não foi possível carregar os produtos.');
        else if (resultados.some((r) => r.status === 'rejected')) setErro('Alguns produtos não puderam ser carregados.');
      })
      .catch(() => { if (ativo) setErro('Não foi possível carregar os produtos.'); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, []);

  const nomeCategoria = categorias.find((c) => c.slug === categoriaAtiva)?.nome;

  const produtosFiltrados = useMemo(() => (
    nomeCategoria
      ? produtos.filter(({ store }) => normalizarCategoriaLoja(store.categoryName) === normalizarCategoriaLoja(nomeCategoria))
      : produtos
  ), [produtos, nomeCategoria]);

  return (
    <main className="min-h-screen w-full bg-[#F6F3E4]">
      <Header
        variant={logado ? 'authenticated' : 'guest'}
        profileHref={session.userId ? `/perfil/${session.userId}` : '/login'}
        activeItem="products"
      />

      <div className="mx-auto w-full max-w-[1450px] px-4 pb-16 pt-8 sm:px-6 lg:px-14">
        <h1 className="text-xl font-extrabold text-black sm:text-2xl">
          Produtos
          {nomeCategoria && (
            <span className="ml-1 text-[10px] font-medium text-purple-600">
              em {nomeCategoria}
            </span>
          )}
        </h1>

        <div role="group" aria-label="Filtrar por categoria" className="-mx-1 mt-4 flex gap-3 overflow-x-auto px-1 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-wrap lg:overflow-visible">
          <button
            type="button"
            onClick={() => setCategoriaAtiva('')}
            aria-pressed={categoriaAtiva === ''}
            className={`h-10 shrink-0 rounded-full px-7 text-sm shadow-sm transition ${categoriaAtiva === '' ? 'bg-[#6a38f3] text-white' : 'bg-white text-[#B9A7F5] hover:text-purple-600'}`}
          >
            Todas
          </button>
          {categorias.map((c) => {
            const ativa = categoriaAtiva === c.slug;
            return (
              <button
                key={c.slug}
                type="button"
                onClick={() => setCategoriaAtiva(ativa ? '' : c.slug)}
                aria-pressed={ativa}
                className={`h-10 shrink-0 rounded-full px-7 text-sm shadow-sm transition ${ativa ? 'bg-[#6a38f3] text-white' : 'bg-white text-[#B9A7F5] hover:text-purple-600'}`}
              >
                {c.nome}
              </button>
            );
          })}
        </div>

        {erro && <p role="status" className="mt-4 text-center text-sm text-red-700">{erro}</p>}

        {carregando ? (
          <p role="status" className="py-20 text-center text-sm text-black/60">Carregando produtos...</p>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {produtosFiltrados.length > 0
              ? produtosFiltrados.map(({ product, store }) => (
                  <div key={`${store.id}-${product.id}`} className="min-w-0">
                    <CardProdutoLoja
                      compact
                      product={product}
                      storeId={store.id}
                      storeBadge={{ name: store.name, imageUrl: store.stickerUrl || store.logoUrl }}
                    />
                  </div>
                ))
              : Array.from({ length: ESPACOS_RESERVADOS }, (_, i) => (
                  <CardProdutoReservado key={i} />
                ))}
          </div>
        )}

        {!carregando && produtosFiltrados.length === 0 && (
          <p className="mt-6 text-center text-sm text-gray-500">
            {nomeCategoria
              ? `Ainda não há produtos em ${nomeCategoria}.`
              : 'Os produtos cadastrados pelas lojas vão aparecer aqui.'}
          </p>
        )}
      </div>
    </main>
  );
}
