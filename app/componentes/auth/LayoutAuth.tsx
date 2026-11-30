import Image from 'next/image';
import type { ReactNode } from 'react';

// Mesmo layout da tela de login: logo e mascote à esquerda, cartão preto à direita.
export default function LayoutAuth({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="min-h-screen w-full bg-[#F6F3E4] px-4 py-8 sm:px-6 lg:h-screen lg:overflow-y-auto lg:px-14 lg:pb-0 lg:pt-0">
      <div className="mx-auto grid w-full max-w-[1450px] grid-cols-1 items-start gap-6 md:grid-cols-2 lg:h-full lg:grid-cols-[480px_minmax(0,680px)] lg:justify-center lg:gap-36">
        <section className="flex min-w-0 flex-col items-center lg:h-full lg:min-h-0 lg:items-start">
          <div className="w-full lg:-mt-8">
            <Image
              src="/LOGO Stock.io.png"
              alt="Logo Stock.io"
              width={440}
              height={150}
              priority
              className="mx-auto block h-auto w-[min(100%,440px)] object-contain lg:mx-0"
            />
          </div>
          <div className="-mt-2 hidden w-full max-w-[480px] overflow-hidden md:block lg:min-h-0 lg:flex-1">
            <Image
              src="/Stockles - Mascote da Stock.io.png"
              alt="StockLee - Mascote da Stock.io"
              width={800}
              height={1200}
              priority
              className="block h-auto w-full"
            />
          </div>
        </section>
        <section className="h-fit w-full self-start rounded-[36px] bg-black px-6 py-12 text-white shadow-2xl sm:px-10 lg:mt-[80px] lg:px-16 lg:py-14">
          <h1 className="mb-8 text-center text-2xl font-extrabold sm:text-3xl">{titulo}</h1>
          {children}
        </section>
      </div>
    </main>
  );
}

export const estiloCampo =
  'h-14 w-full rounded-full bg-[#F3EEDC] px-6 text-base text-black placeholder:text-gray-500 outline-none focus:ring-2 focus:ring-[#7B2FF7]';
export const estiloBotao =
  'h-14 w-full rounded-full bg-purple-600 text-base font-bold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50';
export const estiloErro =
  'rounded-2xl border border-red-500/30 bg-red-500/20 p-4 text-center text-sm font-medium text-red-300';
export const estiloSucesso =
  'rounded-2xl border border-[#c8e600]/40 bg-[#c8e600]/15 p-4 text-center text-sm font-medium text-[#e4f57a]';

/** Extrai a mensagem de erro no formato devolvido pela API ({ message: string | string[] }). */
export function mensagemDaApi(error: unknown, padrao: string) {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (Array.isArray(message)) return message.join(' ');
    if (typeof message === 'string' && message) return message;
  }
  return padrao;
}
