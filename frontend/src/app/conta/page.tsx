'use client';
import { useState } from 'react';
import Navbar from '@/components/Navbar';
import { upload } from '@/lib/api';
import { useUser } from '@/lib/useUser';

export default function Conta() {
  const { user, loading } = useUser(['ESTUDANTE', 'PROPRIETARIO', 'ADMIN']);
  const [file, setFile] = useState<File | null>(null);
  const [documentoEnviado, setDocumentoEnviado] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading || !user) return <main className="p-8 text-center text-slate-400">Carregando conta...</main>;

  async function sendDocument() {
    if (!file) return setError('Selecione um documento antes de enviar.');
    setError('');
    setBusy(true);
    try {
      await upload('/uploads/documento', file);
      setDocumentoEnviado(true);
      setFile(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const hasDocument = documentoEnviado || user.documentoEnviado;
  const documentLabel = user.role === 'ESTUDANTE'
    ? 'Declaração de matrícula ou atestado de vínculo'
    : 'Documento oficial com foto';

  return (<>
    <Navbar user={user} />
    <main className="mx-auto max-w-[800px] space-y-6 px-6 py-8">
      <section className="card space-y-4">
        <h1 className="text-xl font-semibold">Minha conta</h1>
        <div>
          <p className="font-medium">{user.nome}</p>
          <p className="text-sm text-slate-400">{user.email}</p>
        </div>
        <div className="border-t border-line pt-4">
          <h2 className="font-medium">Documento de validação</h2>
          <p className="mt-1 text-sm text-slate-400">{documentLabel}</p>
          <p className="mt-2 text-sm">{hasDocument ? 'Documento enviado para análise.' : 'Ainda não enviado. Você pode anexá-lo agora ou voltar depois.'}</p>
          {error && <p role="alert" className="mt-3 rounded-lg bg-danger/15 p-3 text-sm text-danger">{error}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept=".pdf,image/jpeg,image/png,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <button className="btn-primary" onClick={sendDocument} disabled={busy || !file}>
              {busy ? 'Enviando...' : hasDocument ? 'Substituir documento' : 'Enviar documento'}
            </button>
          </div>
        </div>
      </section>
    </main>
  </>);
}
