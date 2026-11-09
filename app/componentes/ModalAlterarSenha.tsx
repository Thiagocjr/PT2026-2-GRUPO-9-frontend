'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronLeft, KeyRound, X } from 'lucide-react';

type DadosSenha = {
  senhaAtual: string;
  novaSenha: string;
  confirmacaoNovaSenha: string;
};

type ModalAlterarSenhaProps = {
  aberto: boolean;
  onFechar: () => void;
  onVoltar?: () => void; // seta "<": volta para o modal de editar perfil
  onSalvar: (dados: DadosSenha) => void | Promise<void>;
};

const TAMANHO_MINIMO = 8;

const campoClasse =
  'w-full rounded-full bg-white px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:outline focus:outline-2 focus:outline-purple-600';

export default function ModalAlterarSenha({
  aberto,
  onFechar,
  onVoltar,
  onSalvar,
}: ModalAlterarSenhaProps) {
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacaoNovaSenha, setConfirmacaoNovaSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Ao abrir: limpa os campos e o erro, e foca no primeiro campo
  useEffect(() => {
    if (aberto) {
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmacaoNovaSenha('');
      setErro('');
      inputRef.current?.focus();
    }
  }, [aberto]);

  // Esc fecha o modal e o scroll da página fica travado enquanto ele está aberto
  useEffect(() => {
    if (!aberto) return;

    const aoPressionar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar();
    };
    document.addEventListener('keydown', aoPressionar);
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', aoPressionar);
      document.body.style.overflow = overflowAnterior;
    };
  }, [aberto, onFechar]);

  // Retorna a mensagem de erro, ou '' se estiver tudo certo
  function validar(): string {
    if (!senhaAtual || !novaSenha || !confirmacaoNovaSenha) {
      return 'Preencha todos os campos.';
    }
    if (novaSenha.length < TAMANHO_MINIMO) {
      return `A nova senha precisa ter pelo menos ${TAMANHO_MINIMO} caracteres.`;
    }
    if (novaSenha !== confirmacaoNovaSenha) {
      return 'A confirmação não é igual à nova senha.';
    }
    if (novaSenha === senhaAtual) {
      return 'A nova senha precisa ser diferente da senha atual.';
    }
    return '';
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const mensagem = validar();
    if (mensagem) {
      setErro(mensagem);
      return;
    }

    setErro('');
    setEnviando(true);
    try {
      await onSalvar({ senhaAtual, novaSenha, confirmacaoNovaSenha });
      onFechar();
    } catch (e) {
      // Ex.: o servidor respondeu que a senha atual está incorreta
      setErro(e instanceof Error ? e.message : 'Não foi possível alterar a senha.');
    } finally {
      setEnviando(false);
    }
  }

  if (!aberto) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onFechar} // clicar no fundo fecha
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-label="Alterar senha"
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()} // clicar dentro não fecha
        className="relative w-full max-w-sm rounded-3xl bg-[#ececec] px-8 pb-10 pt-12"
      >
        {onVoltar && (
          <button
            type="button"
            onClick={onVoltar}
            aria-label="Voltar"
            className="absolute left-5 top-5 rounded p-1 text-black hover:text-purple-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-600"
          >
            <ChevronLeft className="h-7 w-7" strokeWidth={1.5} />
          </button>
        )}

        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar"
          className="absolute right-5 top-5 rounded p-1 text-black hover:text-purple-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-600"
        >
          <X className="h-7 w-7" strokeWidth={1.5} />
        </button>

        <KeyRound className="mx-auto h-20 w-20 text-purple-600" strokeWidth={2} aria-hidden="true" />

        <div className="mt-8 flex flex-col gap-3">
          <input
            ref={inputRef}
            className={campoClasse}
            type="password"
            autoComplete="current-password"
            placeholder="Senha Antiga"
            aria-label="Senha antiga"
            value={senhaAtual}
            onChange={(event) => setSenhaAtual(event.target.value)}
          />
          <input
            className={campoClasse}
            type="password"
            autoComplete="new-password"
            placeholder="Nova Senha"
            aria-label="Nova senha"
            value={novaSenha}
            onChange={(event) => setNovaSenha(event.target.value)}
          />
          <input
            className={campoClasse}
            type="password"
            autoComplete="new-password"
            placeholder="Confirmar Senha"
            aria-label="Confirmar senha"
            value={confirmacaoNovaSenha}
            onChange={(event) => setConfirmacaoNovaSenha(event.target.value)}
          />
        </div>

        {/* Espaço reservado para o erro, assim o layout não "pula" quando ele aparece */}
        <p role="alert" className="mt-3 min-h-5 text-center text-xs text-red-600">
          {erro}
        </p>

        <button
          type="submit"
          disabled={enviando}
          className="mt-4 w-full rounded-full bg-purple-700 py-2 text-sm text-white shadow-md hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {enviando ? 'Salvando...' : 'Salvar Senha'}
        </button>
      </form>
    </div>
  );
}