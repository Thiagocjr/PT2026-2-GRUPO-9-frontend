'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { requestForgotPassword } from '@/src/services/authService';
import LayoutAuth, { estiloBotao, estiloCampo, estiloErro, estiloSucesso, mensagemDaApi } from '../componentes/auth/LayoutAuth';

export default function EsqueciSenha() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setErro('');
    setSucesso('');
    try {
      const resposta = await requestForgotPassword({ email: email.trim() });
      // Mensagem genérica do servidor: não revela se o e-mail tem conta.
      setSucesso(resposta?.message || 'Se o e-mail informado estiver cadastrado, você receberá um link para redefinir sua senha.');
    } catch (error: unknown) {
      setErro(mensagemDaApi(error, 'Não foi possível enviar o link agora. Tente novamente em instantes.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <LayoutAuth titulo="ESQUECEU SUA SENHA?">
      <p className="mb-8 text-center text-sm text-gray-200 sm:text-base">
        Adicione seu e-mail para enviarmos um link de recuperação para ele.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {erro && <div role="alert" className={estiloErro}>{erro}</div>}
        {sucesso && (
          <div role="status" className={estiloSucesso}>
            {sucesso}
            <span className="mt-1 block text-xs font-normal text-gray-300">O link expira em 30 minutos. Confira também a caixa de spam.</span>
          </div>
        )}

        <label htmlFor="email-recuperacao" className="sr-only">E-mail</label>
        <input
          id="email-recuperacao"
          type="email"
          placeholder="Email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          maxLength={254}
          disabled={loading}
          className={estiloCampo}
        />

        <button type="submit" disabled={loading || !email.trim()} className={estiloBotao}>
          {loading ? 'ENVIANDO...' : sucesso ? 'REENVIAR LINK' : 'ENVIAR LINK'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-200 sm:text-base">
        Lembrou a senha?{' '}
        <Link href="/login" className="font-semibold text-purple-600 hover:text-[#9a5cff]">
          Voltar para o login
        </Link>
      </p>
    </LayoutAuth>
  );
}
