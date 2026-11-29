import { notFound } from 'next/navigation';
import PreviewModalEditarLoja from './PreviewModalEditarLoja';

export default function PagePreviewModalEditarLoja() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <PreviewModalEditarLoja />;
}
