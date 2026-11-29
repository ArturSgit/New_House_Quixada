'use client';
import Link from 'next/link';
import { brl, dist } from '@/lib/api';

export default function PropertyCard({ r, fav, onFav, distanceOrigin = 'da UFC' }: { r: any; fav?: boolean; onFav?: () => void; distanceOrigin?: string }) {
  return (
    <div className="card p-0 overflow-hidden">
      <div className="relative aspect-video bg-bg">
        {r.foto ? <img src={r.foto} alt={r.titulo} className="h-full w-full object-cover" /> : <div className="h-full grid place-items-center text-slate-500 text-sm">Sem foto</div>}
        <span className="badge bg-primary/90 absolute left-3 top-3">{r.tipoVaga.replace('_', ' ')}</span>
        {onFav && <button onClick={onFav} aria-label="Favoritar" className="absolute right-3 top-3 text-xl" style={{ color: fav ? '#F43F5E' : '#fff' }}>{fav ? '♥' : '♡'}</button>}
      </div>
      <div className="p-4 space-y-2">
        <Link href={`/imoveis/${r.id}`} className="font-semibold hover:text-primary block">{r.titulo} · {r.nome}</Link>
        {r.tipoImovel && <span className="badge bg-line">{r.tipoImovel}</span>}
        <div className="text-lg font-bold">{brl(r.valorMensal)}<span className="text-xs text-slate-400 font-normal">/mês</span></div>
        <div className="flex flex-wrap gap-2 text-xs text-slate-300">
          {r.contasInclusas?.length > 0 && <span className="badge bg-line">{r.contasInclusas.join('/')} inclusas</span>}
          {r.distanciaM != null && <span className="badge bg-line">{dist(r.distanciaM, distanceOrigin)}</span>}
          {r.distanciasM && (
            <p className="w-full text-[11px] text-slate-400">
              FECLESC / UECE: {dist(r.distanciasM.UECE, 'da UECE')} · UFC: {dist(r.distanciasM.UFC, 'da UFC')} · Rodoviária: {dist(r.distanciasM.RODOVIARIA, 'da Rodoviária')}
            </p>
          )}
          {r.compat != null && <span className="badge bg-ok/20 text-ok">{r.compat}% compatível</span>}
          {r.totalAvaliacoes > 0 && r.avaliacaoMedia != null && <span className="badge bg-warn/20 text-warn">★ {Number(r.avaliacaoMedia).toFixed(1)} ({r.totalAvaliacoes})</span>}
          {r.verificado && <span className="badge bg-primary/20 text-primary">✓ Verificado</span>}
        </div>
      </div>
    </div>
  );
}
