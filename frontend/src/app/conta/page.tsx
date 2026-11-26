'use client';
import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { upload } from '@/lib/api';
import { useUser } from '@/lib/useUser';

const roleLabels: Record<string, string> = {
  ESTUDANTE: 'Estudante',
  PROPRIETARIO: 'Proprietário',
  ADMIN: 'Administrador',
};

const verificationLabels: Record<string, string> = {
  VERIFICADO: 'Verificado',
  PENDENTE_CORRECAO: 'Pendente de correção',
  EM_ANALISE: 'Em análise',
};

export default function Conta() {
  const { user, loading } = useUser(['ESTUDANTE', 'PROPRIETARIO', 'ADMIN']);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarError, setAvatarError] = useState('');
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [documentSent, setDocumentSent] = useState(false);
  const [documentError, setDocumentError] = useState('');
  const [documentBusy, setDocumentBusy] = useState(false);

  useEffect(() => {
    if (user) setAvatarUrl(user.fotoPerfil ?? '');
  }, [user?.fotoPerfil]);

  if (loading || !user) return <main className="p-8 text-center text-slate-400">Carregando conta...</main>;

  const hasDocument = documentSent || user.documentoEnviado;
  const isVerified = user.statusVerificacao === 'VERIFICADO';
  const documentLabel = user.role === 'ESTUDANTE'
    ? 'Declaração de matrícula ou atestado de vínculo'
    : 'Documento oficial com foto';
  const details = [
    ['Nome completo', user.nome],
    ['Telefone', user.telefone || 'Não informado'],
    ['E-mail', user.email],
    ['Perfil', roleLabels[user.role] ?? user.role],
    ['Validação da conta', verificationLabels[user.statusVerificacao] ?? user.statusVerificacao],
  ];

  const cpfLastFour = user.cpf?.replace(/\D/g, '').slice(-4);
  if (cpfLastFour) details.splice(1, 0, ['CPF', `***.***.***-${cpfLastFour}`]);
  if (user.role === 'ESTUDANTE') {
    details.push(['Universidade', user.universidade || 'Não informada']);
    details.push(['Matrícula', user.matricula || 'Não informada']);
    details.push(['Semestre de ingresso', user.semestreIngresso || 'Não informado']);
  }

  function chooseAvatar(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    if (!selected) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type)) {
      setAvatarError('Escolha uma imagem JPG, PNG ou WEBP.');
      setAvatarFile(null);
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      setAvatarError('A imagem deve ter no máximo 10 MB.');
      setAvatarFile(null);
      return;
    }
    setAvatarError('');
    setAvatarFile(selected);
  }

  async function saveAvatar() {
    if (!avatarFile) return setAvatarError('Escolha uma foto antes de salvar.');
    setAvatarError('');
    setAvatarBusy(true);
    try {
      const { url } = await upload('/uploads/avatar', avatarFile);
      setAvatarUrl(url);
      setAvatarFile(null);
    } catch (error) {
      setAvatarError(error instanceof Error ? error.message : 'Não foi possível enviar a foto.');
    } finally {
      setAvatarBusy(false);
    }
  }

  async function sendDocument() {
    if (!documentFile) return setDocumentError('Selecione um documento antes de enviar.');
    setDocumentError('');
    setDocumentBusy(true);
    try {
      await upload('/uploads/documento', documentFile);
      setDocumentSent(true);
      setDocumentFile(null);
    } catch (error) {
      setDocumentError(error instanceof Error ? error.message : 'Não foi possível enviar o documento.');
    } finally {
      setDocumentBusy(false);
    }
  }

  return (<>
    <Navbar user={{ ...user, fotoPerfil: avatarUrl }} />
    <main className="mx-auto max-w-[960px] space-y-6 px-6 py-8">
      <section className="card flex flex-col gap-6 sm:flex-row sm:items-center">
        <div className="grid h-28 w-28 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-bg text-3xl font-semibold text-primary">
          {avatarUrl
            ? <img src={avatarUrl} alt={`Foto de perfil de ${user.nome}`} className="h-full w-full object-cover" />
            : user.nome?.trim()?.[0]?.toLocaleUpperCase('pt-BR') ?? '?'}
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <p className="text-sm text-slate-400">Minha conta</p>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold">{user.nome}</h1>
              <span className="rounded-full border border-line px-2 py-0.5 text-[11px] text-slate-400">
                {isVerified ? 'Verificado' : 'Não verificado'}
              </span>
            </div>
            <p className="text-sm text-slate-400">Tipo de conta: {roleLabels[user.role] ?? user.role}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="btn-ghost inline-flex cursor-pointer items-center">
              Escolher foto
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={chooseAvatar}
              />
            </label>
            <button className="btn-primary" onClick={saveAvatar} disabled={avatarBusy || !avatarFile}>
              {avatarBusy ? 'Enviando...' : 'Salvar foto'}
            </button>
            {avatarFile && <span className="text-xs text-slate-400">{avatarFile.name}</span>}
          </div>
          {avatarError && <p role="alert" className="text-sm text-danger">{avatarError}</p>}
        </div>
      </section>

      <section className="card space-y-5">
        <h2 className="text-lg font-semibold">Informações pessoais</h2>
        <dl className="grid gap-4 sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label} className="rounded-lg bg-bg p-4">
              <dt className="text-xs text-slate-400">{label}</dt>
              <dd className="mt-1 break-words text-sm">{value}</dd>
            </div>
          ))}
        </dl>
        <div>
          <h3 className="text-sm font-medium">Hábitos e estilo de vida</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {user.estiloVida?.length
              ? user.estiloVida.map((habit: string) => <span key={habit} className="chip">{habit}</span>)
              : <span className="text-sm text-slate-400">Nenhum hábito informado.</span>}
          </div>
          {user.role === 'ESTUDANTE' && (
            <p className="mt-3 text-sm text-slate-300">
              Busca quarto compartilhado: {user.buscaCompartilhado ? 'Sim' : 'Não'}
            </p>
          )}
        </div>
      </section>

      <section className="card space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Documento de validação</h2>
          <p className="mt-1 text-sm text-slate-400">{documentLabel}</p>
          <p className="mt-2 text-sm">
            {hasDocument ? 'Documento enviado para análise.' : 'Ainda não enviado. Você pode anexá-lo agora ou voltar depois.'}
          </p>
        </div>
        {documentError && <p role="alert" className="rounded-lg bg-danger/15 p-3 text-sm text-danger">{documentError}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <label className="btn-ghost inline-flex cursor-pointer items-center">
            Escolher arquivo
            <input
              type="file"
              accept=".pdf,image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(event) => setDocumentFile(event.target.files?.[0] ?? null)}
            />
          </label>
          {documentFile && <span className="text-xs text-slate-400">{documentFile.name}</span>}
          <button className="btn-primary" onClick={sendDocument} disabled={documentBusy || !documentFile}>
            {documentBusy ? 'Enviando...' : hasDocument ? 'Substituir documento' : 'Enviar documento'}
          </button>
        </div>
      </section>
    </main>
  </>);
}
