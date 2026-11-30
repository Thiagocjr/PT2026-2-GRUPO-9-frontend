'use client';

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { League_Spartan } from 'next/font/google';
import { listarCategoriasPrincipais } from '@/src/services/categoriasService';
import { deletarLoja, editarLoja } from '@/src/services/lojasService';
import type { LojaPerfil } from '@/src/types/loja';
import CamposImagemLoja, { type ImagensLojaSelecionadas } from './CamposImagemLoja';
import type { CategoriaLojaOpcao } from '@/src/types/categoria';

type LojaEditavel = {
  id?: number;
  name: string;
  categoryId: number | null;
  categoryName: string;
  stickerUrl?: string | null;
  logoUrl?: string | null;
  bannerUrl?: string | null;
};

type Props = {
  open: boolean;
  onClose: () => void;
  store: LojaEditavel;
  categoryOptions?: CategoriaLojaOpcao[];
  onUpdated?: (store: LojaPerfil) => void;
  onDeleted?: () => void;
};

const imagensVazias: ImagensLojaSelecionadas = { profileImage: null, logoImage: null, bannerImage: null };

function mensagemErro(error: unknown) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: number; data?: { message?: string | string[] } } }).response;
    const message = response?.data?.message;
    if (Array.isArray(message)) return message.join(' ');
    if (message) return message;
    if (response?.status) return `O servidor respondeu com erro HTTP ${response.status} ao salvar a loja.`;
  }
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (message === 'Network Error') return 'Não foi possível alcançar a API em http://localhost:3001. Verifique se o backend está rodando e foi reiniciado com a rota PATCH /stores/:storeId.';
    if (typeof message === 'string' && message.trim()) return `Falha ao salvar a loja: ${message}`;
  }
  return 'Não foi possível salvar as alterações da loja. Tente novamente.';
}

const leagueSpartan = League_Spartan({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'] });

export default function ModalEditarLoja({ open, onClose, store, categoryOptions, onUpdated, onDeleted }: Props) {
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);
  const [nome, setNome] = useState(store.name);
  const [categoriaId, setCategoriaId] = useState<number | string | null>(store.categoryId);
  const [categorias, setCategorias] = useState<CategoriaLojaOpcao[]>(categoryOptions ?? []);
  const [carregandoCategorias, setCarregandoCategorias] = useState(false);
  const [erroCategorias, setErroCategorias] = useState(false);
  const [images, setImages] = useState<ImagensLojaSelecionadas>(imagensVazias);
  const [salvando, setSalvando] = useState(false);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [erroSalvamento, setErroSalvamento] = useState('');
  const [dropdownAberto, setDropdownAberto] = useState(false);
  const [opcaoAtiva, setOpcaoAtiva] = useState(0);

  const dialogRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const dropdownTriggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    const root = document.createElement('div');
    root.dataset.modalEditarLoja = 'true';
    document.body.appendChild(root);
    setPortalRoot(root);
    return () => root.remove();
  }, []);

  useEffect(() => {
    if (!open) {
      setNome(store.name);
      setCategoriaId(store.categoryId);
      setDropdownAberto(false);
      setOpcaoAtiva(0);
      setImages(imagensVazias);
      setErroSalvamento('');
      return;
    }

    setNome(store.name);
    setCategoriaId(store.categoryId);
    setDropdownAberto(false);
    setOpcaoAtiva(0);
    setImages(imagensVazias);
    setErroSalvamento('');
  }, [open, store.id, store.name, store.categoryId]);

  useEffect(() => {
    if (!open) return;
    if (categoryOptions) {
      setCategorias(categoryOptions);
      setErroCategorias(false);
      setCarregandoCategorias(false);
      return;
    }

    let active = true;
    setCarregandoCategorias(true);
    setErroCategorias(false);
    listarCategoriasPrincipais()
      .then((items) => { if (active) setCategorias(items); })
      .catch(() => { if (active) setErroCategorias(true); })
      .finally(() => { if (active) setCarregandoCategorias(false); });

    return () => { active = false; };
  }, [open, categoryOptions]);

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
    if (!open || !dropdownAberto) return;
    const fecharAoClicarFora = (event: PointerEvent) => {
      if (event.target instanceof Node && !dropdownRef.current?.contains(event.target)) setDropdownAberto(false);
    };
    document.addEventListener('pointerdown', fecharAoClicarFora);
    return () => document.removeEventListener('pointerdown', fecharAoClicarFora);
  }, [open, dropdownAberto]);

  const categoriaSelecionada = categorias.find((categoria) => categoria.id === categoriaId);
  const nomeCategoria = categoriaSelecionada?.name ?? store.categoryName;

  function close() {
    if (salvando) return;
    setNome(store.name);
    setCategoriaId(store.categoryId);
    setImages(imagensVazias);
    setErroSalvamento('');
    setDropdownAberto(false);
    setConfirmandoExclusao(false);
    onClose();
  }

  // Primeiro clique pede confirmação; o segundo exclui a loja e seus produtos.
  async function handleDelete() {
    if (salvando || !store.id) return;
    if (!confirmandoExclusao) {
      setConfirmandoExclusao(true);
      return;
    }
    setSalvando(true);
    setErroSalvamento('');
    try {
      await deletarLoja(store.id);
      setConfirmandoExclusao(false);
      onClose();
      onDeleted?.();
    } catch (error) {
      const mensagemServidor = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      setErroSalvamento(
        Array.isArray(mensagemServidor) ? mensagemServidor.join(' ') : mensagemServidor || 'Não foi possível excluir a loja. Tente novamente.',
      );
      setConfirmandoExclusao(false);
    } finally {
      setSalvando(false);
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (salvando) return;
    if (!store.id) {
      setErroSalvamento('Abra uma loja existente para salvar as alterações.');
      return;
    }
    if (!nome.trim()) {
      setErroSalvamento('Informe o nome da loja.');
      return;
    }
    setSalvando(true);
    setErroSalvamento('');
    try {
      const updated = await editarLoja(store.id, {
        name: nome.trim(),
        ...(categoriaId !== null && categoriaId !== '' ? { categoryId: Number(categoriaId) } : {}),
      }, images);
      onUpdated?.(updated);
      setImages(imagensVazias);
      onClose();
    } catch (error) {
      setErroSalvamento(mensagemErro(error));
    } finally {
      setSalvando(false);
    }
  }

  const fecharDropdown = () => {
    setDropdownAberto(false);
    dropdownTriggerRef.current?.focus();
  };

  const escolherCategoria = (categoria: CategoriaLojaOpcao) => {
    setCategoriaId(categoria.id);
    fecharDropdown();
  };

  const abrirDropdown = (indice = 0) => {
    setOpcaoAtiva(indice);
    setDropdownAberto(true);
    window.requestAnimationFrame(() => optionRefs.current[indice]?.focus());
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
      escolherCategoria(categorias[indice]);
    }
  };

  const lidarComTecladoDialogo = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      if (dropdownAberto) fecharDropdown();
      else close();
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

  if (!open || !portalRoot) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-editar-loja"
        tabIndex={-1}
        onKeyDown={lidarComTecladoDialogo}
        className={`${leagueSpartan.className} relative max-h-[calc(100dvh-24px)] w-full max-w-[1020px] overflow-y-auto rounded-[22px] bg-[#ededed] pb-8 pt-8 text-black shadow-[0_18px_60px_rgba(0,0,0,0.35)] outline-none sm:max-h-[calc(100dvh-48px)] sm:rounded-[29px] sm:pb-[55px] sm:pt-[35px]`}
      >
        <button type="button" onClick={close} disabled={salvando} aria-label="Fechar modal" className="absolute right-4 top-3 z-10 grid h-9 w-9 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-[#6a38f3] disabled:opacity-50 sm:right-[30px] sm:top-[22px] sm:h-10 sm:w-10">
          <Image src="/lojas/modal-editar/fechar-modal.png" alt="" aria-hidden="true" width={32} height={32} />
        </button>

        <h2 id="titulo-modal-editar-loja" className="mb-5 text-center text-[34px] font-normal leading-tight sm:mb-[20px] sm:text-[52px]">Editar loja</h2>

        <form onSubmit={handleSave} className="mx-auto w-[88%] sm:w-[81%]">
          <label htmlFor="editar-nome-loja" className="sr-only">Nome da loja</label>
          <input id="editar-nome-loja" type="text" value={nome} onChange={(event) => setNome(event.target.value)} className="h-[52px] w-full rounded-full bg-white px-6 text-[18px] font-light outline-none focus-visible:ring-2 focus-visible:ring-[#6a38f3] sm:h-[64px] sm:px-[34px] sm:text-[25px]" />

          <div ref={dropdownRef} className="relative mt-4 sm:mt-[20px]" onBlur={(event) => {
            const proximoFoco = event.relatedTarget;
            if (!(proximoFoco instanceof Node) || !event.currentTarget.contains(proximoFoco)) setDropdownAberto(false);
          }}>
            <span id="label-categoria-loja" className="sr-only">Categoria da loja</span>
            <button
              ref={dropdownTriggerRef}
              type="button"
              aria-labelledby="label-categoria-loja"
              aria-haspopup="listbox"
              aria-expanded={dropdownAberto}
              aria-controls="opcoes-categoria-loja"
              onClick={() => {
                if (dropdownAberto) setDropdownAberto(false);
                else {
                  const indice = categorias.findIndex((categoria) => categoria.id === categoriaId);
                  abrirDropdown(indice >= 0 ? indice : 0);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault();
                  if (!dropdownAberto) {
                    const indice = categorias.findIndex((categoria) => categoria.id === categoriaId);
                    abrirDropdown(indice >= 0 ? indice : 0);
                  } else optionRefs.current[opcaoAtiva]?.focus();
                }
              }}
              className="flex h-[52px] w-full items-center justify-between rounded-full bg-white px-6 text-left text-[18px] font-light outline-none focus-visible:ring-2 focus-visible:ring-[#6a38f3] sm:h-[64px] sm:px-[34px] sm:text-[25px]"
            >
              <span>{nomeCategoria}</span>
              <img src="/lojas/modal-editar/seta-categoria.svg" alt="" aria-hidden="true" className="block h-auto max-w-none" />
            </button>

            {dropdownAberto && (
              <div id="opcoes-categoria-loja" className="absolute left-0 right-0 top-[calc(100%+18px)] z-20 rounded-[25px] bg-white px-6 py-5 shadow-[0_10px_28px_rgba(0,0,0,0.12)] sm:rounded-[33px] sm:px-[34px] sm:py-[24px]">
                <div className="mb-3 flex h-10 items-center justify-between text-[19px] font-light sm:mb-2 sm:h-[44px] sm:text-[25px]">
                  <span>Categoria</span>
                  <img src="/lojas/modal-editar/seta-categoria.svg" alt="" aria-hidden="true" className="block h-auto max-w-none" />
                </div>
                {carregandoCategorias ? <p role="status" className="py-2 text-sm text-black/60">Carregando categorias...</p> : null}
                {erroCategorias ? <p role="alert" className="py-2 text-sm text-red-700">Não foi possível carregar as categorias.</p> : null}
                {!carregandoCategorias && !erroCategorias && categorias.length === 0 ? <p className="py-2 text-sm text-black/60">Nenhuma categoria disponível.</p> : null}
                <div role="listbox" aria-labelledby="label-categoria-loja" className="max-h-[min(42dvh,420px)] overflow-y-auto">
                  {categorias.map((categoria, indice) => (
                    <button
                      key={categoria.id}
                      ref={(elemento) => { optionRefs.current[indice] = elemento; }}
                      type="button"
                      role="option"
                      aria-selected={categoriaId === categoria.id}
                      tabIndex={opcaoAtiva === indice ? 0 : -1}
                      onMouseEnter={() => setOpcaoAtiva(indice)}
                      onClick={() => escolherCategoria(categoria)}
                      onKeyDown={(event) => lidarComTecladoOpcao(event, indice)}
                      className="flex w-full items-center gap-[5px] py-[2px] text-left text-[19px] font-light leading-tight text-[#6a38f3] outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-[#6a38f3] sm:text-[25.7px]"
                    >
                      <img src="/lojas/modal-editar/opcao-categoria.svg" alt="" aria-hidden="true" className="block h-auto max-w-none" />
                      <span>{categoria.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 sm:mt-[29px]">
            <CamposImagemLoja
              values={images}
              existingUrls={{ profileImage: store.stickerUrl, logoImage: store.logoUrl, bannerImage: store.bannerUrl }}
              onChange={(key, file) => setImages((current) => ({ ...current, [key]: file }))}
              disabled={salvando}
            />
          </div>

          <button
            type="button"
            onClick={handleDelete}
            onBlur={() => setConfirmandoExclusao(false)}
            disabled={salvando || !store.id}
            aria-describedby={confirmandoExclusao ? 'aviso-exclusao-loja' : undefined}
            className="mt-7 h-[54px] w-full rounded-full bg-[#ff0000] text-[20px] font-normal text-white transition hover:bg-[#d90000] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff0000] disabled:cursor-not-allowed disabled:opacity-60 sm:mt-[50px] sm:h-[65px] sm:text-[25px]"
          >
            {confirmandoExclusao ? 'CLIQUE DE NOVO PARA CONFIRMAR' : 'DELETAR'}
          </button>
          {confirmandoExclusao && <p id="aviso-exclusao-loja" role="status" className="mt-2 text-center text-sm text-red-700">A loja e todos os seus produtos serão excluídos permanentemente.</p>}

          {erroSalvamento && <p role="alert" className="mt-5 text-center text-sm text-red-700">{erroSalvamento}</p>}
          <button type="submit" disabled={salvando || !store.id} title={!store.id ? 'A edição exige uma loja salva' : undefined} className="mx-auto mt-8 block h-[46px] w-[min(373px,70%)] rounded-full bg-[#6a38f3] text-[20px] font-normal text-white shadow-[0_4px_4px_rgba(0,0,0,0.25)] transition hover:bg-[#5928df] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6a38f3] disabled:cursor-not-allowed disabled:opacity-50 sm:mt-[50px] sm:h-[53px] sm:text-[25px]">
            {salvando ? 'Salvando...' : 'Salvar'}
          </button>
        </form>
      </div>
    </div>,
    portalRoot,
  );
}
