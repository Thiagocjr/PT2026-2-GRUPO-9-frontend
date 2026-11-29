import type { AvaliacaoLoja } from './avaliacoes';
import type { LojaPerfil } from './loja';

export type PerfilPublico = {
  id: number;
  username: string;
  name: string;
  profilePictureUrl: string | null;
  createdAt: string;
  stores: LojaPerfil[];
};

export type AvaliacaoPerfil = AvaliacaoLoja & {
  source: 'store' | 'product';
};

export type ComentarioPerfil = {
  id: number;
  content: string;
  createdAt: string;
  updatedAt: string;
  storeRating: {
    id: number;
    rating: number;
    storeId: number;
    store: { id: number; name: string };
  };
};
