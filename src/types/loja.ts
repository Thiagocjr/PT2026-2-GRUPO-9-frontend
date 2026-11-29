export type LojaPublica = {
  id: number;
  name: string;
  categoryId: number;
  categoryName: string;
  description: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  stickerUrl: string | null;
  ownerId: number;
  ownerName: string;
};

export type LojaPerfil = {
  id: number;
  name: string;
  categoryId: number;
  categoryName: string;
  logoUrl: string | null;
  bannerUrl: string | null;
  stickerUrl: string | null;
};

export type LojaResumo = Pick<LojaPerfil, 'id' | 'name' | 'categoryName' | 'logoUrl' | 'stickerUrl'>;

export type CriarLojaDto = {
  name: string;
  categoryId: number;
};

export type ProdutoLoja = {
  id: number;
  name: string;
  description: string | null;
  price: number | string | {
    d?: number[];
    e?: number;
    s?: number;
    toNumber?: () => number;
    toString?: () => string;
  };
  stock: number;
  createdAt: string;
  categoryName: string;
  images: Array<{
    id: number;
    imageUrl: string;
    order: number;
  }>;
  averageRating: number | null;
  ratingCount: number;
};
