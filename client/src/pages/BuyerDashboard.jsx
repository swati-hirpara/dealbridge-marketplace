import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Edit3, FileText, Handshake, PackageCheck } from 'lucide-react';
import { apiRequest, formatDate, formatINR } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ModalDialog from '../components/ModalDialog';

export default function BuyerDashboard() {
  const { user, business, setBusiness, addToast } = useAuth();
  const [quotations, setQuotations] = useState([]);
  const [negotiations, setNegotiations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({});

  useEffect(() => {
    Promise.all([
      apiRequest('/quotations/buyer'),
      apiRequest('/negotiations'),
      apiRequest('/orders/buyer'),
    ])
      .then(([q, n, o]) => {
        setQuotations(q);
        setNegotiations(n);
        setOrders(o);
      })
      .catch((err) => addToast(err.message, 'error'));
  }, [addToast]);

  useEffect(() => {
    if (business) {
      setProfileForm({
        businessName: business.businessName || '',
        ownerName: business.ownerName || '',
        businessType: business.businessType || 'Industrial Buyer',
        address: business.address || '',
        city: business.city || '',
        state: business.state || '',
        gstNumber: business.gstNumber || '',
        description: business.description || '',
      });
    }
  }, [business]);

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const updated = await apiRequest('/businesses/profile', {
        method: 'PUT',
        body: JSON.stringify(profileForm),
      });
      setBusiness(updated);
      setProfileOpen(false);
      addToast('Business profile updated.');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const totalSpend = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="badge badge-gold">Buyer Procurement Desk</span>
            <h1 style={{ fontSize: '2.4rem', marginTop: 10 }}>
              {business?.businessName || user?.name}
            </h1>
            <p className="section-sub">
              {business?.city}, {business?.state} · Manage quotation requests, active price negotiations, and bulk orders.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setProfileOpen(true)}>
              <Edit3 size={14} /> Edit Business Profile
            </button>
            <Link to="/products" className="btn btn-primary btn-sm" data-cursor="Browse">
              Source Products <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        <div className="kpi-grid">
          <div className="kpi-card">
            <span className="kpi-label">Sent RFQs</span>
            <div className="kpi-value">{quotations.length}</div>
            <Link to="/quotations" style={{ fontSize: '0.8rem', color: 'var(--gold-400)' }}>Compare quotations →</Link>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Active Negotiations</span>
            <div className="kpi-value">{negotiations.filter((n) => n.status === 'active').length}</div>
            <Link to="/negotiations" style={{ fontSize: '0.8rem', color: 'var(--gold-400)' }}>Open negotiation studio →</Link>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Bulk Orders Placed</span>
            <div className="kpi-value">{orders.length}</div>
            <Link to="/orders" style={{ fontSize: '0.8rem', color: 'var(--gold-400)' }}>Track shipments →</Link>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Total Contract Value</span>
            <div className="kpi-value mono" style={{ fontSize: '1.65rem', color: 'var(--gold-400)' }}>
              {formatINR(totalSpend)}
            </div>
            <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Verified B2B volume</span>
          </div>
        </div>

        <div className="compare-split">
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: '1.45rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Handshake size={18} color="var(--gold-400)" /> Active Negotiations
              </h2>
              <Link to="/negotiations" className="btn btn-ghost btn-sm">View All</Link>
            </div>
            {negotiations.length === 0 ? (
              <p style={{ color: 'var(--ink-secondary)' }}>No negotiations started yet. Request a quotation from any product first.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {negotiations.slice(0, 4).map((n) => (
                  <Link
                    key={n._id}
                    to={`/negotiations?id=${n._id}`}
                    className="neg-list-item"
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <strong>{n.productId?.name}</strong>
                      <span className={`badge ${n.status === 'active' ? 'badge-gold' : n.status === 'accepted' || n.status === 'converted' ? 'badge-emerald' : 'badge-crimson'}`}>
                        {n.status}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', display: 'flex', justifyContent: 'space-between' }}>
                      <span>{n.sellerId?.businessId?.businessName || n.sellerId?.name}</span>
                      <span className="mono" style={{ color: 'var(--gold-400)' }}>
                        Current: {formatINR(n.currentOfferPrice)}/{n.productId?.unit}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: '1.45rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileText size={18} color="var(--gold-400)" /> Recent Quotations
              </h2>
              <Link to="/quotations" className="btn btn-ghost btn-sm">Compare All</Link>
            </div>
            {quotations.length === 0 ? (
              <p style={{ color: 'var(--ink-secondary)' }}>No quotation requests sent yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {quotations.slice(0, 4).map((q) => (
                  <div key={q._id} className="neg-list-item">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <strong>{q.productId?.name}</strong>
                      <span className={`badge ${q.status === 'quoted' ? 'badge-emerald' : q.status === 'negotiating' ? 'badge-gold' : 'badge-muted'}`}>
                        {q.status}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Qty: {q.requestedQuantity} {q.productId?.unit}</span>
                      <span className="mono">
                        {q.sellerQuotedPrice ? `Quoted ${formatINR(q.sellerQuotedPrice)}` : `Target ${formatINR(q.buyerExpectedPrice)}`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card" style={{ marginTop: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: '1.45rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <PackageCheck size={18} color="var(--gold-400)" /> Recent Bulk Orders
            </h2>
            <Link to="/orders" className="btn btn-ghost btn-sm">Order Tracker</Link>
          </div>
          {orders.length === 0 ? (
            <p style={{ color: 'var(--ink-secondary)' }}>No orders placed yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="db-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Product</th>
                    <th>Supplier</th>
                    <th>Final Rate</th>
                    <th>Total</th>
                    <th>Expected Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice(0, 5).map((o) => (
                    <tr key={o._id}>
                      <td className="mono">{o.orderNumber}</td>
                      <td>{o.productId?.name}</td>
                      <td>{o.sellerId?.businessId?.businessName || o.sellerId?.name}</td>
                      <td className="mono">{formatINR(o.finalPrice)}/{o.unit}</td>
                      <td className="mono">{formatINR(o.totalAmount)}</td>
                      <td>{formatDate(o.expectedDeliveryDate)}</td>
                      <td><span className="badge badge-gold">{o.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ModalDialog open={profileOpen} onClose={() => setProfileOpen(false)} title="Edit Business Profile">
        <form onSubmit={saveProfile} className="form-grid">
          <div className="field">
            <label htmlFor="bp-name">Business Name</label>
            <input id="bp-name" className="input" value={profileForm.businessName || ''} onChange={(e) => setProfileForm({ ...profileForm, businessName: e.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="bp-owner">Owner Name</label>
            <input id="bp-owner" className="input" value={profileForm.ownerName || ''} onChange={(e) => setProfileForm({ ...profileForm, ownerName: e.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="bp-city">City</label>
            <input id="bp-city" className="input" value={profileForm.city || ''} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="bp-gst">GST Number</label>
            <input id="bp-gst" className="input mono" value={profileForm.gstNumber || ''} onChange={(e) => setProfileForm({ ...profileForm, gstNumber: e.target.value })} />
          </div>
          <div className="field field-full">
            <label htmlFor="bp-addr">Address</label>
            <input id="bp-addr" className="input" value={profileForm.address || ''} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} required />
          </div>
          <div className="field field-full">
            <label htmlFor="bp-desc">Description</label>
            <textarea id="bp-desc" className="textarea" value={profileForm.description || ''} onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })} />
          </div>
          <div className="field-full modal-foot" style={{ padding: 0, borderTop: 'none' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setProfileOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary"><Building2 size={15} /> Save Profile</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
