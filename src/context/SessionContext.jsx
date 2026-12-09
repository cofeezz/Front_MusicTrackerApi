import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { ApiError, createApiKey, registerUser, revokeApiKey } from '../api';

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');

  const expireSession = useCallback(() => {
    setSession(null);
    setAuthNotice('Sua sessão expirou (o servidor pode ter sido reiniciado). Entre novamente.');
  }, []);

  const authed = useCallback(
    async (action) => {
      try {
        return await action(session);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          expireSession();
        }
        throw error;
      }
    },
    [session, expireSession]
  );

  const startSession = async (username, password) => {
    const key = await createApiKey({ username, password, name: 'app' });
    setSession({ userId: key.userId, username, apiKey: key.key, keyId: key.id });
  };

  const runAuth = async (action) => {
    setAuthLoading(true);
    setAuthError('');
    setAuthNotice('');
    try {
      await action();
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const login = ({ username, password }) =>
    runAuth(async () => {
      if (!username || !password) {
        throw new Error('Informe o nome de usuário e a senha.');
      }
      await startSession(username, password);
    });

  const register = ({ username, email, password }) =>
    runAuth(async () => {
      if (!username || !email || !password) {
        throw new Error('Preencha nome de usuário, e-mail e senha.');
      }
      await registerUser({ username, email, password });
      await startSession(username, password);
    });

  const logout = useCallback(async () => {
    const current = session;
    setSession(null);
    setAuthNotice('');
    if (current) {
      try {
        await revokeApiKey(current.keyId, current.apiKey);
      } catch (error) {
        return;
      }
    }
  }, [session]);

  const accountDeleted = useCallback(() => {
    setSession(null);
    setAuthNotice('Sua conta foi apagada.');
  }, []);

  const value = useMemo(
    () => ({ session, authLoading, authError, authNotice, login, register, logout, authed, accountDeleted }),
    [session, authLoading, authError, authNotice, authed, logout, accountDeleted]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error('useSession precisa estar dentro de SessionProvider');
  }
  return value;
}
