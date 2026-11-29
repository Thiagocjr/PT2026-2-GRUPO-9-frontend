'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronLeft, KeyRound, X } from 'lucide-react';

type DadosSenha = { senhaAtual: string; novaSenha: string; confirmacaoNovaSenha: string };
type Props = { aberto: boolean; onFechar: () => void; onVoltar: () => void; onSalvar: (dados: DadosSenha) => Promise<void> };
const campo = 'w-full rounded-full bg-white px-4 py-3 text-sm text-gray-800 placeholder:text-gray-400 focus:outline focus:outline-2 focus:outline-purple-600';

export default function ModalAlterarSenha({ aberto, onFechar, onVoltar, onSalvar }: Props) {
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const primeiroCampo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (aberto) {
      setSenhaAtual(''); setNovaSenha(''); setConfirmacao(''); setErro('');
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(() => primeiroCampo.current?.focus());
      const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onFechar(); };
      document.addEventListener('keydown', onKeyDown);
      return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', onKeyDown); };
    }
  }, [aberto, onFechar]);

  if (!aberto) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!senhaAtual || !novaSenha || !confirmacao) return setErro('Preencha todos os campos.');
    if (novaSenha.length < 8 || !/[a-z]/.test(novaSenha) || !/[A-Z]/.test(novaSenha) || !/\d/.test(novaSenha)) return setErro('A nova senha deve ter ao menos 8 caracteres, incluindo maiúscula, minúscula e número.');
    if (novaSenha !== confirmacao) return setErro('A confirmação não corresponde à nova senha.');
    if (novaSenha === senhaAtual) return setErro('A nova senha deve ser diferente da senha atual.');
    setErro(''); setEnviando(true);
    try { await onSalvar({ senhaAtual, novaSenha, confirmacaoNovaSenha: confirmacao }); onFechar(); }
    catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível alterar a senha.'); }
    finally { setEnviando(false); }
  }

  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onFechar(); }}>
    <form role="dialog" aria-modal="true" aria-labelledby="modal-senha-titulo" onSubmit={submit} className="relative w-full max-w-[480px] rounded-[28px] bg-[#ececec] px-7 pb-9 pt-11 shadow-xl sm:px-10">
      <h2 id="modal-senha-titulo" className="sr-only">Alterar senha</h2>
      <button type="button" onClick={onVoltar} aria-label="Voltar para edição do perfil" className="absolute left-4 top-4 rounded p-1 text-black hover:text-purple-700"><ChevronLeft className="h-7 w-7" strokeWidth={1.5} /></button>
      <button type="button" onClick={onFechar} aria-label="Fechar" className="absolute right-4 top-4 rounded p-1 text-black hover:text-purple-700"><X className="h-7 w-7" strokeWidth={1.5} /></button>
      <KeyRound aria-hidden="true" className="mx-auto h-16 w-16 text-[#6a38f3]" strokeWidth={1.8} />
      <div className="mt-7 flex flex-col gap-3">
        <input ref={primeiroCampo} className={campo} type="password" autoComplete="current-password" placeholder="Senha Antiga" aria-label="Senha antiga" value={senhaAtual} onChange={(event) => setSenhaAtual(event.target.value)} />
        <input className={campo} type="password" autoComplete="new-password" placeholder="Nova Senha" aria-label="Nova senha" value={novaSenha} onChange={(event) => setNovaSenha(event.target.value)} />
        <input className={campo} type="password" autoComplete="new-password" placeholder="Confirmar Senha" aria-label="Confirmar senha" value={confirmacao} onChange={(event) => setConfirmacao(event.target.value)} />
      </div>
      <p role="alert" className="mt-3 min-h-5 text-center text-xs text-red-600">{erro}</p>
      <button type="submit" disabled={enviando} className="mt-3 w-full rounded-full bg-[#6a38f3] py-2.5 text-sm text-white shadow-md hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-50">{enviando ? 'Salvando...' : 'Salvar Senha'}</button>
    </form>
  </div>;
}
