import Image from 'next/image';
import type { ReactNode } from 'react';

/**
 * Shared two-column layout for authentication pages, displaying the
 * NewHouse Quixadá branding panel on the left and the page form on the right.
 */
export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="flex flex-col items-center justify-center border-b border-line px-8 py-12 text-center sm:px-12 lg:border-b-0 lg:border-r lg:px-20">
        <div className="w-full max-w-xl">
          <div className="flex items-center gap-4">
            <Image src="/logo-icone.svg" alt="" width={72} height={72} className="size-16 shrink-0 rounded-2xl shadow-lg" />
            <h1 className="text-3xl font-bold sm:text-4xl">NewHouse <span className="text-primary">Quixadá</span></h1>
          </div>
          <p className="mt-6 max-w-lg text-left text-xl leading-relaxed text-slate-300">Encontre seu lugar em Quixadá com mais segurança e praticidade. Seu novo lar começa aqui.</p>
          <ul className="mt-8 w-fit space-y-3 text-left text-slate-300">
            <li>✓ Fotos auditadas por moderadores</li>
            <li>✓ Proprietários verificados</li>
            <li>✓ Busca por bairro, rua e estilo de vida</li>
          </ul>
        </div>
      </section>
      <section className="grid place-items-center px-6 py-12 sm:px-8">
        {children}
      </section>
    </main>
  );
}
