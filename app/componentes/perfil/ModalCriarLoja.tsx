'use client';

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import Image from 'next/image';
import { League_Spartan } from 'next/font/google';
import { ChevronDown, X } from 'lucide-react';
import { criarLoja } from '@/src/services/lojasService';
import { listarCategoriasPrincipais } from '@/src/services/categoriasService';
import type { CategoriaLojaOpcao } from '@/src/types/categoria';
import type { LojaPerfil } from '@/src/types/loja';

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: (store: LojaPerfil) => void;
};

type CategoryResult = { status: 'idle' } | { status: 'ready'; items: CategoriaLojaOpcao[] } | { status: 'error' };

const leagueSpartan = League_Spartan({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'] });
const imageAreas = [
  { label: 'Anexe a foto de perfil de sua loja', icon: '/lojas/modal-editar/icone-upload.svg' },
  { label: 'Anexe a logo em SVG de sua loja', icon: '/lojas/modal-editar/icone-upload.svg' },
  { label: 'Anexe o banner de sua loja', icon: '/lojas/modal-editar/icone-banner.svg' },
];

function errorMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { message?: string | string[] } } }).response;
    const message = response?.data?.message;
    if (Array.isArray(message)) return message.join(' ');
    if (message) return message;
  }
  return 'Não foi possível criar a loja. Tente novamente.';
}

export default function ModalCriarLoja({ open, onClose, onCreated }: Props) {
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [categoryResult, setCategoryResult] = useState<CategoryResult>({ status: 'idle' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeOption, setActiveOption] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const dropdownTriggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!open || categoryResult.status !== 'idle') return;
    let active = true;
    listarCategoriasPrincipais()
      .then((items) => { if (active) setCategoryResult({ status: 'ready', items }); })
      .catch(() => { if (active) setCategoryResult({ status: 'error' }); });
    return () => { active = false; };
  }, [open, categoryResult.status]);

  useEffect(() => {
    if (!open || !dropdownOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !dropdownRef.current?.contains(event.target)) setDropdownOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [open, dropdownOpen]);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const background = document.querySelector<HTMLElement>('[data-profile-background]');
    const previousInert = background?.inert ?? false;
    const previousAriaHidden = background?.getAttribute('aria-hidden') ?? null;
    document.body.style.overflow = 'hidden';
    if (background) {
      background.inert = true;
      background.setAttribute('aria-hidden', 'true');
    }
    const frame = window.requestAnimationFrame(() => dialogRef.current?.querySelector<HTMLElement>('button, input, select')?.focus());

    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      if (background) {
        background.inert = previousInert;
        if (previousAriaHidden === null) background.removeAttribute('aria-hidden');
        else background.setAttribute('aria-hidden', previousAriaHidden);
      }
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        window.requestAnimationFrame(() => previousFocus.focus());
      }
    };
  }, [open]);

  function close() {
    if (submitting) return;
    setName('');
    setCategoryId('');
    setDropdownOpen(false);
    setActiveOption(0);
    setError('');
    onClose();
  }

  function selectCategory(category: CategoriaLojaOpcao) {
    setCategoryId(String(category.id));
    setError('');
    setDropdownOpen(false);
    dropdownTriggerRef.current?.focus();
  }

  function handleOptionKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setDropdownOpen(false);
      dropdownTriggerRef.current?.focus();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      const next = (index + delta + categories.length) % categories.length;
      setActiveOption(next);
      optionRefs.current[next]?.focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : categories.length - 1;
      setActiveOption(next);
      optionRefs.current[next]?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectCategory(categories[index]);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      if (dropdownOpen) {
        setDropdownOpen(false);
        dropdownTriggerRef.current?.focus();
      } else close();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ) ?? []);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialogRef.current)) {
      event.preventDefault();
      first.focus();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (categoriesLoading) {
      setError('Aguarde o carregamento das categorias antes de cadastrar a loja.');
      return;
    }
    if (categoriesError) {
      setError('Não foi possível carregar as categorias. Tente novamente pelo campo Categoria.');
      return;
    }
    if (!name.trim()) {
      setError('Informe o nome da loja.');
      document.getElementById('nome-da-loja')?.focus();
      return;
    }
    if (!categoryId) {
      setError('Selecione uma categoria para a loja.');
      dropdownTriggerRef.current?.focus();
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const store = await criarLoja({ name: name.trim(), categoryId: Number(categoryId) });
      onCreated(store);
      setName('');
      setCategoryId('');
      setDropdownOpen(false);
      onClose();
    } catch (submissionError) {
      setError(errorMessage(submissionError));
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  const categories = categoryResult.status === 'ready' ? categoryResult.items : [];
  const categoriesLoading = categoryResult.status === 'idle';
  const categoriesError = categoryResult.status === 'error';

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/55 p-3 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="titulo-modal-criar-loja" tabIndex={-1} onKeyDown={handleKeyDown} className={`${leagueSpartan.className} relative max-h-[calc(100dvh-24px)] w-full max-w-[620px] overflow-y-auto rounded-[18px] bg-[#ededed] px-5 pb-6 pt-5 text-black shadow-[0_18px_60px_rgba(0,0,0,0.35)] outline-none sm:max-h-[calc(100dvh-48px)] sm:px-[60px] sm:pb-8 sm:pt-7`}>
        <button type="button" onClick={close} disabled={submitting} aria-label="Fechar modal" className="absolute right-4 top-3 rounded-full p-1 outline-none hover:text-[#6a38f3] focus-visible:ring-2 focus-visible:ring-[#6a38f3] disabled:opacity-40 sm:right-5 sm:top-4">
          <X aria-hidden="true" className="h-7 w-7" />
        </button>
        <h2 id="titulo-modal-criar-loja" className="mb-4 text-center text-[30px] font-normal leading-tight sm:mb-3 sm:text-[32px]">Adicionar loja</h2>

        <form onSubmit={handleSubmit}>
          <label htmlFor="nome-da-loja" className="sr-only">Nome da loja</label>
          <input id="nome-da-loja" type="text" aria-required="true" aria-invalid={Boolean(error && !name.trim())} maxLength={100} value={name} onChange={(event) => { setName(event.target.value); setError(''); }} placeholder="Nome da loja" className="h-11 w-full rounded-full bg-white px-5 text-sm font-light outline-none placeholder:text-black/45 focus-visible:ring-2 focus-visible:ring-[#6a38f3] sm:h-[40px] sm:px-5" />

          <div ref={dropdownRef} className="relative mt-3" onBlur={(event) => {
            const nextFocus = event.relatedTarget;
            if (!(nextFocus instanceof Node) || !event.currentTarget.contains(nextFocus)) setDropdownOpen(false);
          }}>
            <span id="label-categoria-criar-loja" className="sr-only">Categoria</span>
            <button
              ref={dropdownTriggerRef}
              id="categoria-da-loja"
              type="button"
              aria-labelledby="label-categoria-criar-loja"
              aria-haspopup="listbox"
              aria-expanded={dropdownOpen}
              aria-controls="opcoes-categoria-criar-loja"
              aria-required="true"
              aria-invalid={Boolean(error && !categoryId)}
              onClick={() => {
                if (dropdownOpen) setDropdownOpen(false);
                else {
                  const selectedIndex = categories.findIndex((category) => String(category.id) === categoryId);
                  const index = selectedIndex >= 0 ? selectedIndex : 0;
                  setActiveOption(index);
                  setDropdownOpen(true);
                  if (categories.length > 0) window.requestAnimationFrame(() => optionRefs.current[index]?.focus());
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault();
                  if (!dropdownOpen && categories.length > 0) {
                    const selectedIndex = categories.findIndex((category) => String(category.id) === categoryId);
                    const index = selectedIndex >= 0 ? selectedIndex : 0;
                    setActiveOption(index);
                    setDropdownOpen(true);
                    if (categories.length > 0) window.requestAnimationFrame(() => optionRefs.current[index]?.focus());
                  }
                }
              }}
              className="flex h-[50px] w-full items-center justify-between rounded-full bg-white px-8 text-left text-lg font-light text-[#a68aff] outline-none focus-visible:ring-2 focus-visible:ring-[#6a38f3]"
            >
              <span>{categories.find((category) => String(category.id) === categoryId)?.name ?? (categoriesLoading ? 'Carregando categorias...' : categoriesError ? 'Não foi possível carregar categorias' : 'Categoria')}</span>
              <span aria-hidden="true" className={`pointer-events-none mr-1 -translate-y-[3px] rotate-45 border-b-2 border-r-2 border-[#a68aff] p-1.5 transition-transform ${dropdownOpen ? '-rotate-[135deg] translate-y-[3px]' : ''}`} />
            </button>
            {dropdownOpen && <div id="opcoes-categoria-criar-loja" className="absolute left-0 right-0 top-[calc(100%+8px)] z-20 rounded-[24px] bg-white px-5 py-4 shadow-[0_10px_28px_rgba(0,0,0,0.12)]">
              <div className="mb-2 flex items-center justify-between text-sm font-light">
                <span>Categoria</span>
                <ChevronDown aria-hidden="true" className="h-4 w-4 text-black/70" />
              </div>
              {categoriesLoading && <p role="status" className="py-2 text-sm text-black/60">Carregando categorias...</p>}
              {categoriesError && <div className="py-2 text-sm text-red-700"><p role="alert">Não foi possível carregar as categorias.</p><button type="button" onClick={() => setCategoryResult({ status: 'idle' })} className="mt-1 text-[#6a38f3] underline">Tentar novamente</button></div>}
              {!categoriesLoading && !categoriesError && categories.length === 0 && <p className="py-2 text-sm text-black/60">Nenhuma categoria disponível.</p>}
              <div role="listbox" aria-labelledby="label-categoria-criar-loja" className="max-h-[min(42dvh,360px)] overflow-y-auto">
                {categories.map((category, index) => <button
                  key={category.id}
                  ref={(element) => { optionRefs.current[index] = element; }}
                  type="button"
                  role="option"
                  aria-selected={String(category.id) === categoryId}
                  tabIndex={activeOption === index ? 0 : -1}
                  onMouseEnter={() => setActiveOption(index)}
                  onClick={() => selectCategory(category)}
                  onKeyDown={(event) => handleOptionKeyDown(event, index)}
                  className="flex w-full items-center gap-1 py-1 text-left text-sm font-light leading-tight text-[#6a38f3] outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-[#6a38f3]"
                ><span aria-hidden="true" className="inline-grid h-4 w-4 place-items-center rounded-full border border-[#6a38f3]">{String(category.id) === categoryId ? <span className="h-2 w-2 rounded-full bg-[#6a38f3]" /> : null}</span><span>{category.name}</span></button>)}
              </div>
            </div>}
          </div>

          <div className="mt-3 flex flex-col gap-3">
            {imageAreas.map((area) => (
              <div key={area.label} role="img" aria-label={`${area.label}. O cadastro de imagens ainda não está disponível.`} className="relative flex min-h-[88px] flex-col items-center justify-center gap-2 px-4 py-3 text-center sm:min-h-[108px]">
                <Image src="/lojas/modal-editar/contorno-area-upload.svg" alt="" aria-hidden="true" width={828} height={179} className="absolute inset-0 -z-0 h-full w-full" />
                <Image src={area.icon} alt="" aria-hidden="true" width={46} height={58} className="relative z-10 h-[34px] w-auto" />
                <span className="relative z-10 text-xs font-light sm:text-[14px]">{area.label}</span>
              </div>
            ))}
          </div>

          {error && <p role="alert" className="mt-3 text-center text-sm text-red-700">{error}</p>}

          <button type="submit" disabled={submitting} className="mx-auto mt-4 block h-10 w-[min(226px,80%)] rounded-full bg-[#6a38f3] text-sm text-white shadow-[0_3px_4px_rgba(0,0,0,0.25)] transition hover:bg-purple-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6a38f3] disabled:cursor-wait disabled:opacity-50">
            {submitting ? 'Adicionando...' : 'Adicionar'}
          </button>
        </form>
      </div>
    </div>
  );
}
