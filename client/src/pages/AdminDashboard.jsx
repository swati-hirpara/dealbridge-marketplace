import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { apiRequest, formatDate, formatINR } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboard() {
  const { addToast } = useAuth();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [businesses, setBusinesses] = useState([]);
  const [products, setProducts] = useState([]);
  const [negotiations, setNegotiations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [rfqs, setRfqs] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [supportTickets, setSupportTickets] = useState([]);
  const [logs, setLogs] = useState([]);
  const [websiteContent, setWebsiteContent] = useState([]);
  const [settingsRows, setSettingsRows] = useState([]);
  const [adminProfile, setAdminProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [reportCategory, setReportCategory] = useState('orders');
  const [reportFormat, setReportFormat] = useState('csv');
  const [reportFrom, setReportFrom] = useState('');
  const [reportTo, setReportTo] = useState('');

  const [newCat, setNewCat] = useState({ name: '', description: '' });
  const [announcement, setAnnouncement] = useState({ audience: 'all', title: '', message: '' });
  const [contentForm, setContentForm] = useState({ key: 'home_banner', type: 'banner', title: '', subtitle: '', content: '', active: true, sortOrder: 0 });
  const [settingsForm, setSettingsForm] = useState({});
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [s, b, p, n, o, c, u, r, rv, nt, tickets, activity, content, settings, profile] = await Promise.all([
        apiRequest('/admin/stats'),
        apiRequest('/admin/businesses'),
        apiRequest('/admin/products'),
        apiRequest('/admin/negotiations'),
        apiRequest('/admin/orders'),
        apiRequest('/categories'),
        apiRequest('/admin/users'),
        apiRequest('/admin/rfqs'),
        apiRequest('/admin/reviews'),
        apiRequest('/admin/notifications'),
        apiRequest('/support/admin'),
        apiRequest('/admin/logs'),
        apiRequest('/admin/content'),
        apiRequest('/admin/settings'),
        apiRequest('/admin/profile'),
      ]);
      setStats(s);
      setBusinesses(b);
      setProducts(p);
      setNegotiations(n);
      setOrders(o);
      setCategories(c);
      setUsers(u);
      setRfqs(r);
      setReviews(rv);
      setNotifications(nt);
      setSupportTickets(tickets);
      setLogs(activity);
      setWebsiteContent(content);
      setSettingsRows(settings);
      setAdminProfile(profile);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    setSettingsForm(Object.fromEntries(settingsRows.map((item) => [item.key, item.value])));
  }, [settingsRows]);

  const verifyBusiness = async (id, status) => {
    try {
      const reason = status === 'rejected' ? window.prompt('Enter rejection reason:', '') : '';
      if (status === 'rejected' && reason === null) return;
      const updated = await apiRequest(`/admin/businesses/${id}/verify`, {
        method: 'PUT',
        body: JSON.stringify({ status, reason }),
      });
      setBusinesses((prev) => prev.map((b) => (b._id === id ? { ...b, ...updated } : b)));
      addToast(`Business marked ${status}.`);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const clearReports = async (id) => {
    try {
      const updated = await apiRequest(`/admin/businesses/${id}/clear-reports`, { method: 'PUT' });
      setBusinesses((prev) => prev.map((b) => (b._id === id ? { ...b, reports: updated.reports } : b)));
      addToast('Reports cleared.');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const suspendBusiness = async (business) => {
    try {
      const suspended = !business.isSuspended;
      const reason = suspended ? window.prompt('Enter suspension reason:', '') : '';
      if (suspended && reason === null) return;
      const updated = await apiRequest(`/admin/businesses/${business._id}/suspend`, {
        method: 'PUT',
        body: JSON.stringify({ suspended, reason }),
      });
      setBusinesses((prev) => prev.map((b) => (b._id === business._id ? updated : b)));
      setUsers((prev) => prev.map((u) => (
        u.businessId?._id === business._id
          ? { ...u, isActive: !suspended }
          : u
      )));
      addToast(suspended ? 'Business suspended.' : 'Business activated.');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const approveProduct = async (id, approvalStatus) => {
    try {
      const reason = ['rejected', 'suspended'].includes(approvalStatus)
        ? window.prompt(`Enter ${approvalStatus} reason:`, '')
        : '';
      if (['rejected', 'suspended'].includes(approvalStatus) && reason === null) return;
      const updated = await apiRequest(`/admin/products/${id}/approval`, {
        method: 'PUT',
        body: JSON.stringify({ approvalStatus, reason }),
      });
      setProducts((prev) => prev.map((p) => (p._id === id ? { ...p, ...updated } : p)));
      addToast(`Product ${approvalStatus}.`);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const deleteAdminProduct = async (product) => {
    if (!window.confirm(`Delete ${product.name}? This action is blocked if marketplace records reference it.`)) return;
    try {
      await apiRequest(`/admin/products/${product._id}`, { method: 'DELETE' });
      setProducts((prev) => prev.filter((item) => item._id !== product._id));
      addToast('Product deleted.');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const toggleUser = async (id) => {
    try {
      const updated = await apiRequest(`/admin/users/${id}/toggle`, { method: 'PUT' });
      setUsers((prev) => prev.map((u) => (u._id === id ? updated : u)));
      addToast(`User ${updated.isActive ? 'activated' : 'suspended'}.`);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const editUser = async (user) => {
    const name = window.prompt('Edit name:', user.name);
    if (name === null) return;
    const email = window.prompt('Edit email:', user.email);
    if (email === null) return;
    const mobile = window.prompt('Edit mobile:', user.mobile);
    if (mobile === null) return;
    try {
      const updated = await apiRequest(`/admin/users/${user._id}`, {
        method: 'PUT',
        body: JSON.stringify({ name, email, mobile }),
      });
      setUsers((prev) => prev.map((item) => (item._id === user._id ? updated : item)));
      addToast('User updated.');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const deleteUser = async (user) => {
    if (!window.confirm(`Delete or safely archive ${user.name}? Historical records will be preserved.`)) return;
    try {
      const result = await apiRequest(`/admin/users/${user._id}`, { method: 'DELETE' });
      if (result.archived) {
        setUsers((prev) => prev.map((item) => (
          item._id === user._id ? { ...item, isActive: false, deletedAt: new Date().toISOString() } : item
        )));
      } else {
        setUsers((prev) => prev.filter((item) => item._id !== user._id));
      }
      await loadAll();
      addToast(result.message);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const moderateReview = async (review, isVisible) => {
    try {
      const reason = isVisible ? '' : window.prompt('Enter moderation reason:', '') || '';
      if (!isVisible && reason === null) return;
      const updated = await apiRequest(`/admin/reviews/${review._id}/moderate`, {
        method: 'PUT',
        body: JSON.stringify({ isVisible, reason }),
      });
      setReviews((prev) => prev.map((item) => (item._id === review._id ? updated : item)));
      addToast(isVisible ? 'Review restored.' : 'Review hidden.');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const addCategory = async (e) => {
    e.preventDefault();
    try {
      const cat = await apiRequest('/categories', {
        method: 'POST',
        body: JSON.stringify(newCat),
      });
      setCategories((prev) => [...prev, cat]);
      setNewCat({ name: '', description: '' });
      addToast('Category added.');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const deleteCategory = async (id) => {
    try {
      await apiRequest(`/categories/${id}`, { method: 'DELETE' });
      setCategories((prev) => prev.filter((c) => c._id !== id));
      addToast('Category deleted.');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const sendAnnouncement = async (event) => {
    event.preventDefault();
    try {
      const result = await apiRequest('/admin/notifications/announce', {
        method: 'POST',
        body: JSON.stringify(announcement),
      });
      setAnnouncement({ audience: 'all', title: '', message: '' });
      await loadAll();
      addToast(`Announcement sent to ${result.recipientCount} recipients.`);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const saveWebsiteContent = async (event) => {
    event.preventDefault();
    try {
      const saved = await apiRequest(`/admin/content/${encodeURIComponent(contentForm.key)}`, {
        method: 'PUT',
        body: JSON.stringify(contentForm),
      });
      setWebsiteContent((prev) => {
        const existing = prev.some((item) => item.key === saved.key);
        return existing ? prev.map((item) => (item.key === saved.key ? saved : item)) : [...prev, saved];
      });
      addToast('Website content saved.');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const updateSupportTicket = async (ticket, status) => {
    try {
      const updated = await apiRequest(`/support/admin/${ticket._id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      setSupportTickets((prev) => prev.map((item) => (item._id === ticket._id ? updated : item)));
      addToast(`Support ticket marked ${status}.`);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const saveSettings = async (event) => {
    event.preventEvent?.();
    event.preventDefault();
    try {
      const updated = await apiRequest('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsForm),
      });
      setSettingsRows(updated);
      addToast('System settings saved.');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const saveAdminProfile = async (event) => {
    event.preventDefault();
    try {
      const updated = await apiRequest('/admin/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: adminProfile?.name,
          email: adminProfile?.email,
          mobile: adminProfile?.mobile,
        }),
      });
      setAdminProfile(updated);
      addToast('Admin profile updated.');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const changeAdminPassword = async (event) => {
    event.preventDefault();
    try {
      await apiRequest('/admin/profile/password', {
        method: 'PUT',
        body: JSON.stringify(passwordForm),
      });
      setPasswordForm({ currentPassword: '', newPassword: '' });
      addToast('Password changed securely.');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const exportCsvReport = () => {
    const rows = [
      ['OrderNumber', 'Product', 'Buyer', 'Seller', 'Quantity', 'FinalPrice', 'TotalAmount', 'Status', 'Date'],
      ...orders.map((o) => [
        o.orderNumber,
        o.productId?.name || '',
        o.buyerId?.businessId?.businessName || o.buyerId?.name || '',
        o.sellerId?.businessId?.businessName || o.sellerId?.name || '',
        `${o.quantity} ${o.unit}`,
        o.finalPrice,
        o.totalAmount,
        o.status,
        formatDate(o.createdAt),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dealbridge-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    addToast('Platform CSV report downloaded!');
  };

  const downloadServerReport = async () => {
    try {
      const token = localStorage.getItem('dealbridge_token');
      const params = new URLSearchParams({
        category: reportCategory,
        format: reportFormat,
        ...(reportFrom ? { from: reportFrom } : {}),
        ...(reportTo ? { to: reportTo } : {}),
      });
      const response = await fetch(`/api/admin/reports/export?${params.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || 'Report download failed.');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `dealbridge-${reportCategory}-${new Date().toISOString().slice(0, 10)}.${reportFormat === 'xlsx' ? 'xls' : reportFormat}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      addToast(`${reportCategory} ${reportFormat.toUpperCase()} report downloaded.`);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const tabRows = () => {
    const source =
      tab === 'users' ? users
      : tab === 'businesses' ? businesses
      : tab === 'products' ? products
      : tab === 'negotiations' ? negotiations
      : tab === 'orders' ? orders
      : tab === 'rfqs' ? rfqs
      : tab === 'reviews' ? reviews
      : tab === 'notifications' ? notifications
      : tab === 'support' ? supportTickets
      : tab === 'logs' ? logs
      : [];
    const term = search.trim().toLowerCase();
    const searched = !term
      ? source
      : source.filter((row) => JSON.stringify(row).toLowerCase().includes(term));
    const filtered = statusFilter === 'all'
      ? searched
      : searched.filter((row) => {
          const status = row.status || row.approvalStatus || row.verificationStatus || (row.isActive ? 'active' : 'suspended');
          return String(status).toLowerCase() === statusFilter;
        });
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const safePage = Math.min(page, totalPages);
    return {
      rows: filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
      total: filtered.length,
      totalPages,
      safePage,
    };
  };

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'businesses', label: `Businesses (${businesses.length})` },
    { id: 'products', label: `Products (${products.length})` },
    { id: 'negotiations', label: `Negotiations (${negotiations.length})` },
    { id: 'orders', label: `Orders (${orders.length})` },
    { id: 'rfqs', label: `RFQs (${rfqs.length})` },
    { id: 'reviews', label: `Reviews (${reviews.length})` },
    { id: 'notifications', label: `Notifications (${notifications.length})` },
    { id: 'announcements', label: 'Announcements' },
    { id: 'content', label: 'Website Content' },
    { id: 'support', label: `Support (${supportTickets.filter((ticket) => ticket.status !== 'closed' && ticket.status !== 'resolved').length})` },
    { id: 'settings', label: 'System Settings' },
    { id: 'logs', label: 'Activity Logs' },
    { id: 'profile', label: 'Admin Profile' },
    { id: 'categories', label: `Categories (${categories.length})` },
    { id: 'users', label: `Users (${users.length})` },
  ];
  const adminPage = tabRows();

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="badge badge-gold">Module 10 · Platform Governance</span>
            <h1 style={{ fontSize: '2.4rem', marginTop: 10 }}>DealBridge Admin Command Center</h1>
            <p className="section-sub">
              Verify businesses, moderate product listings, monitor active price negotiations, and generate audit reports.
            </p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={exportCsvReport}>
            <Download size={15} /> Export Orders CSV Report
          </button>
        </div>

        <div className="card" style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div className="field" style={{ minWidth: 220, marginBottom: 0 }}>
              <label htmlFor="admin-search">Search current records</label>
              <input id="admin-search" className="input" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Name, email, status, code..." />
            </div>
            <div className="field" style={{ minWidth: 160, marginBottom: 0 }}>
              <label htmlFor="admin-status">Status filter</label>
              <select id="admin-status" className="input" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                <option value="all">All statuses</option>
                <option value="active">Active / Approved</option>
                <option value="suspended">Suspended</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="verified">Verified</option>
                <option value="converted">Converted</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div className="field" style={{ minWidth: 150, marginBottom: 0 }}>
              <label htmlFor="report-category">Report category</label>
              <select id="report-category" className="input" value={reportCategory} onChange={(e) => setReportCategory(e.target.value)}>
                <option value="users">Users</option>
                <option value="businesses">Businesses</option>
                <option value="products">Products</option>
                <option value="rfqs">RFQs</option>
                <option value="quotations">Quotations</option>
                <option value="negotiations">Negotiations</option>
                <option value="orders">Orders</option>
                <option value="reviews">Reviews</option>
                <option value="analytics">Monthly analytics</option>
              </select>
            </div>
            <div className="field" style={{ minWidth: 120, marginBottom: 0 }}>
              <label htmlFor="report-format">Format</label>
              <select id="report-format" className="input" value={reportFormat} onChange={(e) => setReportFormat(e.target.value)}>
                <option value="csv">CSV</option>
                <option value="xlsx">Excel-compatible</option>
                <option value="pdf">PDF</option>
              </select>
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="report-from">From</label>
              <input id="report-from" type="date" className="input" value={reportFrom} onChange={(e) => setReportFrom(e.target.value)} />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="report-to">To</label>
              <input id="report-to" type="date" className="input" value={reportTo} onChange={(e) => setReportTo(e.target.value)} />
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={downloadServerReport}>
              <Download size={14} /> Download Report
            </button>
          </div>
        </div>

        {loading ? (
          <div className="card" style={{ marginBottom: 18 }}>Loading platform records...</div>
        ) : null}

        {stats && (
          <div className="kpi-grid">
            <div className="kpi-card">
              <span className="kpi-label">Registered Businesses</span>
              <div className="kpi-value">{stats.totalBusinesses}</div>
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                {stats.totalBuyers} Buyers · {stats.totalSellers} Sellers
              </span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Products / Pending</span>
              <div className="kpi-value">{stats.totalProducts}</div>
              <span style={{ fontSize: '0.78rem', color: 'var(--amber-400)' }}>
                {stats.pendingProducts} awaiting approval
              </span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">RFQs & Negotiations</span>
              <div className="kpi-value">{stats.totalQuotations} / {stats.totalNegotiations}</div>
              <span style={{ fontSize: '0.78rem', color: 'var(--gold-400)' }}>
                {stats.activeNegotiations} active talks
              </span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Confirmed GMV</span>
              <div className="kpi-value mono" style={{ fontSize: '1.65rem', color: 'var(--emerald-400)' }}>
                {formatINR(stats.totalVolume)}
              </div>
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                {stats.totalOrders} total orders
              </span>
            </div>
          </div>
        )}

        <div className="admin-workspace">
        <aside className="admin-sidebar" aria-label="Admin modules">
        <div className="tab-bar admin-tab-list">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`tab-btn ${tab === t.id ? 'active' : ''}`}
              onClick={() => { setTab(t.id); setPage(1); setSearch(''); setStatusFilter('all'); }}
            >
              {tab === t.id && <motion.span layoutId="admin-tab" className="tab-pill" />}
              {t.label}
            </button>
          ))}
        </div>

        </aside>
        <div className="admin-content">
        {tab !== 'overview' && tab !== 'categories' && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '10px 0' }}>
            <span style={{ color: 'var(--ink-muted)', fontSize: '0.82rem' }}>
              {adminPage.total === 0 ? 'No matching records' : `Showing ${adminPage.rows.length} of ${adminPage.total} records`}
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-outline btn-sm" disabled={adminPage.safePage <= 1} onClick={() => setPage(adminPage.safePage - 1)}>Previous</button>
              <span className="badge badge-muted">Page {adminPage.safePage} / {adminPage.totalPages}</span>
              <button type="button" className="btn btn-outline btn-sm" disabled={adminPage.safePage >= adminPage.totalPages} onClick={() => setPage(adminPage.safePage + 1)}>Next</button>
            </div>
          </div>
        )}

        {tab === 'overview' && stats && (
          <div className="compare-split">
            <div className="card">
              <h2 style={{ fontSize: '1.45rem', marginBottom: 14 }}>Recent Negotiations</h2>
              {stats.recentNegotiations?.map((n) => (
                <div key={n._id} className="neg-list-item" style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>{n.productId?.name}</strong>
                    <span className="badge badge-gold">{n.status}</span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginTop: 4 }}>
                    {n.negotiationCode} · {n.buyerId?.name} ↔ {n.sellerId?.name} · {formatINR(n.currentOfferPrice)}/{n.productId?.unit}
                  </div>
                </div>
              ))}
            </div>

            <div className="card">
              <h2 style={{ fontSize: '1.45rem', marginBottom: 14 }}>Recent Confirmed Orders</h2>
              {stats.recentOrders?.map((o) => (
                <div key={o._id} className="neg-list-item" style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong className="mono">{o.orderNumber}</strong>
                    <span className="badge badge-emerald">{o.status}</span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginTop: 4 }}>
                    {o.productId?.name} · {formatINR(o.totalAmount)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'businesses' && (
          <div className="card">
            <div className="table-wrap">
              <table className="db-table">
                <thead>
                  <tr>
                    <th>Business</th>
                    <th>Owner & Role</th>
                    <th>City / GSTIN</th>
                    <th>Status</th>
                    <th>Reports</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {adminPage.rows.map((b) => (
                    <tr key={b._id}>
                      <td>
                        <strong>{b.businessName}</strong>
                        <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{b.businessType}</div>
                      </td>
                      <td>
                        <div>{b.ownerName}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--gold-400)' }}>{b.userId?.role}</div>
                      </td>
                      <td>
                        <div>{b.city}, {b.state}</div>
                        <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{b.gstNumber || 'No GST'}</div>
                      </td>
                      <td>
                        <span className={`badge ${b.verificationStatus === 'verified' ? 'badge-emerald' : b.verificationStatus === 'rejected' ? 'badge-crimson' : 'badge-amber'}`}>
                          {b.verificationStatus}
                        </span>
                      </td>
                      <td>
                        {b.reports?.length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <span className="badge badge-crimson">{b.reports.length} Report(s)</span>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => clearReports(b._id)}>Clear</button>
                          </div>
                        ) : (
                          <span className="badge badge-muted">Clean</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button type="button" className="btn btn-emerald btn-sm" onClick={() => verifyBusiness(b._id, 'verified')}>
                            <ShieldCheck size={13} /> Verify
                          </button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => verifyBusiness(b._id, 'rejected')}>
                            Reject
                          </button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => suspendBusiness(b)}>
                            {b.isSuspended ? 'Activate' : 'Suspend'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'products' && (
          <div className="card">
            <div className="table-wrap">
              <table className="db-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Supplier</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Approval</th>
                  </tr>
                </thead>
                <tbody>
                  {adminPage.rows.map((p) => (
                    <tr key={p._id}>
                      <td>
                        <strong>{p.name}</strong>
                        <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{p.category}</div>
                      </td>
                      <td>{p.businessId?.businessName || p.sellerId?.name}</td>
                      <td className="mono">{formatINR(p.expectedPrice)}/{p.unit}</td>
                      <td>
                        <span className={`badge ${p.approvalStatus === 'approved' ? 'badge-emerald' : p.approvalStatus === 'pending' ? 'badge-amber' : 'badge-crimson'}`}>
                          {p.approvalStatus}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button type="button" className="btn btn-emerald btn-sm" onClick={() => approveProduct(p._id, 'approved')}>Approve</button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => approveProduct(p._id, 'rejected')}>Reject</button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => approveProduct(p._id, 'suspended')}>Suspend</button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteAdminProduct(p)}><Trash2 size={13} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'negotiations' && (
          <div className="card">
            <div className="table-wrap">
              <table className="db-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Product</th>
                    <th>Buyer</th>
                    <th>Seller</th>
                    <th>Initial → Current</th>
                    <th>Rounds</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {adminPage.rows.map((n) => (
                    <tr key={n._id}>
                      <td className="mono">{n.negotiationCode}</td>
                      <td>{n.productId?.name}</td>
                      <td>{n.buyerId?.businessId?.businessName || n.buyerId?.name}</td>
                      <td>{n.sellerId?.businessId?.businessName || n.sellerId?.name}</td>
                      <td className="mono">{formatINR(n.initialPrice)} → {formatINR(n.finalPrice || n.currentOfferPrice)}</td>
                      <td className="mono">{n.history?.length}</td>
                      <td><span className="badge badge-gold">{n.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="card">
            <div className="table-wrap">
              <table className="db-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Product</th>
                    <th>Buyer</th>
                    <th>Seller</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {adminPage.rows.map((o) => (
                    <tr key={o._id}>
                      <td className="mono">{o.orderNumber}</td>
                      <td>{o.productId?.name}</td>
                      <td>{o.buyerId?.businessId?.businessName || o.buyerId?.name}</td>
                      <td>{o.sellerId?.businessId?.businessName || o.sellerId?.name}</td>
                      <td className="mono">{formatINR(o.totalAmount)}</td>
                      <td><span className="badge badge-emerald">{o.status}</span></td>
                      <td>{formatDate(o.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'rfqs' && (
          <div className="card">
            <div className="table-wrap">
              <table className="db-table">
                <thead>
                  <tr><th>RFQ</th><th>Buyer</th><th>Seller</th><th>Product</th><th>Quantity</th><th>Target</th><th>Status</th><th>Date</th></tr>
                </thead>
                <tbody>
                  {adminPage.rows.map((q) => (
                    <tr key={q._id}>
                      <td className="mono">{q.rfqCode}</td>
                      <td>{q.buyerId?.businessId?.businessName || q.buyerId?.name}</td>
                      <td>{q.sellerId?.businessId?.businessName || q.sellerId?.name}</td>
                      <td>{q.productId?.name}</td>
                      <td>{q.requestedQuantity} {q.productId?.unit}</td>
                      <td className="mono">{formatINR(q.buyerExpectedPrice)}</td>
                      <td><span className="badge badge-gold">{q.status}</span></td>
                      <td>{formatDate(q.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'reviews' && (
          <div className="card">
            <div className="table-wrap">
              <table className="db-table">
                <thead><tr><th>Buyer</th><th>Seller</th><th>Product</th><th>Overall</th><th>Comment</th><th>Visibility</th><th>Action</th><th>Date</th></tr></thead>
                <tbody>
                  {adminPage.rows.map((r) => (
                    <tr key={r._id}>
                      <td>{r.buyerId?.name}</td><td>{r.sellerId?.name}</td><td>{r.productId?.name}</td>
                      <td className="mono">{r.overallRating}/5</td><td>{r.comment || '—'}</td><td>{formatDate(r.createdAt)}</td>
                      <td><span className={`badge ${r.isVisible === false ? 'badge-crimson' : 'badge-emerald'}`}>{r.isVisible === false ? 'Hidden' : 'Visible'}</span></td>
                      <td><button type="button" className="btn btn-ghost btn-sm" onClick={() => moderateReview(r, r.isVisible === false)}>{r.isVisible === false ? 'Restore' : 'Hide'}</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'notifications' && (
          <div className="card">
            <div className="table-wrap">
              <table className="db-table">
                <thead><tr><th>Recipient</th><th>Type</th><th>Title</th><th>Message</th><th>Status</th><th>Date</th></tr></thead>
                <tbody>
                  {adminPage.rows.map((n) => (
                    <tr key={n._id}>
                      <td>{n.userId?.name || '—'}</td><td className="mono">{n.type}</td><td>{n.title}</td>
                      <td>{n.message}</td><td><span className="badge badge-muted">{n.isRead ? 'Read' : 'Unread'}</span></td>
                      <td>{formatDate(n.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'announcements' && (
          <div className="card">
            <h2 style={{ fontSize: '1.45rem', marginBottom: 14 }}>Send Platform Announcement</h2>
            <form onSubmit={sendAnnouncement} className="form-grid">
              <div className="field">
                <label htmlFor="announcement-audience">Audience</label>
                <select id="announcement-audience" className="input" value={announcement.audience} onChange={(e) => setAnnouncement({ ...announcement, audience: e.target.value })}>
                  <option value="all">All users</option>
                  <option value="buyers">Buyers only</option>
                  <option value="sellers">Sellers only</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="announcement-title">Title</label>
                <input id="announcement-title" className="input" value={announcement.title} onChange={(e) => setAnnouncement({ ...announcement, title: e.target.value })} required />
              </div>
              <div className="field field-full">
                <label htmlFor="announcement-message">Message</label>
                <textarea id="announcement-message" className="textarea" value={announcement.message} onChange={(e) => setAnnouncement({ ...announcement, message: e.target.value })} required />
              </div>
              <button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>Send Announcement</button>
            </form>
          </div>
        )}

        {tab === 'content' && (
          <div className="compare-split">
            <div className="card">
              <h2 style={{ fontSize: '1.45rem', marginBottom: 14 }}>Website Content Editor</h2>
              <form onSubmit={saveWebsiteContent} className="form-grid">
                <div className="field"><label>Content key</label><input className="input" value={contentForm.key} onChange={(e) => setContentForm({ ...contentForm, key: e.target.value })} required /></div>
                <div className="field"><label>Content type</label><select className="input" value={contentForm.type} onChange={(e) => setContentForm({ ...contentForm, type: e.target.value })}><option value="banner">Banner</option><option value="announcement">Announcement</option><option value="about">About Us</option><option value="contact">Contact</option><option value="faq">FAQ</option><option value="footer">Footer</option><option value="promotion">Promotion</option><option value="featured_product">Featured Product</option><option value="featured_supplier">Featured Supplier</option><option value="featured_category">Featured Category</option></select></div>
                <div className="field"><label>Title</label><input className="input" value={contentForm.title} onChange={(e) => setContentForm({ ...contentForm, title: e.target.value })} /></div>
                <div className="field"><label>Subtitle</label><input className="input" value={contentForm.subtitle} onChange={(e) => setContentForm({ ...contentForm, subtitle: e.target.value })} /></div>
                <div className="field field-full"><label>Content</label><textarea className="textarea" value={contentForm.content} onChange={(e) => setContentForm({ ...contentForm, content: e.target.value })} /></div>
                <button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>Save Content</button>
              </form>
            </div>
            <div className="card">
              <h2 style={{ fontSize: '1.45rem', marginBottom: 14 }}>Published Website Records</h2>
              {websiteContent.length === 0 ? <p style={{ color: 'var(--ink-secondary)' }}>No website content records yet.</p> : websiteContent.map((item) => (
                <button type="button" key={item._id} className="neg-list-item" style={{ marginBottom: 8 }} onClick={() => setContentForm({ key: item.key, type: item.type, title: item.title || '', subtitle: item.subtitle || '', content: item.content || '', active: item.active !== false, sortOrder: item.sortOrder || 0 })}>
                  <strong>{item.key}</strong><div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{item.type} · {item.title || 'Untitled'}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'support' && (
          <div className="card">
            <div className="table-wrap">
              <table className="db-table"><thead><tr><th>User</th><th>Subject</th><th>Category</th><th>Priority</th><th>Status</th><th>Response</th><th>Action</th></tr></thead><tbody>
                {adminPage.rows.map((ticket) => (
                  <tr key={ticket._id}>
                    <td>{ticket.userId?.name}<div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{ticket.userId?.email}</div></td>
                    <td><strong>{ticket.subject}</strong><div style={{ maxWidth: 260, fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{ticket.message}</div></td>
                    <td>{ticket.category}</td><td>{ticket.priority}</td><td><span className="badge badge-gold">{ticket.status}</span></td><td>{ticket.adminResponse || '—'}</td>
                    <td><select className="input" value={ticket.status} onChange={(e) => updateSupportTicket(ticket, e.target.value)}><option value="open">Open</option><option value="in_review">In review</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></td>
                  </tr>
                ))}
              </tbody></table>
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="card">
            <h2 style={{ fontSize: '1.45rem', marginBottom: 14 }}>Platform Settings</h2>
            <form onSubmit={saveSettings} className="form-grid">
              {[['platformName','Platform name'],['supportEmail','Support email'],['supportPhone','Support phone'],['contactAddress','Contact address'],['timezone','Timezone'],['currency','Currency']].map(([key,label]) => (
                <div className="field" key={key}><label>{label}</label><input className="input" value={settingsForm[key] || ''} onChange={(e) => setSettingsForm({ ...settingsForm, [key]: e.target.value })} /></div>
              ))}
              <div className="field"><label>Maintenance mode</label><select className="input" value={String(settingsForm.maintenanceMode || false)} onChange={(e) => setSettingsForm({ ...settingsForm, maintenanceMode: e.target.value === 'true' })}><option value="false">Off</option><option value="true">On</option></select></div>
              <button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>Save Settings</button>
            </form>
          </div>
        )}

        {tab === 'logs' && (
          <div className="card">
            <div className="table-wrap"><table className="db-table"><thead><tr><th>Admin</th><th>Action</th><th>Model</th><th>Details</th><th>Timestamp</th></tr></thead><tbody>
              {adminPage.rows.map((log) => <tr key={log._id}><td>{log.adminId?.name}</td><td>{log.action}</td><td>{log.affectedModel}</td><td style={{ maxWidth: 300 }}>{JSON.stringify(log.details)}</td><td>{formatDate(log.createdAt)}</td></tr>)}
            </tbody></table></div>
          </div>
        )}

        {tab === 'profile' && adminProfile && (
          <div className="compare-split">
            <div className="card"><h2 style={{ fontSize: '1.45rem', marginBottom: 14 }}>Admin Profile</h2><form onSubmit={saveAdminProfile} className="form-grid"><div className="field"><label>Name</label><input className="input" value={adminProfile.name || ''} onChange={(e) => setAdminProfile({ ...adminProfile, name: e.target.value })} /></div><div className="field"><label>Email</label><input className="input" value={adminProfile.email || ''} onChange={(e) => setAdminProfile({ ...adminProfile, email: e.target.value })} /></div><div className="field field-full"><label>Mobile</label><input className="input" value={adminProfile.mobile || ''} onChange={(e) => setAdminProfile({ ...adminProfile, mobile: e.target.value })} /></div><button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>Save Profile</button></form></div>
            <div className="card"><h2 style={{ fontSize: '1.45rem', marginBottom: 14 }}>Change Password</h2><form onSubmit={changeAdminPassword} className="form-grid"><div className="field field-full"><label>Current password</label><input type="password" className="input" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} required /></div><div className="field field-full"><label>New password</label><input type="password" className="input" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} required /></div><button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>Change Password</button></form></div>
          </div>
        )}

        {tab === 'categories' && (
          <div className="compare-split">
            <div className="card">
              <h2 style={{ fontSize: '1.45rem', marginBottom: 14 }}>Add Product Category</h2>
              <form onSubmit={addCategory} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="field">
                  <label htmlFor="cat-name">Category Name</label>
                  <input id="cat-name" className="input" value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} required />
                </div>
                <div className="field">
                  <label htmlFor="cat-desc">Description</label>
                  <textarea id="cat-desc" className="textarea" value={newCat.description} onChange={(e) => setNewCat({ ...newCat, description: e.target.value })} />
                </div>
                <button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>
                  <Plus size={14} /> Add Category
                </button>
              </form>
            </div>

            <div className="card">
              <h2 style={{ fontSize: '1.45rem', marginBottom: 14 }}>Active Categories</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {categories.map((c) => (
                  <div key={c._id} className="neg-list-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong>{c.name}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>{c.description}</div>
                    </div>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteCategory(c._id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="card">
            <div className="table-wrap">
              <table className="db-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email / Mobile</th>
                    <th>Role</th>
                    <th>Business</th>
                    <th>Account State</th>
                    <th>Control</th>
                  </tr>
                </thead>
                <tbody>
                  {adminPage.rows.map((u) => (
                    <tr key={u._id}>
                      <td><strong>{u.name}</strong></td>
                      <td>
                        <div>{u.email}</div>
                        <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{u.mobile}</div>
                      </td>
                      <td><span className="badge badge-gold">{u.role}</span></td>
                      <td>{u.businessId?.businessName || 'Platform Admin'}</td>
                      <td>
                        <span className={`badge ${u.isActive ? 'badge-emerald' : 'badge-crimson'}`}>
                          {u.isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td>
                        {u.role !== 'admin' && (
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleUser(u._id)}>
                              {u.isActive ? 'Suspend' : 'Activate'}
                            </button>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => editUser(u)}>Edit</button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteUser(u)}>Delete</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        </div>
        </div>
      </div>
    </div>
  );
}
