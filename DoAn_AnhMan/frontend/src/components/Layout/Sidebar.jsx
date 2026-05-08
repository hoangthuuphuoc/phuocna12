import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import './Sidebar.css';

const NAV_ITEMS = [
  { key: 'Dashboard', icon: '📊', label: 'Dashboard' },
  { key: 'Projects', icon: '📁', label: 'Dự án' },
  { key: 'Estimation', icon: '🧮', label: 'Ước lượng' },
  { key: 'Results', icon: '📈', label: 'Kết quả' },
  { key: 'Reports', icon: '📋', label: 'Báo cáo' },
  { key: 'HistoricalData', icon: '🗂️', label: 'Dữ liệu' },
  { key: 'AIModel', icon: '🤖', label: 'AI Model' },
];

const ADMIN_ITEMS = [
  { key: 'AdminUsers', icon: '👥', label: 'Quản lý Users' },
];

/**
 * Sidebar — navigation + branding + user info + dark mode + logout.
 * Responsive: collapse thành hamburger trên mobile.
 */
export default function Sidebar({ activePage, onNavigate }) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('te_theme') === 'dark';
  });

  // Áp dụng dark mode
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    localStorage.setItem('te_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const handleNav = (key) => {
    onNavigate(key);
    setMobileOpen(false);
  };

  const isAdmin = user?.role === 'admin';
  const navItems = isAdmin ? [...NAV_ITEMS, ...ADMIN_ITEMS] : NAV_ITEMS;

  return (
    <>
      {/* Mobile toggle */}
      <button
        className="sidebar-toggle"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-label="Toggle navigation"
      >
        {mobileOpen ? '✕' : '☰'}
      </button>

      {/* Overlay mobile */}
      {mobileOpen && (
        <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} />
      )}

      <aside className={`sidebar ${mobileOpen ? 'sidebar--open' : ''}`}>
        {/* Brand */}
        <div className="sidebar__brand">
          <div className="sidebar__logo">TE</div>
          <div>
            <div className="sidebar__title">TestEstimate Pro</div>
            <div className="sidebar__tier">Enterprise Edition</div>
          </div>
        </div>

        {/* New project button */}
        <button
          className="btn btn-primary btn-full sidebar__new-btn"
          onClick={() => handleNav('Estimation')}
        >
          + Dự án mới
        </button>

        {/* Navigation */}
        <nav className="sidebar__nav">
          {navItems.map((item) => (
            <button
              key={item.key}
              className={`sidebar__nav-item ${activePage === item.key ? 'sidebar__nav-item--active' : ''}`}
              onClick={() => handleNav(item.key)}
            >
              <span className="sidebar__nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Footer */}
        <div className="sidebar__footer">
          {/* User info */}
          <div className="sidebar__user">
            <div className="sidebar__user-avatar">
              {(user?.display_name || user?.username || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="sidebar__user-info">
              <div className="sidebar__user-name">{user?.display_name || user?.username}</div>
              <div className="sidebar__user-role">{user?.role === 'admin' ? 'Admin' : 'User'}</div>
            </div>
          </div>

          {/* Dark mode toggle */}
          <button
            className="sidebar__theme-btn"
            onClick={() => setDarkMode(!darkMode)}
            aria-label={darkMode ? 'Chuyển sang sáng' : 'Chuyển sang tối'}
            title={darkMode ? 'Light mode' : 'Dark mode'}
          >
            {darkMode ? '☀️' : '🌙'}
          </button>

          <button className="btn btn-secondary btn-full" onClick={logout}>
            Đăng xuất
          </button>
        </div>
      </aside>
    </>
  );
}
