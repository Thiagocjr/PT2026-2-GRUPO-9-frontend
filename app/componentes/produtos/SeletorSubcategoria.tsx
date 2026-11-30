'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronDown } from 'lucide-react';
import type { CategoriaLojaOpcao } from '@/src/types/categoria';

type Props = {
  opcoes: CategoriaLojaOpcao[] | null; // null = carregando
  valor: string;
  onChange: (id: string) => void;
  textoVazio?: string;
  erro?: string;
  disabled?: boolean;
};

/**
 * Seletor de subcategoria no mesmo estilo do modal "Adicionar Produto":
 * campo arredondado com seta e lista de opções com marcador roxo.
 */
export default function SeletorSubcategoria({ opcoes, valor, onChange, textoVazio = 'Subcategoria', erro, disabled }: Props) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const [ativa, setAtiva] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const gatilhoRef = useRef<HTMLButtonElement>(null);
  const opcaoRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lista = opcoes ?? [];
  const selecionada = lista.find((opcao) => String(opcao.id) === valor);

  useEffect(() => {
    if (!aberto) return;
    const fecharAoClicarFora = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) setAberto(false);
    };
    document.addEventListener('pointerdown', fecharAoClicarFora);
    return () => document.removeEventListener('pointerdown', fecharAoClicarFora);
  }, [aberto]);

  function abrir() {
    const indice = Math.max(0, lista.findIndex((opcao) => String(opcao.id) === valor));
    setAtiva(indice);
    setAberto(true);
    window.requestAnimationFrame(() => opcaoRefs.current[indice]?.focus());
  }

  function fechar() {
    setAberto(false);
    gatilhoRef.current?.focus();
  }

  function escolher(opcao: CategoriaLojaOpcao) {
    onChange(String(opcao.id));
    fechar();
  }

  function tecladoOpcao(event: KeyboardEvent<HTMLButtonElement>, indice: number) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation(); // fecha só a lista, não o modal
      fechar();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const proximo = (indice + (event.key === 'ArrowDown' ? 1 : -1) + lista.length) % lista.length;
      setAtiva(proximo);
      opcaoRefs.current[proximo]?.focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const proximo = event.key === 'Home' ? 0 : lista.length - 1;
      setAtiva(proximo);
      opcaoRefs.current[proximo]?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      escolher(lista[indice]);
    } else if (event.key === 'Tab') {
      setAberto(false);
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative"
      onBlur={(event) => {
        const proximoFoco = event.relatedTarget;
        if (!(proximoFoco instanceof Node) || !event.currentTarget.contains(proximoFoco)) setAberto(false);
      }}
    >
      <span id={`${id}-rotulo`} className="sr-only">Subcategoria</span>
      <button
        ref={gatilhoRef}
        type="button"
        disabled={disabled}
        aria-labelledby={`${id}-rotulo`}
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-controls={`${id}-opcoes`}
        onClick={() => (aberto ? setAberto(false) : abrir())}
        onKeyDown={(event) => {
          if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !aberto) {
            event.preventDefault();
            abrir();
          }
        }}
        className="flex h-[38px] w-full items-center justify-between rounded-full bg-white px-4 text-left text-sm text-[#929292] outline-none focus-visible:ring-2 focus-visible:ring-[#8a38f5] disabled:opacity-60"
      >
        <span className={selecionada ? 'text-black' : ''}>{selecionada?.name ?? textoVazio}</span>
        <ChevronDown aria-hidden="true" size={17} strokeWidth={1.4} className={`transition-transform ${aberto ? 'rotate-180' : ''}`} />
      </button>
      {aberto && (
        <div id={`${id}-opcoes`} role="listbox" aria-labelledby={`${id}-rotulo`} className="absolute left-0 right-0 top-[calc(100%+6px)] z-20 max-h-[260px] overflow-y-auto rounded-[16px] bg-white px-4 py-3 shadow-[0_8px_24px_rgba(0,0,0,0.14)]">
          {opcoes === null && <p role="status" className="py-2 text-sm text-black/60">Carregando subcategorias...</p>}
          {erro && <p role="alert" className="py-2 text-sm text-red-700">{erro}</p>}
          {opcoes !== null && !erro && lista.length === 0 && <p role="status" className="py-2 text-sm text-black/60">Nenhuma subcategoria disponível para esta loja.</p>}
          {lista.map((opcao, indice) => {
            const marcada = String(opcao.id) === valor;
            return (
              <button
                key={opcao.id}
                ref={(elemento) => { opcaoRefs.current[indice] = elemento; }}
                type="button"
                role="option"
                aria-selected={marcada}
                tabIndex={ativa === indice ? 0 : -1}
                onMouseEnter={() => setAtiva(indice)}
                onClick={() => escolher(opcao)}
                onKeyDown={(event) => tecladoOpcao(event, indice)}
                className="flex w-full items-center gap-2 py-0.5 text-left text-[17px] leading-tight text-[#7139ff] outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-[#8a38f5]"
              >
                <span aria-hidden="true" className="grid h-[15px] w-[15px] shrink-0 place-items-center rounded-full border border-[#7139ff]">
                  {marcada && <span className="h-[7px] w-[7px] rounded-full bg-[#7139ff]" />}
                </span>
                {opcao.name}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
