'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearToken } from '@/lib/api';

const LINKS: Record<string, [string, string][]> = {
  ESTUDANTE: [['Catálogo', '/catalogo'], ['Favoritos', '/favoritos'], ['Mensagens', '/mensagens'], ['Minha conta', '/conta']],
  PROPRIETARIO: [['Dashboard', '/proprietario'], ['Criar Anúncio', '/proprietario/novo'], ['Mensagens', '/mensagens'], ['Minha conta', '/conta']],
  ADMIN: [['Moderação', '/admin'], ['Minha conta', '/conta']],
};

export default function Navbar({ user }: { user: any }) {
  const path = usePathname();
  const router = useRouter();
  const links = user ? LINKS[user.role] : [['Catálogo', '/catalogo']];
  return (
    <header className="border-b border-line bg-surface/60 backdrop-blur sticky top-0 z-30">
      <div className="mx-auto max-w-[1200px] flex items-center gap-8 px-6 h-16">
        <Link href="/catalogo" className="font-bold text-lg">NewHouse <span className="text-primary">Quixadá</span></Link>
        <nav className="flex gap-5 text-sm">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className={path === href ? 'text-white font-medium' : 'text-slate-400 hover:text-white'}>{label}</Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm">
          {user ? (<>
            <span className="text-slate-300">{user.nome}</span>
            {user.statusVerificacao !== 'VERIFICADO' && <span className="badge bg-warn/20 text-warn">{user.statusVerificacao === 'PENDENTE_CORRECAO' ? 'Pendente de correção' : 'Em análise'}</span>}
            <button className="btn-ghost" onClick={() => { clearToken(); router.push('/login'); }}>Sair</button>
          </>) : <Link href="/login" className="btn-primary">Entrar</Link>}
        </div>
      </div>
    </header>
  );
}
