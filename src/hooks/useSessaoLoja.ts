'use client';

import { useEffect, useState } from 'react';
import { getCurrentUser, type AuthenticatedUser } from '../services/authService';

export type EstadoSessaoLoja =
  | { status: 'checking' }
  | { status: 'visitor' }
  | { status: 'authenticated'; userId: number; user: AuthenticatedUser };

export function useSessaoLoja(ownerId?: number) {
  const [session, setSession] = useState<EstadoSessaoLoja>({ status: 'checking' });

  useEffect(() => {
    let active = true;
    const token = typeof window === 'undefined' ? null : localStorage.getItem('@App:token');

    Promise.resolve(token)
      .then((storedToken) => storedToken ? getCurrentUser() : null)
      .then((user) => {
        const validUser = user && Number.isInteger(user.id) ? user : null;
        if (active) {
          setSession(validUser === null ? { status: 'visitor' } : { status: 'authenticated', userId: validUser.id, user: validUser });
        }
      })
      .catch(() => { if (active) setSession({ status: 'visitor' }); });

    return () => { active = false; };
  }, []);

  const authenticated = session.status === 'authenticated';
  return {
    status: session.status,
    userId: authenticated ? session.userId : null,
    user: authenticated ? session.user : null,
    authenticated,
    isOwner: authenticated && ownerId !== undefined && session.userId === ownerId,
  };
}
