import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [business, setBusiness] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem('dealbridge_token');
    if (!token) {
      setUser(null);
      setBusiness(null);
      setUnreadCount(0);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest('/auth/me');
      setUser(data.user);
      setBusiness(data.business);
      setUnreadCount(data.unreadNotifications || 0);
    } catch {
      localStorage.removeItem('dealbridge_token');
      setUser(null);
      setBusiness(null);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    if (!user) return;
    const timer = setInterval(async () => {
      try {
        const res = await apiRequest('/notifications');
        setUnreadCount(res.unreadCount || 0);
      } catch {
        // ignore transient polling error
      }
    }, 20000);
    return () => clearInterval(timer);
  }, [user]);

  const login = async (email, password) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('dealbridge_token', data.token);
    setUser(data.user);
    setBusiness(data.business);
    await refreshProfile();
    addToast(`Welcome back, ${data.user.name}`);
    return data;
  };

  const register = async (payload) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    localStorage.setItem('dealbridge_token', data.token);
    setUser(data.user);
    setBusiness(data.business);
    addToast(`Registered ${data.business.businessName} successfully!`);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('dealbridge_token');
    setUser(null);
    setBusiness(null);
    setUnreadCount(0);
    addToast('Signed out of DealBridge');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        business,
        setBusiness,
        unreadCount,
        setUnreadCount,
        loading,
        login,
        register,
        logout,
        refreshProfile,
        addToast,
      }}
    >
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast-item ${t.type === 'error' ? 'error' : ''}`}>
            <span style={{ color: t.type === 'error' ? 'var(--crimson-400)' : 'var(--gold-400)', fontWeight: 700 }}>
              {t.type === 'error' ? '!' : '✓'}
            </span>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
