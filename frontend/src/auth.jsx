import { createContext, useContext, useState } from 'react';
import api from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('es_user')); } catch { return null; }
  });

  const store = ({ token, user }) => {
    localStorage.setItem('es_token', token);
    localStorage.setItem('es_user', JSON.stringify(user));
    setUser(user);
    return user;
  };

  const login = async (username, password) => store((await api.post('/auth/login', { username, password })).data);
  const register = async (payload) => store((await api.post('/auth/register', payload)).data);
  const logout = () => {
    localStorage.removeItem('es_token');
    localStorage.removeItem('es_user');
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
