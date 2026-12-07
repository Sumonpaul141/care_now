'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { setAuthHandlers } from '@/common/api/api-client';
import { endpoints } from '@/common/api/endpoints';
import { API_BASE_URL } from '@/common/constants/app.constants';
import type { ApiSuccessResponse } from '@/common/types/api-response.types';
import type { AuthSession, AuthTokens, AuthUser } from '@/common/types/auth.types';
import { getProfile, revokeSession } from '@/features/auth/api/auth.api';
import { AUTH_TOKENS_KEY, clearTokens, readTokens, writeTokens } from '@/features/auth/lib/auth-storage';
import {
  clearOtpChallenge,
  clearPasswordReset,
} from '@/features/auth/lib/auth-session-storage';

export type SessionStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface SessionContextValue {
  user: AuthUser | null;
  status: SessionStatus;
  isAuthenticated: boolean;
  signIn: (session: AuthSession) => void;
  signOut: () => Promise<void>;
  updateUser: (user: AuthUser) => void;
  /** Rotates tokens and reloads the profile (used when the role changed server-side). */
  refreshSession: () => Promise<AuthUser | null>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const tokensRef = useRef<AuthTokens | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<SessionStatus>('loading');

  const storeTokens = useCallback((tokens: AuthTokens | null) => {
    tokensRef.current = tokens;
    if (tokens) writeTokens(tokens);
    else clearTokens();
  }, []);

  const clearSession = useCallback(() => {
    storeTokens(null);
    clearOtpChallenge();
    clearPasswordReset();
    setUser(null);
    setStatus('unauthenticated');
    queryClient.clear();
  }, [queryClient, storeTokens]);

  /** Single-flight refresh is enforced by the API client, which shares this promise. */
  const refreshAccessToken = useCallback(async (): Promise<string | null> => {
    const current = tokensRef.current;
    if (!current) return null;

    try {
      const response = await fetch(`${API_BASE_URL}${endpoints.auth.refresh}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      });
      const payload = (await response
        .json()
        .catch(() => null)) as ApiSuccessResponse<AuthTokens> | null;

      if (!response.ok || payload?.success !== true) {
        clearSession();
        return null;
      }

      storeTokens(payload.data);
      return payload.data.accessToken;
    } catch {
      // Network failure: keep the session so the next navigation can retry.
      return null;
    }
  }, [clearSession, storeTokens]);

  const refreshSession = useCallback(async (): Promise<AuthUser | null> => {
    const token = await refreshAccessToken();
    if (!token) return null;
    try {
      const profile = await getProfile();
      setUser(profile);
      setStatus('authenticated');
      queryClient.setQueryData(['auth', 'me'], profile);
      return profile;
    } catch {
      return null;
    }
  }, [queryClient, refreshAccessToken]);

  useEffect(() => {
    setAuthHandlers({
      getAccessToken: () => tokensRef.current?.accessToken ?? null,
      refresh: refreshAccessToken,
    });
    return () => setAuthHandlers({});
  }, [refreshAccessToken]);

  useEffect(() => {
    let cancelled = false;
    const stored = readTokens();

    if (!stored) {
      setStatus('unauthenticated');
      return;
    }

    tokensRef.current = stored;
    void (async () => {
      try {
        const profile = await getProfile();
        if (!cancelled) {
          setUser(profile);
          setStatus('authenticated');
        }
      } catch {
        if (!cancelled) clearSession();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  // Keep tabs in sync when one of them signs out.
  useEffect(() => {
    function onStorage(event: StorageEvent): void {
      if (event.key !== AUTH_TOKENS_KEY) return;
      const next = readTokens();
      if (!next) {
        clearSession();
        return;
      }
      tokensRef.current = next;
    }

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [clearSession]);

  const signIn = useCallback(
    (session: AuthSession) => {
      storeTokens(session.tokens);
      setUser(session.user);
      setStatus('authenticated');
      queryClient.setQueryData(['auth', 'me'], session.user);
    },
    [queryClient, storeTokens],
  );

  const signOut = useCallback(async () => {
    const refreshToken = tokensRef.current?.refreshToken ?? null;
    clearSession();
    if (refreshToken) {
      try {
        await revokeSession(refreshToken);
      } catch {
        // Local session is already cleared; a stale server token will expire.
      }
    }
  }, [clearSession]);

  const updateUser = useCallback((next: AuthUser) => {
    setUser(next);
    setStatus('authenticated');
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      user,
      status,
      isAuthenticated: status === 'authenticated',
      signIn,
      signOut,
      updateUser,
      refreshSession,
    }),
    [refreshSession, signIn, signOut, status, updateUser, user],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}
