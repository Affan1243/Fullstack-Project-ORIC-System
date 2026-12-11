import { useEffect, useMemo, useState } from 'react';
import { authApi, restoreSession, watchSession } from '../api/client';
import { AuthContext } from './AuthContext';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const userId = user?.id;

  useEffect(() => {
    const unwatch = watchSession(setUser);
    let active = true;
    restoreSession().catch(() => {}).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
      unwatch();
    };
  }, []);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const checkAccount = () => {
      authApi.me().then((account) => {
        if (active) setUser((current) => current?.id === account.id ? account : current);
      }).catch(() => {});
    };
    checkAccount();
    window.addEventListener('focus', checkAccount);
    return () => {
      active = false;
      window.removeEventListener('focus', checkAccount);
    };
  }, [userId]);

  const value = useMemo(() => ({
    login: authApi.login,
    register: authApi.register,
    logout: authApi.logout,
    user,
    role: user?.role ?? null,
    loading,
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
