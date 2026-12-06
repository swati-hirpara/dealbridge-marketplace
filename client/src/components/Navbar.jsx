import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bell, LogOut, Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function Navbar() {
  const { user, business, unreadCount, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'seller'
        ? '/seller/dashboard'
        : '/buyer/dashboard';

  const navItems = [
    { to: '/', label: 'Home' },
    { to: '/products', label: 'Marketplace' },
    ...(user
      ? [
          { to: dashboardPath, label: user.role === 'admin' ? 'Admin Panel' : 'Dashboard' },
          ...(user.role !== 'admin' ? [{ to: '/quotations', label: 'Quotations' }] : []),
          { to: '/negotiations', label: 'Negotiations' },
          ...(user.role !== 'admin' ? [{ to: '/orders', label: 'Orders' }] : []),
        ]
      : []),
  ];

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <>
      <header className="navbar no-print">
        <div className="container navbar-inner">
          <Link to="/" className="brand-mark" data-cursor="Home">
            <div className="brand-emblem">D</div>
            <div className="brand-text">
              <span className="brand-title">DealBridge</span>
              <span className="brand-sub">Industrial B2B Exchange</span>
            </div>
          </Link>

          <nav className="nav-links" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = location.pathname === item.to;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`nav-link ${active ? 'active' : ''}`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-pill"
                      className="nav-pill-bg"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    />
                  )}
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              className="icon-pill-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
              data-cursor={theme === 'light' ? 'Dark Mode' : 'Light Mode'}
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>

            {user ? (
              <>
                <Link
                  to="/notifications"
                  className="icon-pill-btn"
                  aria-label={`Notifications (${unreadCount} unread)`}
                  data-cursor="Alerts"
                >
                  <Bell size={18} />
                  {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
                </Link>
                <Link
                  to={dashboardPath}
                  className="badge badge-gold"
                  style={{ padding: '7px 12px' }}
                  data-cursor="Profile"
                >
                  <ShieldCheck size={14} />
                  <span>{business?.businessName ? business.businessName.split(' ').slice(0, 2).join(' ') : user.name}</span>
                </Link>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleLogout}
                  aria-label="Log out"
                  data-cursor="Sign Out"
                >
                  <LogOut size={15} />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm" data-cursor="Join">
                  Register Business
                </Link>
              </>
            )}

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="mobile-drawer">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="nav-link"
              onClick={() => setMobileOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <button type="button" className="btn btn-outline btn-sm" onClick={toggleTheme} style={{ width: 'fit-content' }}>
            {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
            Switch to {theme === 'light' ? 'Dark' : 'Light'} Mode
          </button>
          {user ? (
            <>
              <Link to="/notifications" className="nav-link" onClick={() => setMobileOpen(false)}>
                Notifications ({unreadCount})
              </Link>
              <button type="button" className="btn btn-danger btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
              <Link to="/login" className="btn btn-ghost btn-sm" onClick={() => setMobileOpen(false)}>
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm" onClick={() => setMobileOpen(false)}>
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </>
  );
}
