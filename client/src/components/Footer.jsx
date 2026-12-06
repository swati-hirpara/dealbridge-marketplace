import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { user, addToast } = useAuth();
  const [settings, setSettings] = useState({});
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportForm, setSupportForm] = useState({ subject: '', category: 'support', message: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest('/site/settings').then(setSettings).catch(() => setSettings({}));
  }, []);

  const submitSupport = async (event) => {
    event.preventDefault();
    if (!user) {
      addToast('Please log in to submit a support request.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/support', {
        method: 'POST',
        body: JSON.stringify(supportForm),
      });
      setSupportForm({ subject: '', category: 'support', message: '' });
      setSupportOpen(false);
      addToast('Support request submitted.');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <footer className="footer no-print">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand-mark" style={{ marginBottom: 14 }}>
              <div className="brand-emblem">D</div>
              <div className="brand-text">
                <span className="brand-title">DealBridge</span>
                <span className="brand-sub">Industrial B2B Exchange</span>
              </div>
            </div>
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', maxWidth: 360 }}>
              A centralized B2B trade floor where manufacturers, wholesalers, and enterprise buyers exchange RFQs, negotiate bulk pricing with AI-guided benchmarks, and generate GST trade contracts.
            </p>
          </div>

          <div>
            <h3 style={{ fontSize: '1.1rem', marginBottom: 12, color: 'var(--accent-primary)' }}>Marketplace</h3>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
              <li><Link to="/products">50+ Bulk Commodities</Link></li>
              <li><Link to="/quotations">Quotation Comparison</Link></li>
              <li><Link to="/negotiations">Negotiation Studio</Link></li>
              <li><Link to="/orders">Order & GST Invoice</Link></li>
            </ul>
          </div>

          <div>
            <h3 style={{ fontSize: '1.1rem', marginBottom: 12, color: 'var(--accent-primary)' }}>Portals</h3>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
              <li><Link to="/register">Register Business</Link></li>
              <li><Link to="/login">Sign In</Link></li>
              <li><Link to="/buyer/dashboard">Buyer Desk</Link></li>
              <li><Link to="/seller/dashboard">Seller Desk</Link></li>
              <li><Link to="/admin">Admin Command Center</Link></li>
            </ul>
          </div>

          <div>
            <h3 style={{ fontSize: '1.1rem', marginBottom: 12, color: 'var(--accent-primary)' }}>Industrial Hubs</h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
              {settings.contactAddress || 'Bhavnagar Steel Cluster · Ahmedabad GIDC · Surat Textile & Infra · Vadodara Polymers · Rajkot Engineering · Jamnagar Brass'}
            </p>
            {(settings.supportEmail || settings.supportPhone) && (
              <p style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', marginTop: 8 }}>
                {settings.supportEmail && <>{settings.supportEmail}<br /></>}
                {settings.supportPhone}
              </p>
            )}
            <button type="button" className="btn btn-outline btn-sm" style={{ marginTop: 12 }} onClick={() => setSupportOpen((open) => !open)}>
              {supportOpen ? 'Close Support' : 'Contact Support'}
            </button>
          </div>
        </div>

        <div
          style={{
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: 20,
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            fontSize: '0.82rem',
            color: 'var(--ink-muted)',
          }}
        >
          <span>© 2026 DealBridge B2B Negotiation Marketplace · MCA Final-Year Project (MERN Stack)</span>
          <span>MongoDB · Express.js · React.js · Node.js</span>
        </div>
      </div>
      {supportOpen && (
        <div className="container" style={{ marginBottom: 24 }}>
          <form onSubmit={submitSupport} className="card form-grid">
            <div className="field">
              <label>Subject</label>
              <input className="input" value={supportForm.subject} onChange={(e) => setSupportForm({ ...supportForm, subject: e.target.value })} required />
            </div>
            <div className="field">
              <label>Category</label>
              <select className="input" value={supportForm.category} onChange={(e) => setSupportForm({ ...supportForm, category: e.target.value })}>
                <option value="support">Support</option>
                <option value="complaint">Complaint</option>
                <option value="billing">Billing</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="field field-full">
              <label>Message</label>
              <textarea className="textarea" value={supportForm.message} onChange={(e) => setSupportForm({ ...supportForm, message: e.target.value })} required />
            </div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={submitting} style={{ width: 'fit-content' }}>
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>
        </div>
      )}
    </footer>
  );
}
