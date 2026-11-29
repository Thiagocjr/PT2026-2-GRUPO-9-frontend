'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronDown, ImagePlus, Minus, Plus, X } from 'lucide-react';
import { listarCategoriasDoProduto } from '@/src/services/categoriasService';
import { deletarProduto, editarProduto, type EditarProdutoDto, type SlotImagemProduto } from '@/src/services/produtosService';
import type { CategoriaLojaOpcao } from '@/src/types/categoria';
import type { ProdutoLoja } from '@/src/types/loja';
import { formatPrice } from './lojas/CardProdutoLoja';

type Slot =
  | { tipo: 'existente'; id: number; preview: string }
  | { tipo: 'nova'; arquivo: File; preview: string }
  | null;

const TOTAL_FOTOS = 4; // 1 principal + 3 extras
const TIPOS_IMAGEM = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_TAMANHO_IMAGEM = 5 * 1024 * 1024;
const PRECO_MAXIMO = 999_999.99;

function formatarPreco(valor: number) {
  return `R$${valor.toFixed(2).replace('.', ',')}`;
}

function paraNumero(texto: string) {
  const n = parseFloat(texto.replace(/[^\d,]/g, '').replace(',', '.'));
  return Number.isNaN(n) ? 0 : Math.round(n * 100) / 100;
}

function precoInicial(price: ProdutoLoja['price']) {
  // formatPrice devolve "R$ 4,70"; reaproveita o parser do campo.
  return paraNumero(formatPrice(price));
}

function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

function mensagemErro(error: unknown, padrao: string) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const message = (error as { response?: { data?: { message?: string | string[] } } }).response?.data?.message;
    if (Array.isArray(message)) return message.join(' ');
    if (message) return message;
  }
  return padrao;
}

function SlotFoto({
  foto,
  grande = false,
  rotulo,
  desabilitado,
  onEscolher,
  onRemover,
}: {
  foto: Slot;
  grande?: boolean;
  rotulo: string;
  desabilitado: boolean;
  onEscolher: (arquivo: File) => void;
  onRemover: () => void;
}) {
  const [erro, setErro] = useState(false);

  return (
    <div className="relative">
      <label
        className={`relative flex cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border-2 border-dashed border-purple-500 bg-purple-50/60 text-purple-600 transition hover:bg-purple-100/60 focus-within:ring-2 focus-within:ring-purple-600 ${
          grande ? 'h-[110px]' : 'h-[64px]'
        } ${desabilitado ? 'pointer-events-none opacity-60' : ''}`}
      >
        <input
          type="file"
          accept={TIPOS_IMAGEM.join(',')}
          className="sr-only"
          aria-label={foto ? `Trocar ${rotulo.toLowerCase()}` : rotulo}
          disabled={desabilitado}
          onChange={(e) => {
            const arquivo = e.target.files?.[0];
            if (arquivo) {
              setErro(false);
              onEscolher(arquivo);
            }
            e.target.value = '';
          }}
        />
        {foto && !erro ? (
          <Image
            src={foto.preview}
            alt={foto.tipo === 'nova' ? `${rotulo}: ${foto.arquivo.name}` : rotulo}
            fill
            unoptimized
            onError={() => setErro(true)}
            className="object-cover"
          />
        ) : (
          <>
            <ImagePlus className={grande ? 'h-8 w-8' : 'h-6 w-6'} strokeWidth={1.8} aria-hidden="true" />
            {grande && <span className="text-[10px] text-black">Anexe as fotos do seu produto</span>}
          </>
        )}
      </label>

      {foto && (
        <button
          type="button"
          onClick={onRemover}
          disabled={desabilitado}
          aria-label={`Remover ${rotulo.toLowerCase()}`}
          className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black disabled:opacity-40"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export default function ModalEditarProduto({
  produto,
  storeCategoryId,
  onFechar,
  onSalvo,
  onDeletado,
}: {
  produto: ProdutoLoja;
  storeCategoryId: number;
  onFechar: () => void;
  onSalvo: () => void;
  onDeletado: () => void;
}) {
  const idTitulo = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  const [slots, setSlots] = useState<Slot[]>(() => {
    const imagens = [...produto.images].sort((a, b) => a.order - b.order || a.id - b.id);
    return Array.from({ length: TOTAL_FOTOS }, (_, i) =>
      imagens[i] ? { tipo: 'existente' as const, id: imagens[i].id, preview: imagens[i].imageUrl } : null,
    );
  });
  const [fotosAlteradas, setFotosAlteradas] = useState(false);
  const [nome, setNome] = useState(produto.name);
  const [categorias, setCategorias] = useState<CategoriaLojaOpcao[] | null>(null);
  const [categoriaId, setCategoriaId] = useState('');
  const [descricao, setDescricao] = useState(produto.description ?? '');
  const [preco, setPreco] = useState(() => formatarPreco(precoInicial(produto.price)));
  const [estoque, setEstoque] = useState(produto.stock);
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  const slotsRef = useRef(slots);
  const enviandoRef = useRef(enviando);
  useEffect(() => { slotsRef.current = slots; }, [slots]);
  useEffect(() => { enviandoRef.current = enviando; }, [enviando]);

  const precoNumero = paraNumero(preco);
  const podeSalvar = nome.trim().length > 0 && precoNumero > 0 && precoNumero <= PRECO_MAXIMO && !enviando;

  // Subcategorias válidas para a loja (o backend exige o id da categoria).
  useEffect(() => {
    let ativo = true;
    listarCategoriasDoProduto(storeCategoryId)
      .then((itens) => {
        if (!ativo) return;
        setCategorias(itens);
        const atual = itens.find((item) => normalizar(item.name) === normalizar(produto.categoryName));
        setCategoriaId(atual ? String(atual.id) : '');
      })
      .catch(() => { if (ativo) setCategorias([]); });
    return () => { ativo = false; };
  }, [storeCategoryId, produto.categoryName]);

  useEffect(() => {
    function aoTeclar(e: KeyboardEvent) {
      if (e.key === 'Escape' && !enviandoRef.current) onFechar();
    }
    document.addEventListener('keydown', aoTeclar);
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focoAnterior = document.activeElement;
    dialogRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.body.style.overflow = overflowAnterior;
      if (focoAnterior instanceof HTMLElement && focoAnterior.isConnected) focoAnterior.focus();
    };
  }, [onFechar]);

  // Revoga as prévias de arquivos locais ao desmontar.
  useEffect(() => () => {
    slotsRef.current.forEach((slot) => { if (slot?.tipo === 'nova') URL.revokeObjectURL(slot.preview); });
  }, []);

  function revogar(slot: Slot) {
    if (slot?.tipo === 'nova') URL.revokeObjectURL(slot.preview);
  }

  function escolherFoto(indice: number, arquivo: File) {
    if (!TIPOS_IMAGEM.includes(arquivo.type)) {
      setErro(`"${arquivo.name}" não é JPEG, PNG ou WebP.`);
      return;
    }
    if (arquivo.size > MAX_TAMANHO_IMAGEM) {
      setErro(`"${arquivo.name}" excede 5 MB.`);
      return;
    }
    setErro('');
    revogar(slots[indice]);
    const preview = URL.createObjectURL(arquivo);
    setSlots(slots.map((s, i) => (i === indice ? { tipo: 'nova', arquivo, preview } : s)));
    setFotosAlteradas(true);
  }

  function removerFoto(indice: number) {
    revogar(slots[indice]);
    setSlots(slots.map((s, i) => (i === indice ? null : s)));
    setFotosAlteradas(true);
  }

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!podeSalvar) return;

    const dados: EditarProdutoDto = {
      name: nome.trim(),
      description: descricao.trim(),
      price: precoNumero,
      stock: estoque,
      ...(categoriaId ? { categoryId: Number(categoriaId) } : {}),
    };
    const imagens = fotosAlteradas
      ? slots
          .filter((s): s is NonNullable<Slot> => s !== null)
          .map<SlotImagemProduto>((s) => (s.tipo === 'existente' ? { tipo: 'existente', id: s.id } : { tipo: 'nova', arquivo: s.arquivo }))
      : undefined;

    setEnviando(true);
    setErro('');
    try {
      await editarProduto(produto.id, dados, imagens);
      onSalvo();
    } catch (error) {
      setErro(mensagemErro(error, 'Não foi possível salvar o produto. Tente novamente.'));
    } finally {
      setEnviando(false);
    }
  }

  async function deletar() {
    if (!confirmando) {
      setConfirmando(true);
      return;
    }
    setEnviando(true);
    setErro('');
    try {
      await deletarProduto(produto.id);
      onDeletado();
    } catch (error) {
      setErro(mensagemErro(error, 'Não foi possível deletar o produto. Tente novamente.'));
      setConfirmando(false);
      setEnviando(false);
    }
  }

  const campo =
    'w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-black outline-none placeholder:text-gray-400 focus:border-purple-600 focus:ring-1 focus:ring-purple-600 disabled:opacity-60';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !enviando) onFechar();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        tabIndex={-1}
        className="relative max-h-[92vh] w-full max-w-[420px] overflow-y-auto rounded-[24px] bg-white p-5 shadow-xl outline-none sm:p-6"
      >
        <button
          type="button"
          onClick={onFechar}
          disabled={enviando}
          aria-label="Fechar"
          className="absolute right-4 top-4 text-black transition hover:text-purple-600 disabled:opacity-40"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <h2 id={idTitulo} className="text-center text-lg font-semibold text-black">
          Editar Produto
        </h2>

        <form onSubmit={enviar} className="mt-4 space-y-3">
          <SlotFoto
            grande
            rotulo="Foto principal"
            foto={slots[0]}
            desabilitado={enviando}
            onEscolher={(a) => escolherFoto(0, a)}
            onRemover={() => removerFoto(0)}
          />

          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <SlotFoto
                key={i}
                rotulo={`Foto ${i + 1}`}
                foto={slots[i]}
                desabilitado={enviando}
                onEscolher={(a) => escolherFoto(i, a)}
                onRemover={() => removerFoto(i)}
              />
            ))}
          </div>

          <input
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            aria-label="Nome do produto"
            placeholder="Nome do produto"
            required
            maxLength={120}
            disabled={enviando}
            className={campo}
          />

          <div className="relative">
            <select
              value={categoriaId}
              onChange={(e) => setCategoriaId(e.target.value)}
              aria-label="Categoria"
              disabled={enviando || categorias === null}
              className={`${campo} appearance-none pr-9`}
            >
              {categorias === null && <option value="">Carregando categorias...</option>}
              {categorias !== null && categoriaId === '' && <option value="">{produto.categoryName || 'Categoria'}</option>}
              {categorias?.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-600" />
          </div>

          <textarea
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            aria-label="Descrição"
            placeholder="Descrição do produto"
            rows={4}
            disabled={enviando}
            className={`${campo} resize-none`}
          />

          <input
            type="text"
            inputMode="decimal"
            value={preco}
            onChange={(e) => setPreco(e.target.value)}
            onBlur={() => precoNumero > 0 && setPreco(formatarPreco(precoNumero))}
            aria-label="Preço"
            placeholder="R$0,00"
            disabled={enviando}
            className={campo}
          />

          <button
            type="button"
            onClick={deletar}
            onBlur={() => setConfirmando(false)}
            disabled={enviando}
            className="w-full rounded-xl bg-red-500 py-2 text-xs font-bold tracking-wide text-white transition hover:bg-red-600 disabled:opacity-60"
          >
            {confirmando ? 'CLIQUE DE NOVO PARA CONFIRMAR' : 'DELETAR'}
          </button>

          <div className="flex items-center justify-center gap-5 pt-1">
            <button
              type="button"
              onClick={() => setEstoque((q) => Math.max(0, q - 1))}
              disabled={estoque === 0 || enviando}
              aria-label="Diminuir quantidade"
              className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-purple-600 text-purple-600 transition hover:bg-purple-50 disabled:opacity-40"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <span aria-live="polite" className="min-w-8 text-center text-3xl font-medium text-purple-600">
              {estoque}
            </span>
            <button
              type="button"
              onClick={() => setEstoque((q) => Math.min(999, q + 1))}
              disabled={enviando}
              aria-label="Aumentar quantidade"
              className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-purple-600 text-purple-600 transition hover:bg-purple-50 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {erro && <p role="alert" className="text-center text-xs text-red-700">{erro}</p>}

          <div className="flex justify-center pt-1">
            <button
              type="submit"
              disabled={!podeSalvar}
              className="rounded-full bg-purple-600 px-12 py-1.5 text-xs font-bold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {enviando ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
