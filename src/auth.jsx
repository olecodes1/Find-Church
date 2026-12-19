import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, jsonRequest } from './api.js';

const AuthContext = createContext(null);

const EMPTY_STATUS = { adminExists: false, authenticated: false, user: null };

export function AuthProvider({ children }) {
  const [status, setStatus] = useState({ loading: true, ...EMPTY_STATUS });

  const sync = useCallback(async () => {
    const data = await api('auth');
    setStatus({ loading: false, ...data });
    return data;
  }, []);

  const refresh = useCallback(async () => {
    try {
      return await sync();
    } catch {
      setStatus({ loading: false, ...EMPTY_STATUS });
      return null;
    }
  }, [sync]);

  useEffect(() => { refresh(); }, [refresh]);

  const postAction = useCallback(async (action, body) => {
    const data = await api(`auth?action=${encodeURIComponent(action)}`, jsonRequest('POST', body));
    await sync();
    return data;
  }, [sync]);

  const value = {
    ...status,
    refresh,
    signup: (username, password) => postAction('signup', { username, password }),
    login: (username, password) => postAction('login', { username, password }),
    changePassword: (currentPassword, newPassword) =>
      postAction('change-password', { current_password: currentPassword, new_password: newPassword }),
    logout: async () => {
      try {
        await api('auth?action=logout', jsonRequest('POST', {}));
      } finally {
        await refresh();
      }
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
