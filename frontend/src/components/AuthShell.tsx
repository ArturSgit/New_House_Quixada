import type { ReactNode } from 'react';

const FEATURES = [
  {
    title: 'Fotos auditadas',
    description: 'Saiba o que esperar antes de visitar.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2.5" />
        <circle cx="8.5" cy="9.5" r="1.5" />
        <path d="m21 15-4.5-4.5a1.5 1.5 0 0 0-2.12 0L7 18" />
      </svg>
    ),
  },
  {
    title: 'Proprietários verificados',
    description: 'Pessoas reais, vínculos confirmados.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
        <path d="M5 12.5 9.5 17 19 7.5" />
      </svg>
    ),
  },
  {
    title: 'Filtros por estilo de vida',
    description: 'Encontre uma casa que combina com você.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
        <path d="M4 7h16" />
        <path d="M4 12h16" />
        <path d="M4 17h16" />
        <circle cx="9" cy="7" r="2" fill="#16233B" />
        <circle cx="15" cy="12" r="2" fill="#16233B" />
        <circle cx="10" cy="17" r="2" fill="#16233B" />
      </svg>
    ),
  },
];

/**
 * Shared two-column layout for authentication pages, displaying the
 * NewHouse Quixadá branding panel on the left and the page form on the right.
 */
export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="flex flex-col justify-between border-b border-line bg-[#0B1221] px-8 py-8 sm:px-12 lg:border-b-0 lg:border-r lg:px-16 lg:py-10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-md shadow-primary/20">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
              <path d="M3 10.5 12 3l9 7.5" />
              <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
              <path d="M9.5 21v-6a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v6" />
            </svg>
          </div>
          <span className="text-lg font-bold tracking-tight text-white">NewHouse Quixadá</span>
        </div>

        <div className="my-12 max-w-lg lg:my-auto lg:py-12">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-400">
            Um novo começo em Quixadá
          </p>
          <h1 className="mt-4 text-3xl font-bold leading-[1.12] tracking-tight text-white sm:text-4xl lg:text-[42px]">
            Moradia universitária segura e verificada
          </h1>
          <p className="mt-5 text-base leading-relaxed text-slate-400 sm:text-lg">
            Mais tranquilidade para morar.
            <br />
            Mais espaço para viver a universidade.
          </p>

          <ul className="mt-9 space-y-5">
            {FEATURES.map((item) => (
              <li key={item.title} className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#1E3256] bg-[#16233B] text-blue-400">
                  {item.icon}
                </span>
                <div>
                  <p className="text-[15px] font-semibold text-white">{item.title}</p>
                  <p className="mt-0.5 text-sm text-slate-400">{item.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500">
          Feito para a vida universitária · Ceará
        </p>
      </section>

      <section className="grid place-items-center px-6 py-12 sm:px-8">
        {children}
      </section>
    </main>
  );
}
