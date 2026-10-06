import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { authApi, setUnauthorizedHandler } from './api.js';
import { sessionExpired } from './alert.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false); // true when the server could not be reached on startup
  const expiredShown = useRef(false);

  // On app start: if we have a saved token, ask the server who we are
  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setOffline(false);
    try {
      const res = await authApi.me();
      setUser(res.user);
    } catch (err) {
      // Only throw the token away if the server REJECTED it.
      // (Before, a temporary network problem logged people out.)
      if (err.status === 401) localStorage.removeItem('token');
      else setOffline(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  // If any request later gets a 401, sign out once and tell the user why
  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (expiredShown.current) return; // several requests can fail together - show the pop-up only once
      expiredShown.current = true;
      localStorage.removeItem('token');
      setUser(null);
      sessionExpired().then(() => (expiredShown.current = false));
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  async function login(email, password) {
    const res = await authApi.login({ email, password });
    localStorage.setItem('token', res.token);
    setUser(res.user);
    return res.user;
  }

  async function register(name, email, password) {
    const res = await authApi.register({ name, email, password });
    localStorage.setItem('token', res.token);
    setUser(res.user);
    return res.user;
  }

  function logout() {
    localStorage.removeItem('token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, offline, retry: loadUser, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
