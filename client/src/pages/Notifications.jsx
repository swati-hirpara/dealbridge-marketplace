import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { apiRequest, formatDate } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Notifications() {
  const { setUnreadCount, addToast } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/notifications');
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    try {
      await apiRequest(`/notifications/${id}/read`, { method: 'PUT' });
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'PUT' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      addToast('All notifications marked as read.');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const visible = filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <div className="page-shell">
      <div className="container" style={{ maxWidth: 860 }}>
        <div className="section-head">
          <div>
            <span className="badge badge-gold">Module 8 · Live Activity Feed</span>
            <h1 style={{ fontSize: '2.3rem', marginTop: 10 }}>Notifications</h1>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className={`btn btn-sm ${filter === 'all' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFilter('all')}
            >
              All
            </button>
            <button
              type="button"
              className={`btn btn-sm ${filter === 'unread' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFilter('unread')}
            >
              Unread
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={markAllRead}>
              <CheckCheck size={14} /> Mark All Read
            </button>
          </div>
        </div>

        {loading ? (
          <div className="card">Loading notifications...</div>
        ) : visible.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 48 }}>
            <Bell size={28} color="var(--gold-400)" style={{ margin: '0 auto 10px' }} />
            <h2>All Caught Up</h2>
            <p style={{ color: 'var(--ink-secondary)', marginTop: 6 }}>No notifications in this view.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {visible.map((n) => (
              <div
                key={n._id}
                className="card"
                style={{
                  padding: '16px 20px',
                  borderColor: n.isRead ? 'var(--border-subtle)' : 'var(--gold-border)',
                  background: n.isRead ? 'var(--bg-card)' : 'rgba(212,175,55,0.07)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 16,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    {!n.isRead && <span className="badge badge-gold">New</span>}
                    <strong>{n.title}</strong>
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>{n.message}</p>
                  <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>{formatDate(n.createdAt)}</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {n.link && (
                    <Link
                      to={n.link}
                      className="btn btn-outline btn-sm"
                      onClick={() => !n.isRead && markRead(n._id)}
                    >
                      Open
                    </Link>
                  )}
                  {!n.isRead && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => markRead(n._id)}>
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
