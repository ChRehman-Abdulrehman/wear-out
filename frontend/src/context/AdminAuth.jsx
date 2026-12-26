import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [email, setEmail] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    api.me()
      .then((res) => {
        if (active) setEmail(res.email || null);
      })
      .catch(() => {
        if (active) setEmail(null);
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => { active = false; };
  }, []);

  const login = useCallback((mail) => {
    setEmail(mail || null);
    setChecking(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.adminLogout();
    } catch {
      // The cookie is cleared server-side; local state is still reset.
    }
    setEmail(null);
  }, []);

  return (
    <AdminAuthContext.Provider value={{ email, isAuthenticated: Boolean(email), checking, login, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export const useAdminAuth = () => useContext(AdminAuthContext);
