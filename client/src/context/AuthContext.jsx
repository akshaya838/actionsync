import { createContext, useContext, useEffect, useState } from 'react';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('actionsync_token');
    if (!token) { setLoading(false); return; }
    authService.getMe().then((d) => setUser(d.user)).catch(() => localStorage.removeItem('actionsync_token')).finally(() => setLoading(false));
  }, []);

  async function login(credentials) {
    const data = await authService.login(credentials);
    localStorage.setItem('actionsync_token', data.token);
    setUser(data.user);
  }

  async function register(details) {
    const data = await authService.register(details);
    localStorage.setItem('actionsync_token', data.token);
    setUser(data.user);
  }

  function logout() {
    localStorage.removeItem('actionsync_token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
