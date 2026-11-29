'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getCurrentUser, type AuthenticatedUser } from '../services/authService';

export type EstadoSessaoLoja =
  | { status: 'checking' }
  | { status: 'visitor' }
  | { status: 'authenticated'; userId: number; user: AuthenticatedUser };

export function useSessaoLoja(ownerId?: number) {
  const [session, setSession] = useState<EstadoSessaoLoja>({ status: 'checking' });
  const validationId = useRef(0);

  const validateSession = useCallback(async () => {
    const currentValidationId = ++validationId.current;
    const token = typeof window === 'undefined' ? null : localStorage.getItem('@App:token');

    if (!token) {
      setSession({ status: 'visitor' });
      return;
    }

    setSession({ status: 'checking' });
    try {
      const user = await getCurrentUser();
      const validUser = user && Number.isInteger(user.id) ? user : null;
      if (currentValidationId === validationId.current) {
        setSession(validUser ? { status: 'authenticated', userId: validUser.id, user: validUser } : { status: 'visitor' });
      }
    } catch {
      if (currentValidationId === validationId.current) setSession({ status: 'visitor' });
    }
  }, []);

  useEffect(() => {
    void validateSession();
    window.addEventListener('popstate', validateSession);
    window.addEventListener('pageshow', validateSession);
    window.addEventListener('storage', validateSession);
    window.addEventListener('stockio:auth-change', validateSession);
    return () => {
      validationId.current += 1;
      window.removeEventListener('popstate', validateSession);
      window.removeEventListener('pageshow', validateSession);
      window.removeEventListener('storage', validateSession);
      window.removeEventListener('stockio:auth-change', validateSession);
    };
  }, [validateSession]);

  const authenticated = session.status === 'authenticated';
  return {
    status: session.status,
    userId: authenticated ? session.userId : null,
    user: authenticated ? session.user : null,
    authenticated,
    isOwner: authenticated && ownerId !== undefined && session.userId === ownerId,
  };
}
