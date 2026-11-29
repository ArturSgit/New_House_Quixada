'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, clearToken, getToken, setToken } from './api';

export type Role = 'ESTUDANTE' | 'PROPRIETARIO' | 'ADMIN';

/** Carrega o usuário logado. Com `required`, redireciona para /login se não houver sessão ou papel. */
export function useUser(required?: Role[]) {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  useEffect(() => {
    const sessionToken = getToken();
    if (!sessionToken) { setLoading(false); if (required) router.replace('/login'); return; }
    let active = true;
    api('/auth/me')
      .then(({ token, ...u }) => {
        if (!active || getToken() !== sessionToken) return;
        setToken(token);
        if (required && !required.includes(u.role)) router.replace('/catalogo');
        else setUser(u);
      })
      .catch(() => {
        if (!active || getToken() !== sessionToken) return;
        clearToken();
        if (required) router.replace('/login');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []); // eslint-disable-line
  return { user, loading };
}
