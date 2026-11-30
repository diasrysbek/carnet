import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const { i18n } = useTranslation();
  const [s, setS] = useState({ loading: true, user: null, hasPath: false, goal: null, level: null });
  const refresh = useCallback(async () => {
    try {
      const d = await api('/auth/me');
      setS({ loading: false, ...d });
      i18n.changeLanguage(d.user.language);
    } catch { setS({ loading: false, user: null, hasPath: false, goal: null, level: null }); }
  }, [i18n]);
  useEffect(() => { refresh(); }, [refresh]);
  return <Ctx.Provider value={{ ...s, refresh }}>{children}</Ctx.Provider>;
}
