import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { login as apiLogin, fetchMe } from '../api/client';

const AuthContext = createContext(null);

const TOKEN_KEY = 'te_token';
const USER_KEY = 'te_user';

/**
 * AuthProvider — quản lý JWT token + trạng thái đăng nhập.
 * Lưu token vào localStorage, tự khôi phục khi refresh trang.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // Khôi phục session khi mount
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    const savedUser = localStorage.getItem(USER_KEY);
    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      }
    }
    setLoading(false);
  }, []);

  const loginAction = useCallback(async (username, password) => {
    setError('');
    try {
      const data = await apiLogin(username, password);
      if (data.ok && data.token) {
        localStorage.setItem(TOKEN_KEY, data.token);
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));
        setUser(data.user);
        return true;
      }
    } catch (err) {
      setError(err.message || 'Đăng nhập thất bại');
    }
    return false;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  const getToken = useCallback(() => {
    return localStorage.getItem(TOKEN_KEY);
  }, []);

  // Cho phép các module khác gọi logout (vd: API interceptor 401)
  AuthProvider._logoutFn = logout;

  return (
    <AuthContext.Provider value={{ user, error, loading, login: loginAction, logout, getToken }}>
      {children}
    </AuthContext.Provider>
  );
}

// Static logout function để API client gọi khi nhận 401
AuthProvider._logoutFn = () => {};
export function forceLogout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  AuthProvider._logoutFn();
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải dùng trong AuthProvider');
  return ctx;
}
