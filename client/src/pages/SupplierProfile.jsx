import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertTriangle, BadgeCheck, Building2, MapPin, Star } from 'lucide-react';
import { apiRequest, formatDate } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import ModalDialog from '../components/ModalDialog';

export default function SupplierProfile() {
  const { id } = useParams();
  const { user, addToast } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('');

  useEffect(() => {
    apiRequest(`/businesses/${id}`)
      .then(setData)
      .catch((err) => addToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [id, addToast]);

  const submitReport = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest(`/businesses/${id}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      addToast(res.message);
      setReason('');
      setReportOpen(false);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  if (loading) return <div className="page-shell"><div className="container"><div className="card">Loading supplier profile...</div></div></div>;
  if (!data) return <div className="page-shell"><div className="container"><div className="card">Supplier not found.</div></div></div>;

  const { business, products, reviews } = data;

  return (
    <div className="page-shell">
      <div className="container">
        <div className="card" style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 18 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
                <span className="badge badge-gold">{business.businessType}</span>
                {business.verified ? (
                  <span className="badge badge-emerald"><BadgeCheck size={14} /> Verified Business</span>
                ) : (
                  <span className="badge badge-amber">Verification Pending</span>
                )}
                {business.gstNumber && <span className="badge badge-muted mono">GSTIN: {business.gstNumber}</span>}
              </div>

              <h1 style={{ fontSize: '2.4rem', marginBottom: 6 }}>{business.businessName}</h1>
              <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', color: 'var(--ink-secondary)', fontSize: '0.9rem', marginBottom: 12 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Building2 size={15} color="var(--gold-500)" /> Owner: {business.ownerName}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={15} color="var(--gold-500)" /> {business.address}, {business.city}, {business.state}
                </span>
              </div>
              <p style={{ color: 'var(--ink-secondary)', maxWidth: 740 }}>{business.description}</p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10 }}>
              {business.ratingAvg > 0 && (
                <div style={{ padding: 14, borderRadius: 14, background: 'rgba(8,11,18,0.8)', border: '1px solid var(--gold-border)', minWidth: 210 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--gold-400)', fontWeight: 700, fontSize: '1.25rem' }}>
                    <Star size={18} fill="var(--gold-400)" /> {business.ratingAvg} / 5
                    <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>({business.ratingCount} reviews)</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)', marginTop: 6 }}>
                    Quality: {business.qualityAvg} · Comm: {business.communicationAvg} · Delivery: {business.deliveryAvg}
                  </div>
                </div>
              )}

              {user && user._id !== business.userId?._id && (
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setReportOpen(true)}>
                  <AlertTriangle size={14} /> Report Account
                </button>
              )}
            </div>
          </div>
        </div>

        <h2 style={{ fontSize: '1.8rem', marginBottom: 16 }}>Product Catalog ({products.length})</h2>
        <div className="product-grid" style={{ marginBottom: 38 }}>
          {products.map((p) => (
            <ProductCard key={p._id} product={{ ...p, businessId: business }} />
          ))}
        </div>

        <h2 style={{ fontSize: '1.8rem', marginBottom: 16 }}>Buyer Reviews ({reviews.length})</h2>
        {reviews.length === 0 ? (
          <div className="card" style={{ color: 'var(--ink-secondary)' }}>No verified order reviews yet.</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
            {reviews.map((rev) => (
              <div key={rev._id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <strong>{rev.buyerId?.name || 'Verified Buyer'}</strong>
                  <span className="badge badge-gold"><Star size={12} fill="var(--gold-400)" /> {rev.overallRating}/5</span>
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 8 }}>
                  {rev.productId?.name} · {formatDate(rev.createdAt)}
                </div>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <ModalDialog open={reportOpen} onClose={() => setReportOpen(false)} title="Report Business Account">
        <form onSubmit={submitReport} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label htmlFor="report-reason">Compliance / Dispute Reason</label>
            <textarea
              id="report-reason"
              className="textarea"
              placeholder="Describe inaccurate pricing, non-delivery, or suspicious conduct..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
          </div>
          <div className="modal-foot" style={{ padding: 0, borderTop: 'none' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setReportOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-danger">Submit Report to Admin</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
