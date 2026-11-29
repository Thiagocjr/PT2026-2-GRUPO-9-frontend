export type AvaliacaoLoja = {
  id: number;
  userId?: number;
  storeId?: number;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: {
    name: string;
    profilePictureUrl: string | null;
  };
};

export type ComentarioAvaliacao = {
  id: number;
  userId: number;
  storeRatingId: number;
  content: string;
  createdAt: string;
  updatedAt: string;
  user: {
    name: string;
    profilePictureUrl: string | null;
  };
};

export type AvaliacaoDetalhada = AvaliacaoLoja & {
  userId: number;
  storeId: number;
  comments: ComentarioAvaliacao[];
  store: {
    id: number;
    name: string;
    bannerUrl: string | null;
  };
};

export type RespostaAvaliacoesLoja = {
  store: {
    id: number;
    name: string;
    bannerUrl: string | null;
    ownerId: number;
  };
  ratings: AvaliacaoLoja[];
};
