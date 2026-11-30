'use client';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Image from 'next/image';
import { Camera, UserRound, X } from 'lucide-react';

export type DadosPerfil = { nome: string; username: string; email: string; foto: File | null };
type Props = {
  aberto: boolean;
  onFechar: () => void;
  nomeInicial: string;
  usernameInicial: string;
  email: string;
  fotoInicial?: string | null;
  onSalvar: (dados: DadosPerfil) => Promise<void>;
  onAlterarSenha: () => void;
};
const campo = 'w-full rounded-full bg-white px-5 py-3 text-sm text-gray-800 placeholder:text-gray-400 focus:outline focus:outline-2 focus:outline-purple-600';

export default function ModalEditarPerfil({ aberto, onFechar, nomeInicial, usernameInicial, email, fotoInicial, onSalvar, onAlterarSenha }: Props) {
  const [nome, setNome] = useState(nomeInicial);
  const [username, setUsername] = useState(usernameInicial);
  const [emailAtual, setEmailAtual] = useState(email);
  const [foto, setFoto] = useState<File | null>(null);
  const [previewFoto, setPreviewFoto] = useState<string | null>(fotoInicial ?? null);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const inputFotoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!aberto) return;
    setNome(nomeInicial); setUsername(usernameInicial); setEmailAtual(email); setFoto(null); setPreviewFoto(fotoInicial ?? null); setErro('');
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onFechar(); };
    document.addEventListener('keydown', onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', onKeyDown); };
  }, [aberto, nomeInicial, usernameInicial, email, onFechar]);

  useEffect(() => {
    if (!foto) {
      setPreviewFoto(fotoInicial ?? null);
      return;
    }
    const previewUrl = URL.createObjectURL(foto);
    setPreviewFoto(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [foto, fotoInicial]);

  if (!aberto) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setErro(''); setEnviando(true);
    try { await onSalvar({ nome, username, email: emailAtual.trim().toLowerCase(), foto }); onFechar(); }
    catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar o perfil.'); }
    finally { setEnviando(false); }
  }

  function escolherFoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErro('Escolha uma imagem JPEG, PNG ou WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErro('A imagem pode ter no máximo 5 MB.');
      return;
    }
    setErro('');
    setFoto(file);
  }

  return <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onFechar(); }}>
    <form role="dialog" aria-modal="true" aria-labelledby="modal-editar-perfil-titulo" onSubmit={submit} className="relative w-full max-w-[480px] rounded-[28px] bg-[#ececec] px-7 pb-8 pt-9 shadow-xl sm:px-10">
      <button type="button" onClick={onFechar} aria-label="Fechar" className="absolute right-4 top-4 rounded p-1 text-black hover:text-purple-700"><X className="h-7 w-7" strokeWidth={1.5} /></button>
      <h2 id="modal-editar-perfil-titulo" className="text-center text-2xl font-medium text-black">Editar perfil</h2>
      <div className="relative mx-auto mt-5 grid h-24 w-24 place-items-center overflow-hidden rounded-full bg-[#d9d2b8] text-white">
        {previewFoto ? <Image src={previewFoto} alt={foto ? 'Prévia da nova foto de perfil' : 'Foto atual do perfil'} fill unoptimized sizes="96px" className="object-cover" /> : <UserRound aria-hidden="true" className="h-12 w-12" strokeWidth={1.3} />}
        <input ref={inputFotoRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={escolherFoto} className="sr-only" aria-label="Selecionar foto de perfil" />
        <button type="button" onClick={() => inputFotoRef.current?.click()} disabled={enviando} aria-label={foto ? 'Alterar imagem selecionada' : 'Adicionar ou alterar foto de perfil'} className="absolute bottom-0 right-0 grid h-8 w-8 place-items-center rounded-full bg-white text-black shadow hover:text-purple-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 disabled:opacity-50"><Camera aria-hidden="true" className="h-4 w-4" /></button>
      </div>
      <div className="mt-6 flex flex-col gap-3">
        <label className="sr-only" htmlFor="perfil-edit-nome">Nome</label>
        <input id="perfil-edit-nome" className={campo} value={nome} onChange={(event) => setNome(event.target.value)} placeholder="Nome" minLength={2} maxLength={100} required />
        <label className="sr-only" htmlFor="perfil-edit-username">Username</label>
        <input id="perfil-edit-username" className={campo} value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Username" pattern="[a-zA-Z0-9_-]{3,30}" title="Use de 3 a 30 caracteres: letras, números, hífen ou underline." required />
        <label className="sr-only" htmlFor="perfil-edit-email">Email</label>
        <input id="perfil-edit-email" className={campo} type="email" value={emailAtual} onChange={(event) => setEmailAtual(event.target.value)} placeholder="Email" autoComplete="email" maxLength={254} required aria-describedby="perfil-email-dica" />
        {emailAtual.trim().toLowerCase() !== email.toLowerCase() && <p id="perfil-email-dica" className="-mt-2 px-5 text-xs text-gray-500">Após salvar, use o novo e-mail para entrar na sua conta.</p>}
      </div>
      {erro && <p role="alert" className="mt-3 text-center text-sm text-red-700">{erro}</p>}
      <div className="mt-6 flex flex-col gap-2.5">
        <button type="button" onClick={onAlterarSenha} disabled={enviando} className="w-full rounded-full border border-[#6a38f3] py-2.5 text-sm text-[#6a38f3] hover:bg-[#6a38f3] hover:text-white disabled:opacity-50">Alterar senha</button>
        <button type="submit" disabled={enviando} className="w-full rounded-full bg-[#6a38f3] py-2.5 text-sm text-white shadow-md hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-50">{enviando ? 'Salvando...' : 'Salvar'}</button>
      </div>
    </form>
  </div>;
}
