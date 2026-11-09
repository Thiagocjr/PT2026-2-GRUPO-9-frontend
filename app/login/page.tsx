'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import { loginUser } from '@/src/services/authService';
import { useRouter } from 'next/navigation';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    console.log({ email, senha });

    try {
      await loginUser({
        email,
        password: senha,
      })

      router.push('/telaInicialLogado');

    } catch (error:any) {
      setErrorMessage(error.message || 'Erro ao fazer login. Por favor, tente novamente.');
    } finally {
      setLoading(false);
    }
  }
  return (
    <main className="min-h-screen w-full bg-[#F6F3E4] px-4 py-8 sm:px-6 lg:h-screen lg:overflow-y-auto lg:px-8 lg:pb-0 lg:pt-0">
      <div className="mx-auto grid w-full max-w-[1450px] grid-cols-2 items-start gap-6 lg:h-full lg:grid-cols-[560px_minmax(0,720px)] lg:justify-center lg:gap-24">
        <section className="flex min-w-0 flex-col items-center lg:h-full lg:min-h-0 lg:items-start">
          <div className="w-full lg:-mt-8">
            <Image
              src="/LOGO Stock.io.png"
              alt="Logo Stock.io"
              width={520}
              height={177}
              priority
              className="block h-auto w-[min(100%,520px)] object-contain"
            />
          </div>
          <div className="-mt-2 w-full max-w-[560px] overflow-hidden lg:block lg:min-h-0 lg:flex-1">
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
        <section className="mx-auto h-fit w-full self-start rounded-[40px] bg-[#1B1B1B] px-6 py-12 text-white shadow-2xl sm:px-12 lg:mt-[60px] lg:px-20 lg:py-20">
          <h1 className="mb-14 text-center text-2xl font-extrabold sm:text-3xl lg:text-4xl">
            BEM VINDO DE VOLTA!
          </h1>

          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="h-16 w-full rounded-full bg-[#F3EEDC] px-8 text-lg text-black placeholder:text-gray-500 outline-none focus:ring-2 focus:ring-[#7B2FF7]"
            />

            <div className="relative">
              <input
                type={mostrarSenha ? 'text' : 'password'}
                placeholder="Senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
                className="h-16 w-full rounded-full bg-[#F3EEDC] px-8 pr-16 text-lg text-black placeholder:text-gray-500 outline-none focus:ring-2 focus:ring-[#7B2FF7]"
              />

            <button
              type="button"
              onClick={() => setMostrarSenha(!mostrarSenha)}
              aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
              className="absolute right-7 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
            >
              {mostrarSenha ? (
                <EyeOff className="h-6 w-6" />
              ) : (
                <Eye className="h-6 w-6" />
              )}
            </button>
            </div>
            <div className="flex justify-center">
              <Link
                href="/recuperar-senha"
                className="text-sm text-white underline underline-offset-2 hover:text-[#9a5cff]"
              >
                Esqueceu sua senha?
              </Link>
            </div>

            <button
              type="submit"
              className="h-16 w-full rounded-full bg-purple-600 text-lg font-bold text-white transition hover:bg-purple-700"
            >
              {loading ? 'CARREGANDO...' : 'ENTRAR'}
            </button>
          </form>

          <p className="mt-8 text-sm text-gray-200 sm:text-base">
            Não possui uma conta?{' '}
            <Link
              href="/cadastro"
              className="font-semibold text-purple-600 underline underline-offset-2 hover:text-[#9a5cff]"
            >
              Cadastre-se
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}