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
    if (!getToken()) { setLoading(false); if (required) router.replace('/login'); return; }
    api('/auth/me')
      .then(({ token, ...u }) => {
        setToken(token);
        if (required && !required.includes(u.role)) router.replace('/catalogo');
        else setUser(u);
      })
      .catch(() => { clearToken(); if (required) router.replace('/login'); })
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line
  return { user, loading };
}
