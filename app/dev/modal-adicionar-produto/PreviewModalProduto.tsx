'use client';

import { useState } from 'react';
import ModalAdicionarProduto from '@/app/componentes/produtos/ModalAdicionarProduto';

export default function PreviewModalProduto() {
  const [aberto, setAberto] = useState(true);

  return (
    <main className="grid min-h-screen place-items-center bg-[#171717] p-6 text-white">
      <div className="text-center">
        <p className="mb-4 text-sm text-white/70">Prévia local do modal de produto</p>
        <button type="button" onClick={() => setAberto(true)} className="rounded-full bg-[#7139ff] px-6 py-3 font-medium hover:bg-[#622ce5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
          Abrir prévia
        </button>
      </div>
      <ModalAdicionarProduto open={aberto} storeId={1} storeCategoryId={1} onClose={() => setAberto(false)} />
    </main>
  );
}
