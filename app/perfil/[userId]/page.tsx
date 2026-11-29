import PerfilStock from '@/app/componentes/PerfilStock';
import { Suspense } from 'react';

export default function Page({ params }: { params: Promise<{ userId: string }> }) {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center bg-[#f6f3e4] text-black">Carregando perfil...</main>}>
      <PerfilRoute params={params} />
    </Suspense>
  );
}

async function PerfilRoute({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const parsedUserId = Number(userId);
  if (!Number.isInteger(parsedUserId) || parsedUserId < 1) {
    return <main className="grid min-h-screen place-items-center bg-[#f6f3e4] text-black">Perfil não encontrado.</main>;
  }
  return <PerfilStock userId={parsedUserId} />;
}
