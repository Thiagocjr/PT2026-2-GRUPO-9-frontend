'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { resetPassword } from '@/src/services/authService';
import LayoutAuth, { estiloBotao, estiloCampo, estiloErro, estiloSucesso, mensagemDaApi } from './LayoutAuth';

const FORMATO_TOKEN = /^[a-f0-9]{64}$/;
const SEGUNDOS_PARA_LOGIN = 5;

// Mesmas regras do backend (ResetPasswordDto).
function problemasDaSenha(senha: string) {
  const problemas: string[] = [];
  if (senha.length < 8) problemas.push('ter pelo menos 8 caracteres');
  if (!/[A-Z]/.test(senha)) problemas.push('uma letra maiúscula');
  if (!/[a-z]/.test(senha)) problemas.push('uma letra minúscula');
  if (!/\d/.test(senha)) problemas.push('um número');
  return problemas;
}

function CampoSenha({ id, label, value, onChange, disabled }: { id: string; label: string; value: string; onChange: (v: string) => void; disabled: boolean }) {
  const [visivel, setVisivel] = useState(false);
  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">{label}</label>
      <input
        id={id}
        type={visivel ? 'text' : 'password'}
        placeholder={label}
        autoComplete="new-password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        maxLength={100}
        disabled={disabled}
        className={`${estiloCampo} pr-16`}
      />
      <button
        type="button"
        onClick={() => setVisivel(!visivel)}
        aria-label={visivel ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`}
        className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
      >
        {visivel ? <EyeOff className="h-6 w-6" aria-hidden="true" /> : <Eye className="h-6 w-6" aria-hidden="true" />}
      </button>
    </div>
  );
}

function LinkInvalido({ mensagem }: { mensagem: string }) {
  return (
    <div className="flex flex-col gap-5">
      <div role="alert" className={estiloErro}>{mensagem}</div>
      <Link href="/esqueci-senha" className={`${estiloBotao} grid place-items-center`}>SOLICITAR NOVO LINK</Link>
      <p className="text-center text-sm text-gray-200 sm:text-base">
        <Link href="/login" className="font-semibold text-purple-600 hover:text-[#9a5cff]">Voltar para o login</Link>
      </p>
    </div>
  );
}

export default function FormRedefinirSenha({ token }: { token: string }) {
  const router = useRouter();
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [linkInvalido, setLinkInvalido] = useState(FORMATO_TOKEN.test(token) ? '' : 'Este link de redefinição é inválido ou está incompleto. Solicite um novo link.');
  const [sucesso, setSucesso] = useState('');

  // Depois de redefinir, volta sozinho para o login (o link também fica disponível).
  useEffect(() => {
    if (!sucesso) return;
    const timer = window.setTimeout(() => router.replace('/login'), SEGUNDOS_PARA_LOGIN * 1000);
    return () => window.clearTimeout(timer);
  }, [sucesso, router]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;

    const problemas = problemasDaSenha(senha);
    if (problemas.length) {
      setErro(`A nova senha precisa ${problemas.join(', ')}.`);
      return;
    }
    if (senha !== confirmacao) {
      setErro('As senhas não coincidem.');
      return;
    }

    setLoading(true);
    setErro('');
    try {
      const resposta = await resetPassword({ token, newPassword: senha });
      setSenha('');
      setConfirmacao('');
      setSucesso(resposta?.message || 'Senha redefinida com sucesso.');
    } catch (error: unknown) {
      const mensagem = mensagemDaApi(error, 'Não foi possível redefinir a senha. Tente novamente.');
      // Erros do token (inválido, expirado ou já usado) pedem um novo link.
      if (/link/i.test(mensagem)) setLinkInvalido(mensagem);
      else setErro(mensagem);
    } finally {
      setLoading(false);
    }
  }

  if (sucesso) {
    return (
      <LayoutAuth titulo="SENHA REDEFINIDA!">
        <div className="flex flex-col gap-5">
          <div role="status" className={estiloSucesso}>
            {sucesso}
            <span className="mt-1 block text-xs font-normal text-gray-300">Você será levado ao login em {SEGUNDOS_PARA_LOGIN} segundos.</span>
          </div>
          <Link href="/login" className={`${estiloBotao} grid place-items-center`}>VOLTAR PARA O LOGIN</Link>
        </div>
      </LayoutAuth>
    );
  }

  if (linkInvalido) {
    return (
      <LayoutAuth titulo="LINK INVÁLIDO">
        <LinkInvalido mensagem={linkInvalido} />
      </LayoutAuth>
    );
  }

  return (
    <LayoutAuth titulo="CRIE UMA NOVA SENHA">
      <p className="mb-8 text-center text-sm text-gray-200 sm:text-base">
        Use pelo menos 8 caracteres, com letra maiúscula, letra minúscula e número.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {erro && <div role="alert" className={estiloErro}>{erro}</div>}

        <CampoSenha id="nova-senha" label="Nova senha" value={senha} onChange={setSenha} disabled={loading} />
        <CampoSenha id="confirmar-senha" label="Confirmar nova senha" value={confirmacao} onChange={setConfirmacao} disabled={loading} />

        <button type="submit" disabled={loading || !senha || !confirmacao} className={estiloBotao}>
          {loading ? 'SALVANDO...' : 'REDEFINIR SENHA'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-200 sm:text-base">
        <Link href="/login" className="font-semibold text-purple-600 hover:text-[#9a5cff]">Voltar para o login</Link>
      </p>
    </LayoutAuth>
  );
}
