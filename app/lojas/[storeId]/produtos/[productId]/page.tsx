import { Suspense } from 'react';
import PaginaProduto from '../../../../componentes/produtos/PaginaProduto';

async function PageContent({ params }: { params: Promise<{ storeId: string; productId: string }> }) {
  const { storeId, productId } = await params;
  const parsedStoreId = Number(storeId);
  const parsedProductId = Number(productId);

  if (!Number.isInteger(parsedStoreId) || parsedStoreId < 1 || !Number.isInteger(parsedProductId) || parsedProductId < 1) {
    return <main className="grid min-h-screen place-items-center bg-[#f6f3e4] text-black">Produto não encontrado.</main>;
  }

  return <PaginaProduto storeId={parsedStoreId} productId={parsedProductId} />;
}

export default function Page({ params }: { params: Promise<{ storeId: string; productId: string }> }) {
  return <Suspense fallback={<main className="grid min-h-screen place-items-center bg-[#f6f3e4] text-black">Carregando produto...</main>}><PageContent params={params} /></Suspense>;
}
