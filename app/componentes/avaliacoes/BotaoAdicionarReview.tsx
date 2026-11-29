import { Inter } from 'next/font/google';
import { useId } from 'react';

const inter = Inter({ subsets: ['latin'], weight: ['400'] });

export default function BotaoAdicionarReview({ onAddReview }: { onAddReview?: () => void }) {
  const statusId = useId();
  return (
    <div className="mx-auto mt-12 w-full max-w-[930px]">
      <button
        type="button"
        disabled={!onAddReview}
        onClick={onAddReview}
        aria-label="Adicionar avaliação da loja"
        aria-describedby={!onAddReview ? statusId : undefined}
        className={`${inter.className} h-[59px] w-full rounded-full bg-[#6a38f3] text-2xl text-white shadow-[0_7px_7px_rgba(0,0,0,0.25)] disabled:cursor-not-allowed disabled:opacity-75 sm:text-[42px]`}
      >
        Adicionar Review
      </button>
      {!onAddReview && <p id={statusId} className="mt-2 text-center text-sm text-white/70">Faça login para avaliar esta loja.</p>}
    </div>
  );
}
