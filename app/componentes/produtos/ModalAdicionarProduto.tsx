'use client';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ImagePlus, Minus, Plus, X } from 'lucide-react';
import Image from 'next/image';
import { League_Spartan } from 'next/font/google';
import { criarProduto } from '@/src/services/produtosService';
import { listarCategoriasDoProduto } from '@/src/services/categoriasService';
import type { CategoriaLojaOpcao } from '@/src/types/categoria';
import type { CriarProdutoDto } from '@/src/types/produto';

type Props = {
  open: boolean;
  storeId: number;
  storeCategoryId: number | null;
  onClose: () => void;
  onCreated?: () => void;
};
type CategoryResult =
  | { storeCategoryId: number; status: 'ready'; items: CategoriaLojaOpcao[] }
  | { storeCategoryId: number; status: 'error'; message: string };

const leagueSpartan = League_Spartan({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'] });
const moedaBRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const agrupadorBR = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const simboloMoeda = moedaBRL.formatToParts(0).find((parte) => parte.type === 'currency')?.value ?? 'R$';
const MAX_PRICE_CENTS = 99_999_999;
const MAX_IMAGENS = 4;
const MAX_TAMANHO_IMAGEM = 5 * 1024 * 1024;
const TIPOS_IMAGEM = ['image/jpeg', 'image/png', 'image/webp'];

type ImagemSelecionada = { id: number; file: File; url: string };

function formatarCentavos(centavos: number) {
  const reais = agrupadorBR.format(Math.floor(centavos / 100));
  const centavosFormatados = String(centavos % 100).padStart(2, '0');
  return `${simboloMoeda}\u00a0${reais},${centavosFormatados}`;
}

function mensagemErro(error: unknown) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { message?: string | string[] } } }).response;
    const message = response?.data?.message;
    if (Array.isArray(message)) return message.join(' ');
    if (message) return message;
  }
  return 'Não foi possível adicionar o produto. Tente novamente.';
}

export default function ModalAdicionarProduto({ open, storeId, storeCategoryId, onClose, onCreated }: Props) {
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [categoryResult, setCategoryResult] = useState<CategoryResult | null>(null);
  const [dropdownAberto, setDropdownAberto] = useState(false);
  const [opcaoAtiva, setOpcaoAtiva] = useState(0);
  const [precoCentavos, setPrecoCentavos] = useState(0);
  const [quantidade, setQuantidade] = useState(0);
  const [quantidadeDigitada, setQuantidadeDigitada] = useState('0');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [imagens, setImagens] = useState<ImagemSelecionada[]>([]);
  const [imagemErro, setImagemErro] = useState('');
  const imagensRef = useRef<ImagemSelecionada[]>([]);
  const proximoIdImagem = useRef(0);
  const inputImagensRef = useRef<HTMLInputElement>(null);
  const areaImagensRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const dropdownTriggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const precoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const root = document.createElement('div');
    root.dataset.modalAdicionarProduto = 'true';
    document.body.appendChild(root);
    const frame = window.requestAnimationFrame(() => setPortalRoot(root));
    return () => {
      window.cancelAnimationFrame(frame);
      root.remove();
    };
  }, []);

  // Mantém referência às prévias para revogá-las caso o componente desmonte.
  useEffect(() => {
    imagensRef.current = imagens;
  }, [imagens]);

  useEffect(() => () => {
    imagensRef.current.forEach((imagem) => URL.revokeObjectURL(imagem.url));
  }, []);

  useEffect(() => {
    if (!open) return;

    const focoAnterior = document.activeElement;
    const overflowAnterior = document.body.style.overflow;
    const elementosInertes = Array.from(document.body.children)
      .filter((elemento): elemento is HTMLElement => elemento instanceof HTMLElement && elemento !== portalRoot)
      .map((elemento) => ({ elemento, inert: elemento.inert, ariaHidden: elemento.getAttribute('aria-hidden') }));

    document.body.style.overflow = 'hidden';
    elementosInertes.forEach(({ elemento }) => {
      elemento.inert = true;
      elemento.setAttribute('aria-hidden', 'true');
    });
    const frame = window.requestAnimationFrame(() => dialogRef.current?.focus());

    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = overflowAnterior;
      elementosInertes.forEach(({ elemento, inert, ariaHidden }) => {
        elemento.inert = inert;
        if (ariaHidden === null) elemento.removeAttribute('aria-hidden');
        else elemento.setAttribute('aria-hidden', ariaHidden);
      });
      if (focoAnterior instanceof HTMLElement && focoAnterior.isConnected) {
        window.requestAnimationFrame(() => focoAnterior.focus());
      }
    };
  }, [open, portalRoot]);

  useEffect(() => {
    if (!open) return;
    if (storeCategoryId === null) return;
    let active = true;
    listarCategoriasDoProduto(storeCategoryId)
      .then((items) => {
        if (!active) return;
        setCategoryResult({ storeCategoryId, status: 'ready', items });
        setCategoryId((current) => {
          if (items.length === 1) return Number(items[0].id);
          return items.some((item) => Number(item.id) === current) ? current : '';
        });
      })
      .catch(() => {
        if (!active) return;
        setCategoryResult({ storeCategoryId, status: 'error', message: 'Não foi possível carregar as categorias do produto.' });
      });
    return () => { active = false; };
  }, [open, storeCategoryId]);

  useEffect(() => {
    if (!open || !dropdownAberto) return;
    const fecharAoClicarFora = (event: PointerEvent) => {
      if (event.target instanceof Node && !dropdownRef.current?.contains(event.target)) {
        setDropdownAberto(false);
      }
    };
    document.addEventListener('pointerdown', fecharAoClicarFora);
    return () => document.removeEventListener('pointerdown', fecharAoClicarFora);
  }, [open, dropdownAberto]);

  const fecharDropdown = () => {
    setDropdownAberto(false);
    dropdownTriggerRef.current?.focus();
  };

  const resetarFormulario = () => {
    setNome('');
    setDescricao('');
    setCategoryId('');
    setDropdownAberto(false);
    setOpcaoAtiva(0);
    setPrecoCentavos(0);
    setQuantidade(0);
    setQuantidadeDigitada('0');
    setSubmitError('');
    setCategoryResult(null);
    imagens.forEach((imagem) => URL.revokeObjectURL(imagem.url));
    setImagens([]);
    setImagemErro('');
    if (inputImagensRef.current) inputImagensRef.current.value = '';
  };

  const abrirSeletorImagens = () => {
    if (submitting || imagens.length >= MAX_IMAGENS) return;
    inputImagensRef.current?.click();
  };

  const selecionarImagens = (event: ChangeEvent<HTMLInputElement>) => {
    const arquivos = Array.from(event.target.files ?? []);
    // Limpa o input para permitir selecionar o mesmo arquivo novamente.
    event.target.value = '';
    if (arquivos.length === 0 || submitting) return;

    const avisos: string[] = [];
    const validos = arquivos.filter((arquivo) => {
      if (!TIPOS_IMAGEM.includes(arquivo.type)) {
        avisos.push(`"${arquivo.name}" não é JPEG, PNG ou WebP.`);
        return false;
      }
      if (arquivo.size > MAX_TAMANHO_IMAGEM) {
        avisos.push(`"${arquivo.name}" excede 5 MB.`);
        return false;
      }
      return true;
    });

    const vagas = MAX_IMAGENS - imagens.length;
    if (validos.length > vagas) {
      avisos.push(`Limite de ${MAX_IMAGENS} imagens por produto: ${validos.length - vagas} imagem(ns) não foram adicionadas.`);
    }

    const novas = validos.slice(0, Math.max(vagas, 0)).map((file) => ({
      id: proximoIdImagem.current++,
      file,
      url: URL.createObjectURL(file),
    }));
    if (novas.length > 0) setImagens([...imagens, ...novas]);
    setImagemErro(avisos.join(' '));
  };

  const removerImagem = (id: number) => {
    if (submitting) return;
    const imagem = imagens.find((item) => item.id === id);
    if (!imagem) return;
    URL.revokeObjectURL(imagem.url);
    setImagens(imagens.filter((item) => item.id !== id));
    setImagemErro('');
    // O botão removido deixa de existir: devolve o foco a um espaço livre.
    window.requestAnimationFrame(() => {
      areaImagensRef.current?.querySelector<HTMLButtonElement>('[data-adicionar-imagem]')?.focus();
    });
  };

  const fecharModal = () => {
    if (submitting) return;
    resetarFormulario();
    onClose();
  };

  const selecionarSubcategoria = (opcao: CategoriaLojaOpcao) => {
    setCategoryId(Number(opcao.id));
    fecharDropdown();
  };

  const abrirDropdown = (indice = 0) => {
    setOpcaoAtiva(indice);
    setDropdownAberto(true);
    window.requestAnimationFrame(() => optionRefs.current[indice]?.focus());
  };

  const lidarComTecladoDialogo = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      if (dropdownAberto) fecharDropdown();
      else fecharModal();
      return;
    }

    if (event.key !== 'Tab') return;
    const focaveis = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ) ?? []).filter((elemento) => elemento.tabIndex >= 0);
    if (focaveis.length === 0) {
      event.preventDefault();
      dialogRef.current?.focus();
      return;
    }

    const primeiro = focaveis[0];
    const ultimo = focaveis[focaveis.length - 1];
    const focoAtual = document.activeElement;
    if (event.shiftKey && (focoAtual === primeiro || focoAtual === dialogRef.current)) {
      event.preventDefault();
      ultimo.focus();
    } else if (!event.shiftKey && (focoAtual === ultimo || focoAtual === dialogRef.current)) {
      event.preventDefault();
      primeiro.focus();
    }
  };

  const lidarComTecladoOpcao = (event: KeyboardEvent<HTMLButtonElement>, indice: number) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      fecharDropdown();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      const proximo = (indice + delta + categorias.length) % categorias.length;
      setOpcaoAtiva(proximo);
      optionRefs.current[proximo]?.focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const proximo = event.key === 'Home' ? 0 : categorias.length - 1;
      setOpcaoAtiva(proximo);
      optionRefs.current[proximo]?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selecionarSubcategoria(categorias[indice]);
    }
  };

  const mudarPreco = (event: ChangeEvent<HTMLInputElement>) => {
    const digitos = event.target.value.replace(/\D/g, '').slice(0, 8);
    const valor = digitos ? Number(digitos) : 0;
    setPrecoCentavos(Math.min(valor, MAX_PRICE_CENTS));
    window.requestAnimationFrame(() => {
      const input = precoInputRef.current;
      if (input) input.setSelectionRange(input.value.length, input.value.length);
    });
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!nome.trim() || !categoryId || precoCentavos <= 0 || quantidadeDigitada === '' || submitting || storeId < 1) return;
    setSubmitting(true);
    setSubmitError('');
    const data: CriarProdutoDto = {
      name: nome.trim(),
      description: descricao.trim() || undefined,
      price: Number((precoCentavos / 100).toFixed(2)),
      stock: quantidade,
      categoryId: Number(categoryId),
      storeId,
    };
    try {
      await criarProduto(data, imagens.map((imagem) => imagem.file));
      resetarFormulario();
      onClose();
      onCreated?.();
    } catch (error: unknown) {
      setSubmitError(mensagemErro(error));
    } finally {
      setSubmitting(false);
    }
  }

  const mudarQuantidadeDigitada = (event: ChangeEvent<HTMLInputElement>) => {
    const valor = event.target.value;
    if (valor !== '' && !/^\d+$/.test(valor)) return;
    if (valor.length > 2 || (valor !== '' && Number(valor) > 99)) return;
    setQuantidadeDigitada(valor);
    if (valor !== '') setQuantidade(Number(valor));
  };

  const ajustarQuantidade = (delta: number) => {
    const proxima = Math.max(0, Math.min(99, quantidade + delta));
    setQuantidade(proxima);
    setQuantidadeDigitada(String(proxima));
  };

  const currentCategoryResult = categoryResult?.storeCategoryId === storeCategoryId ? categoryResult : null;
  const categoryStatus = storeCategoryId === null ? 'loading' : currentCategoryResult?.status ?? 'loading';
  const categoryError = currentCategoryResult?.status === 'error' ? currentCategoryResult.message : '';
  const categorias = currentCategoryResult?.status === 'ready' ? currentCategoryResult.items : [];

  const renderEspacoImagem = (indice: number) => {
    const principal = indice === 0;
    const altura = principal ? 'h-[100px] sm:h-[104px] rounded-[10px]' : 'h-[78px] sm:h-[84px] rounded-[9px]';
    const imagem = imagens[indice];

    if (imagem) {
      return (
        <figure className={`relative overflow-hidden border-2 border-[#9b6aff] bg-white ${altura}`}>
          <Image src={imagem.url} alt={`Prévia da imagem ${indice + 1}${principal ? ' (principal)' : ''}: ${imagem.file.name}`} fill unoptimized sizes={principal ? '500px' : '160px'} className="object-contain p-1" />
          <figcaption title={imagem.file.name} className="absolute inset-x-0 bottom-0 truncate bg-black/55 px-2 py-0.5 text-[10px] leading-tight text-white">{imagem.file.name}</figcaption>
          <button
            type="button"
            onClick={() => removerImagem(imagem.id)}
            disabled={submitting}
            aria-label={`Remover imagem ${imagem.file.name}`}
            className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-black shadow hover:bg-white focus-visible:outline-2 focus-visible:outline-[#6a38f3] disabled:opacity-40"
          >
            <X aria-hidden="true" size={14} strokeWidth={2} />
          </button>
        </figure>
      );
    }

    // Apenas o primeiro espaço livre é acionável; os demais são indicativos.
    if (indice !== imagens.length) {
      return <div aria-hidden="true" className={`grid place-items-center border-2 border-dashed border-[#9b6aff] text-[#6a38f3] ${altura}`}><ImagePlus size={24} strokeWidth={1.8} /></div>;
    }

    return (
      <button
        type="button"
        data-adicionar-imagem
        onClick={abrirSeletorImagens}
        disabled={submitting}
        aria-label={`Adicionar imagens do produto (${imagens.length} de ${MAX_IMAGENS} selecionadas)`}
        className={`grid w-full place-items-center border-2 border-dashed border-[#9b6aff] text-center text-[#6a38f3] transition hover:bg-[#9b6aff]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6a38f3] disabled:cursor-not-allowed disabled:opacity-50 ${altura}`}
      >
        <span className="flex flex-col items-center gap-1">
          <ImagePlus aria-hidden="true" size={principal ? 27 : 24} strokeWidth={1.8} />
          {principal && <span className="text-[12px] leading-none">Anexe as fotos do seu produto</span>}
        </span>
      </button>
    );
  };

  if (!open || !portalRoot) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 sm:p-6"
      onMouseDown={(event) => { if (event.target === event.currentTarget) fecharModal(); }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-produto"
        tabIndex={-1}
        onKeyDown={lidarComTecladoDialogo}
        className={`${leagueSpartan.className} relative max-h-[calc(100dvh-24px)] w-full max-w-[560px] overflow-y-auto rounded-[18px] bg-[#f1f1f1] px-5 pb-5 pt-4 text-black shadow-[0_18px_60px_rgba(0,0,0,0.35)] outline-none sm:max-h-[calc(100dvh-48px)] sm:px-[30px] sm:pb-[26px] sm:pt-5`}
      >
        <button type="button" onClick={fecharModal} disabled={submitting} aria-label="Fechar modal" className="absolute right-3 top-2 grid h-8 w-8 place-items-center rounded-full text-black hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-[#6a38f3] disabled:opacity-40">
          <X aria-hidden="true" size={21} strokeWidth={1.7} />
        </button>
        <h2 id="titulo-modal-produto" className="mb-4 text-center text-lg font-medium sm:mb-5 sm:text-xl">Adicionar Produto</h2>

        <div ref={areaImagensRef} className="mb-3" role="group" aria-labelledby="label-imagens-produto" aria-describedby="dica-imagens-produto">
          <span id="label-imagens-produto" className="sr-only">Imagens do produto</span>
          <p id="dica-imagens-produto" className="sr-only">Opcional. Até {MAX_IMAGENS} imagens JPEG, PNG ou WebP de até 5 MB cada. A primeira imagem será a principal.</p>
          <input
            ref={inputImagensRef}
            id="imagens-produto"
            type="file"
            accept={TIPOS_IMAGEM.join(',')}
            multiple
            tabIndex={-1}
            aria-hidden="true"
            disabled={submitting}
            onChange={selecionarImagens}
            className="sr-only"
          />
          {renderEspacoImagem(0)}
          <div className="mt-2 grid grid-cols-3 gap-2">
            {[1, 2, 3].map((indice) => <div key={indice}>{renderEspacoImagem(indice)}</div>)}
          </div>
          <p role="status" className="sr-only">{imagens.length === 0 ? 'Nenhuma imagem selecionada.' : `${imagens.length} de ${MAX_IMAGENS} imagens selecionadas.`}</p>
          {imagemErro && <p role="alert" className="mt-2 text-center text-xs text-red-700">{imagemErro}</p>}
        </div>

        <form onSubmit={handleSubmit} className="space-y-[10px]">
          <label htmlFor="nome-produto" className="sr-only">Nome do produto</label>
          <input id="nome-produto" type="text" required maxLength={120} value={nome} onChange={(event) => setNome(event.target.value)} placeholder="Nome do produto" className="h-[38px] w-full rounded-full bg-white px-4 text-sm outline-none placeholder:text-[#999] focus-visible:ring-2 focus-visible:ring-[#8a38f5]" />

          <div ref={dropdownRef} className="relative" onBlur={(event) => {
            const proximoFoco = event.relatedTarget;
            if (!(proximoFoco instanceof Node) || !event.currentTarget.contains(proximoFoco)) setDropdownAberto(false);
          }}>
            <span id="label-subcategoria" className="sr-only">Subcategoria</span>
            <button
              ref={dropdownTriggerRef}
              type="button"
              aria-labelledby="label-subcategoria"
              aria-haspopup="listbox"
              aria-expanded={dropdownAberto}
              aria-controls="opcoes-subcategoria"
              onClick={() => {
                if (dropdownAberto) setDropdownAberto(false);
                else {
                  const selecionada = categorias.findIndex((categoria) => categoria.id === categoryId);
                  abrirDropdown(selecionada >= 0 ? selecionada : 0);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault();
                  if (!dropdownAberto) {
                    const selecionada = categorias.findIndex((categoria) => categoria.id === categoryId);
                    abrirDropdown(selecionada >= 0 ? selecionada : 0);
                  } else optionRefs.current[opcaoAtiva]?.focus();
                }
              }}
              className="flex h-[38px] w-full items-center justify-between rounded-full bg-white px-4 text-left text-sm text-[#929292] outline-none focus-visible:ring-2 focus-visible:ring-[#8a38f5]"
            >
              <span className={categoryId !== '' ? 'text-black' : ''}>{categorias.find((categoria) => categoria.id === categoryId)?.name ?? 'Subcategoria'}</span>
              <ChevronDown aria-hidden="true" size={17} strokeWidth={1.4} className={`transition-transform ${dropdownAberto ? 'rotate-180' : ''}`} />
            </button>
            {dropdownAberto && (
              <div id="opcoes-subcategoria" role="listbox" aria-labelledby="label-subcategoria" className="absolute left-0 right-0 top-[calc(100%+6px)] z-20 rounded-[16px] bg-white px-4 py-3 shadow-[0_8px_24px_rgba(0,0,0,0.14)]">
                {categoryStatus === 'loading' && <p role="status" className="py-2 text-sm text-black/60">Carregando categorias...</p>}
                {categoryStatus === 'error' && <p role="alert" className="py-2 text-sm text-red-700">{categoryError}</p>}
                {categoryStatus === 'ready' && categorias.length === 0 && <p role="status" className="py-2 text-sm text-black/60">Nenhuma categoria disponível para esta loja.</p>}
                {categorias.map((opcao, indice) => (
                  <button
                    key={opcao.id}
                    ref={(elemento) => { optionRefs.current[indice] = elemento; }}
                    type="button"
                    role="option"
                    aria-selected={categoryId === opcao.id}
                    tabIndex={opcaoAtiva === indice ? 0 : -1}
                    onMouseEnter={() => setOpcaoAtiva(indice)}
                    onClick={() => selecionarSubcategoria(opcao)}
                    onKeyDown={(event) => lidarComTecladoOpcao(event, indice)}
                    className="flex w-full items-center gap-2 py-0.5 text-left text-[17px] leading-tight text-[#7139ff] outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-[#8a38f5]"
                  >
                    <span aria-hidden="true" className="grid h-[15px] w-[15px] shrink-0 place-items-center rounded-full border border-[#7139ff]">
                      {categoryId === opcao.id && <span className="h-[7px] w-[7px] rounded-full bg-[#7139ff]" />}
                    </span>
                    {opcao.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <label htmlFor="descricao-produto" className="sr-only">Descrição do produto</label>
          <textarea id="descricao-produto" value={descricao} onChange={(event) => setDescricao(event.target.value)} placeholder="Descrição do produto" rows={3} className="min-h-[74px] w-full resize-y rounded-[12px] bg-white px-4 py-3 text-sm outline-none placeholder:text-[#555] focus-visible:ring-2 focus-visible:ring-[#8a38f5] sm:min-h-[82px]" />

          <label htmlFor="preco-produto" className="sr-only">Preço do produto</label>
          <input ref={precoInputRef} id="preco-produto" type="text" inputMode="numeric" autoComplete="off" value={formatarCentavos(precoCentavos)} onChange={mudarPreco} aria-label="Preço do produto" className="h-[38px] w-full rounded-full bg-white px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#8a38f5]" />

          <div className="flex items-center justify-center gap-7 py-1 text-[#7139ff]">
            <button type="button" aria-label="Diminuir quantidade" disabled={quantidade === 0} onClick={() => ajustarQuantidade(-1)} className="grid h-10 w-10 place-items-center rounded-full border border-[#7139ff] transition hover:bg-[#7139ff]/10 disabled:cursor-not-allowed disabled:opacity-50"><Minus aria-hidden="true" size={19} strokeWidth={1.7} /></button>
            <label htmlFor="quantidade-produto" className="sr-only">Quantidade</label>
            <input
              id="quantidade-produto"
              type="text"
              role="spinbutton"
              inputMode="numeric"
              value={quantidadeDigitada}
              onChange={mudarQuantidadeDigitada}
              onBlur={() => {
                if (quantidadeDigitada === '') {
                  setQuantidade(0);
                  setQuantidadeDigitada('0');
                } else setQuantidadeDigitada(String(quantidade));
              }}
              aria-valuemin={0}
              aria-valuemax={99}
              aria-valuenow={quantidade}
              className="w-12 bg-transparent text-center text-[32px] leading-none text-[#7139ff] outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-[#8a38f5]"
            />
            <button type="button" aria-label="Aumentar quantidade" disabled={quantidade === 99} onClick={() => ajustarQuantidade(1)} className="grid h-10 w-10 place-items-center rounded-full border border-[#7139ff] transition hover:bg-[#7139ff]/10 disabled:cursor-not-allowed disabled:opacity-50"><Plus aria-hidden="true" size={20} strokeWidth={1.7} /></button>
          </div>

          {submitError && <p role="alert" className="text-center text-sm text-red-700">{submitError}</p>}
          {storeCategoryId === null && <p role="status" className="text-center text-sm text-black/60">Carregando dados da loja...</p>}

          <button type="submit" disabled={!nome.trim() || !categoryId || precoCentavos <= 0 || quantidadeDigitada === '' || categoryStatus !== 'ready' || submitting} className="mx-auto block h-[34px] w-[min(210px,75%)] rounded-full bg-[#7139ff] text-sm font-medium text-white opacity-90 shadow-sm transition hover:bg-[#5f2ee8] disabled:cursor-not-allowed disabled:opacity-50">
            {submitting ? 'Adicionando...' : 'Adicionar'}
          </button>
        </form>
      </div>
    </div>,
    portalRoot,
  );
}
