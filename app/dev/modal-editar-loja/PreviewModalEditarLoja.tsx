'use client';

import { useState } from 'react';
import ModalEditarLoja from '@/app/componentes/lojas/ModalEditarLoja';
import type { CategoriaLojaOpcao } from '@/src/types/categoria';

const categoriasPreview: CategoriaLojaOpcao[] = [
  'Mercado', 'Farmácia', 'Beleza', 'Moda', 'Eletrônico', 'Jogos', 'Brinquedos', 'Casa',
].map((name) => ({ id: `preview-${name}`, name }));

const lojaPreview = {
  name: 'Loja de demonstração',
  categoryId: null,
  categoryName: 'Beleza',
};

export default function PreviewModalEditarLoja() {
  const [aberto, setAberto] = useState(true);

  return (
    <main className="grid min-h-screen place-items-center bg-[#171717] p-6 text-white">
      <div className="text-center">
        <p className="mb-4 text-sm text-white/70">Prévia local do modal de edição da loja</p>
        <button type="button" onClick={() => setAberto(true)} className="rounded-full bg-[#6a38f3] px-6 py-3 font-medium hover:bg-[#5928df] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
          Abrir prévia
        </button>
      </div>
      <ModalEditarLoja open={aberto} onClose={() => setAberto(false)} store={lojaPreview} categoryOptions={categoriasPreview} />
    </main>
  );
}
