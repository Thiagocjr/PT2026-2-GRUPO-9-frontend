import { notFound } from 'next/navigation';
import PreviewModalProduto from './PreviewModalProduto';

export default function PagePreviewModalProduto() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <PreviewModalProduto />;
}
