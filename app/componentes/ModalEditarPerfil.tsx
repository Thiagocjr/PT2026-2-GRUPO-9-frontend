'use client';

import { useEffect, useRef, useState } from 'react';

type DadosPerfil = {
  nome: string;
  username: string;
  email: string;
  foto: File | null; // null = não trocou a foto
};

type ModalEditarPerfilProps = {
  aberto: boolean;
  onFechar: () => void;
  nomeInicial?: string;
  usernameInicial?: string;
  emailInicial?: string;
  fotoInicial?: string; // URL da foto atual
  onSalvar: (dados: DadosPerfil) => void | Promise<void>;
  onAlterarSenha?: () => void;
  onDeletarConta?: () => void | Promise<void>;
};

const campoClasse =
  'w-full rounded-full bg-white px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:outline focus:outline-2 focus:outline-purple-600';

export default function ModalEditarPerfil({
  aberto,
  onFechar,
  nomeInicial = '',
  usernameInicial = '',
  emailInicial = '',
  fotoInicial,
  onSalvar,
  onAlterarSenha,
  onDeletarConta,
}: ModalEditarPerfilProps) {
  const [nome, setNome] = useState(nomeInicial);
  const [username, setUsername] = useState(usernameInicial);
  const [email, setEmail] = useState(emailInicial);
  const [foto, setFoto] = useState<File | null>(null);
  const [previewFoto, setPreviewFoto] = useState<string | undefined>(fotoInicial);
  const [enviando, setEnviando] = useState(false);
  const inputFotoRef = useRef<HTMLInputElement>(null);

  // Reinicia os campos sempre que o modal abre
  useEffect(() => {
    if (aberto) {
      setNome(nomeInicial);
      setUsername(usernameInicial);
      setEmail(emailInicial);
      setFoto(null);
      setPreviewFoto(fotoInicial);
    }
  }, [aberto, nomeInicial, usernameInicial, emailInicial, fotoInicial]);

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

  // Libera da memória a URL temporária da foto escolhida
  useEffect(() => {
    return () => {
      if (previewFoto && previewFoto.startsWith('blob:')) {
        URL.revokeObjectURL(previewFoto);
      }
    };
  }, [previewFoto]);

  if (!aberto) return null;

  function aoEscolherFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    if (!arquivo.type.startsWith('image/')) return;
    setFoto(arquivo);
    setPreviewFoto(URL.createObjectURL(arquivo));
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    try {
      await onSalvar({ nome, username, email, foto });
      onFechar();
    } finally {
      setEnviando(false);
    }
  }

  async function handleDeletarConta() {
    if (!onDeletarConta) return;
    const confirmou = window.confirm(
      'Tem certeza que deseja deletar sua conta? Essa ação não pode ser desfeita.'
    );
    if (!confirmou) return;
    setEnviando(true);
    try {
      await onDeletarConta();
      onFechar();
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onFechar}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-label="Editar perfil"
        onSubmit={handleSalvar}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm rounded-3xl bg-[#ececec] px-8 py-10"
      >
        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar"
          className="absolute right-5 top-4 rounded p-1 text-black hover:text-purple-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-600"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M4 4l16 16M20 4L4 20" />
          </svg>
        </button>

        {/* Foto de perfil */}
        <div className="relative mx-auto h-24 w-24">
          <div className="h-24 w-24 overflow-hidden rounded-full bg-gray-300">
            {previewFoto ? (
              // <img> comum porque o preview é uma URL temporária (blob:)
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewFoto} alt="Foto de perfil" className="h-full w-full object-cover" />
            ) : (
              <svg viewBox="0 0 24 24" className="h-full w-full text-gray-400" fill="currentColor">
                <circle cx="12" cy="9" r="4" />
                <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" />
              </svg>
            )}
          </div>

          <button
            type="button"
            onClick={() => inputFotoRef.current?.click()}
            aria-label="Trocar foto de perfil"
            className="absolute -bottom-1 left-1/2 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full bg-white text-black shadow hover:text-purple-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-600"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M9 3L7.2 5H4a2 2 0 00-2 2v11a2 2 0 002 2h16a2 2 0 002-2V7a2 2 0 00-2-2h-3.2L15 3H9zm3 14.5A4.5 4.5 0 1112 8.5a4.5 4.5 0 010 9z" />
              <circle cx="12" cy="13" r="2.8" />
            </svg>
          </button>

          <input
            ref={inputFotoRef}
            type="file"
            accept="image/*"
            onChange={aoEscolherFoto}
            className="hidden"
          />
        </div>

        {/* Campos */}
        <div className="mt-8 flex flex-col gap-3">
          <input
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Nome"
            aria-label="Nome"
            required
            className={campoClasse}
          />
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username"
            aria-label="Username"
            required
            className={campoClasse}
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            aria-label="Email"
            required
            className={campoClasse}
          />
        </div>

        {/* Ações */}
        <div className="mt-8 flex flex-col gap-2">
          {onDeletarConta && (
            <button
              type="button"
              onClick={handleDeletarConta}
              disabled={enviando}
              className="w-full rounded-full border border-red-600 py-1.5 text-sm text-red-600 hover:bg-red-600 hover:text-white disabled:opacity-50"
            >
              Deletar conta
            </button>
          )}
          {onAlterarSenha && (
            <button
              type="button"
              onClick={onAlterarSenha}
              disabled={enviando}
              className="w-full rounded-full border border-purple-600 py-1.5 text-sm text-purple-700 hover:bg-purple-600 hover:text-white disabled:opacity-50"
            >
              Alterar senha
            </button>
          )}
          <button
            type="submit"
            disabled={enviando}
            className="w-full rounded-full bg-purple-700 py-1.5 text-sm text-white shadow-md hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {enviando ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </div>
  );
}