'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, clearToken } from '@/lib/api';

const LINKS: Record<string, [string, string][]> = {
  ESTUDANTE: [['Catálogo', '/catalogo'], ['Favoritos', '/favoritos'], ['Minhas visitas', '/visitas'], ['Avaliações', '/avaliacoes'], ['Mensagens', '/mensagens'], ['Minha conta', '/conta']],
  PROPRIETARIO: [['Dashboard', '/proprietario'], ['Criar Anúncio', '/proprietario/novo'], ['Minhas visitas', '/visitas'], ['Avaliações', '/avaliacoes'], ['Mensagens', '/mensagens'], ['Minha conta', '/conta']],
  ADMIN: [['Moderação', '/admin'], ['Minha conta', '/conta']],
};

export default function Navbar({ user }: { user: any }) {
  const path = usePathname();
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);
  const links = user ? LINKS[user.role] : [['Catálogo', '/catalogo']];
  const isVerified = user?.statusVerificacao === 'VERIFICADO';

  useEffect(() => {
    if (!user || !['ESTUDANTE', 'PROPRIETARIO'].includes(user.role)) {
      setUnreadCount(0);
      return;
    }

    let active = true;
    const refreshUnreadCount = async () => {
      try {
        const result = await api<{ count: number }>('/conversations/unread-count');
        if (active) setUnreadCount(result.count);
      } catch (error) {
        console.error('Não foi possível atualizar o indicador de mensagens não lidas.', error);
      }
    };
    const refresh = () => { void refreshUnreadCount(); };

    refresh();
    const interval = window.setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    window.addEventListener('messages:read', refresh);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('messages:read', refresh);
    };
  }, [user?.id, user?.role]);

  return (
    <header className="border-b border-line bg-surface/60 backdrop-blur sticky top-0 z-30">
      <div className="mx-auto max-w-[1200px] flex items-center gap-8 px-6 h-16">
        <Link href="/catalogo" className="inline-flex items-center gap-2 font-bold text-lg">
          {user?.fotoPerfil && <img src={user.fotoPerfil} alt="" className="h-8 w-8 rounded-full border border-line object-cover" />}
          <span>NewHouse <span className="text-primary">Quixadá</span></span>
        </Link>
        <nav className="flex flex-wrap items-center gap-4 text-sm">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className={`whitespace-nowrap ${path === href ? 'text-white font-medium' : 'text-slate-400 hover:text-white'}`}>
              {label}
              {href === '/mensagens' && unreadCount > 0 && (
                <span
                  role="img"
                  aria-label={`${unreadCount} mensagens não lidas`}
                  title={`${unreadCount} mensagens não lidas`}
                  className="ml-1 inline-block h-2 w-2 rounded-full bg-danger align-middle"
                />
              )}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm">
          {user ? (<>
            <span className="text-slate-300">{user.nome}</span>
            <span className="rounded-full border border-line px-2 py-0.5 text-[11px] text-slate-400">
              {isVerified ? 'Verificado' : 'Não verificado'}
            </span>
            <button className="btn-ghost" onClick={() => { clearToken(); router.push('/login'); }}>Sair</button>
          </>) : <Link href="/login" className="btn-primary">Entrar</Link>}
        </div>
      </div>
    </header>
  );
}
