'use client';

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { X } from 'lucide-react';
import { criarAvaliacaoLoja, atualizarAvaliacaoLoja, excluirAvaliacaoLoja } from '@/src/services/avaliacoesService';
import type { AvaliacaoDetalhada } from '@/src/types/avaliacoes';

type Props = {
  open: boolean;
  storeId: number;
  storeName: string;
  initial?: AvaliacaoDetalhada;
  onClose: () => void;
  onSaved: (rating: AvaliacaoDetalhada) => void;
  onDeleted?: () => void;
};

function apiMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const data = (error as { response?: { data?: { message?: string | string[] } } }).response?.data;
    if (Array.isArray(data?.message)) return data.message.join(' ');
    if (data?.message) return data.message;
  }
  return 'Não foi possível salvar sua avaliação. Tente novamente.';
}

export default function ModalAvaliacaoLoja({ open, storeId, storeName, initial, onClose, onSaved, onDeleted }: Props) {
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [comment, setComment] = useState(initial?.comment ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);
  const busyRef = useRef(false);
  busyRef.current = busy;
  const isEditing = Boolean(initial);

  useEffect(() => {
    if (!open) return;
    setRating(initial?.rating ?? 0);
    setComment(initial?.comment ?? '');
    setError('');
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busyRef.current) onClose();
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>('button:not(:disabled), textarea:not(:disabled), input:not(:disabled)');
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, initial?.id, onClose]);

  if (!open) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rating || busy) return;
    setBusy(true);
    setError('');
    try {
      const saved = initial
        ? await atualizarAvaliacaoLoja(storeId, initial.id, { rating, comment: comment.trim() || null })
        : await criarAvaliacaoLoja(storeId, { rating, comment: comment.trim() });
      onSaved(saved);
      onClose();
    } catch (requestError) {
      setError(apiMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!initial || busy || !window.confirm('Deseja excluir sua avaliação?')) return;
    setBusy(true);
    setError('');
    try {
      await excluirAvaliacaoLoja(storeId, initial.id);
      onDeleted?.();
      onClose();
    } catch (requestError) {
      setError(apiMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-black/55 p-3 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="rating-modal-title" className="relative max-h-[95dvh] w-full max-w-[554px] overflow-y-auto rounded-[14px] bg-[#ededed] px-6 pb-8 pt-6 text-black outline-none sm:px-[42px] sm:pb-8 sm:pt-7">
        <button type="button" onClick={onClose} disabled={busy} aria-label="Fechar avaliação" className="absolute right-3 top-2 text-black disabled:opacity-50"><X size={23} /></button>
        <form onSubmit={submit}>
          <h2 id="rating-modal-title" className="text-center text-lg font-light sm:text-[20px]">Você está avaliando <strong className="font-medium">{storeName}</strong></h2>
          <fieldset className="mt-6">
            <legend className="sr-only">Nota da loja, de uma a cinco estrelas</legend>
            <div className="flex justify-center gap-1 sm:gap-2" role="group" aria-label="Nota da avaliação">
              {[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" aria-pressed={rating === value} aria-label={`${value} ${value === 1 ? 'estrela' : 'estrelas'}`} onClick={() => setRating(value)} className={`text-[45px] leading-none transition sm:text-[58px] ${rating >= value ? 'text-[#ffe500]' : 'text-transparent [-webkit-text-stroke:1px_#8b55ff]'}`}>★</button>)}
            </div>
          </fieldset>
          <label htmlFor="store-review-comment" className="sr-only">Avaliação da loja</label>
          <textarea id="store-review-comment" value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Avaliação da loja" rows={8} className="mt-5 min-h-[190px] w-full resize-y rounded-[12px] bg-white px-5 py-4 text-sm outline-none placeholder:text-[#999] focus:ring-2 focus:ring-[#6a38f3] sm:min-h-[232px]" />
          {error && <p role="alert" className="mt-3 text-center text-sm text-red-700">{error}</p>}
          <div className="mt-7 flex flex-col gap-3">
            {isEditing && <button type="button" onClick={remove} disabled={busy} className="h-10 w-full rounded-full bg-[#ff0000] text-sm font-medium text-white disabled:opacity-60">{busy ? 'Aguarde...' : 'DELETAR'}</button>}
            <button type="submit" disabled={!rating || busy} className="mx-auto h-[42px] w-full max-w-[304px] rounded-full bg-[#6a38f3] text-sm text-white shadow-[0_3px_4px_rgba(0,0,0,0.25)] disabled:cursor-not-allowed disabled:opacity-60">{busy ? 'Salvando...' : isEditing ? 'Salvar' : 'Avaliar'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
