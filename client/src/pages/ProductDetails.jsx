import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Building2, Layers, MapPin, Send, Star, Truck } from 'lucide-react';
import { apiRequest, formatINR } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ModalDialog from '../components/ModalDialog';

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, addToast } = useAuth();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rfqOpen, setRfqOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [rfq, setRfq] = useState({
    requestedQuantity: 500,
    buyerExpectedPrice: 70,
    requiredDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
    deliveryLocation: '',
    buyerNotes: '',
  });

  useEffect(() => {
    apiRequest(`/products/${id}`)
      .then((data) => {
        setProduct(data);
        setRfq((prev) => ({
          ...prev,
          requestedQuantity: Math.max(data.minOrderQuantity || 10, 500),
          buyerExpectedPrice: Math.max(1, Math.round(data.expectedPrice * 0.92)),
        }));
      })
      .catch((err) => addToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [id, addToast]);

  const openRfqWithPreset = (qty, discountPct, note = '') => {
    if (!user) {
      addToast('Sign in as a Buyer to send a Request for Quotation.', 'error');
      navigate('/login');
      return;
    }
    if (user.role === 'seller') {
      addToast('Switch to a Buyer account to send RFQs.', 'error');
      return;
    }
    setRfq((prev) => ({
      ...prev,
      requestedQuantity: qty,
      buyerExpectedPrice: Math.max(1, Math.round(product.expectedPrice * (1 - discountPct))),
      buyerNotes: note,
    }));
    setRfqOpen(true);
  };

  const handleRfqSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/quotations', {
        method: 'POST',
        body: JSON.stringify({ productId: product._id, ...rfq }),
      });
      addToast('Quotation request dispatched to supplier!');
      setRfqOpen(false);
      navigate('/quotations');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="page-shell"><div className="container"><div className="card">Loading product details...</div></div></div>;
  if (!product) return <div className="page-shell"><div className="container"><div className="card">Product not found.</div></div></div>;

  const biz = product.businessId || {};
  const isOwner = user && product.sellerId?._id === user._id;

  const tiers = [
    { label: 'Standard MOQ', qty: product.minOrderQuantity, disc: 0.03 },
    { label: 'Truckload Lot', qty: Math.max(product.minOrderQuantity * 3, 1000), disc: 0.08 },
    { label: 'Annual Contract', qty: Math.max(product.minOrderQuantity * 8, 3000), disc: 0.13 },
  ];

  return (
    <div className="page-shell">
      <div className="container">
        <Link to="/products" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>
          <ArrowLeft size={15} /> Back to Marketplace
        </Link>

        <div className="detail-grid">
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <img
              src={product.images?.[0] || '/products/p01.jpg'}
              alt={product.name}
              style={{ width: '100%', height: 360, objectFit: 'cover' }}
            />
            <div style={{ padding: 22 }}>
              <h2 style={{ fontSize: '1.3rem', marginBottom: 12 }}>Technical Specifications</h2>
              {product.specifications?.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {product.specifications.map((sp, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        borderRadius: 8,
                        background: 'var(--bg-elevated)',
                        fontSize: '0.88rem',
                      }}
                    >
                      <span style={{ color: 'var(--ink-muted)' }}>{sp.key}</span>
                      <span className="mono">{sp.value}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
                  Standard industrial grade specification available on quotation.
                </p>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="card">
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                <span className="badge badge-gold">{product.category}</span>
                {biz.verified && (
                  <span className="badge badge-emerald">
                    <BadgeCheck size={14} /> Verified Partner
                  </span>
                )}
              </div>

              <h1 style={{ fontSize: '2.3rem', marginBottom: 10 }}>{product.name}</h1>
              <p style={{ color: 'var(--ink-secondary)', marginBottom: 20 }}>{product.description}</p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: 12,
                  padding: 16,
                  borderRadius: 14,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  marginBottom: 18,
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>Reference Price</div>
                  <div className="mono" style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                    {formatINR(product.expectedPrice)}/{product.unit}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>Min Order (MOQ)</div>
                  <div className="mono" style={{ fontSize: '1.15rem', fontWeight: 600 }}>
                    {product.minOrderQuantity} {product.unit}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>Available Stock</div>
                  <div className="mono" style={{ fontSize: '1.15rem', fontWeight: 600 }}>
                    {product.availableQuantity.toLocaleString('en-IN')} {product.unit}
                  </div>
                </div>
              </div>

              {/* Bulk Volume Tier Estimator */}
              <div style={{ marginBottom: 18 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Layers size={14} color="var(--accent-warm)" /> Estimated Bulk Negotiation Tiers (Click to Pre-fill RFQ)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {tiers.map((t) => (
                    <button
                      key={t.label}
                      type="button"
                      className="neg-list-item"
                      style={{ padding: 10 }}
                      onClick={() => !isOwner && openRfqWithPreset(t.qty, t.disc, `Requesting ${t.label} pricing for ${t.qty} ${product.unit}.`)}
                    >
                      <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>{t.label}</div>
                      <div className="mono" style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--accent-primary)' }}>
                        {formatINR(Math.round(product.expectedPrice * (1 - t.disc)))}/{product.unit}
                      </div>
                      <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--emerald-400)' }}>
                        {t.qty}+ {product.unit} (-{Math.round(t.disc * 100)}%)
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: '0.88rem', color: 'var(--ink-secondary)', marginBottom: 20 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={15} color="var(--accent-warm)" /> {product.location}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Truck size={15} color="var(--accent-primary)" /> Est. Dispatch: {product.deliveryDays} Days
                </span>
              </div>

              {!isOwner && (
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    onClick={() => openRfqWithPreset(Math.max(product.minOrderQuantity || 10, 500), 0.08)}
                    data-cursor="Send RFQ"
                  >
                    <Send size={16} />
                    Request Quotation & Negotiate Price
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => openRfqWithPreset(product.minOrderQuantity, 0, 'Sample evaluation lot requested prior to annual bulk contract.')}
                  >
                    Request Sample Lot
                  </button>
                </div>
              )}
            </div>

            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Building2 size={20} color="var(--accent-primary)" />
                  <div>
                    <h2 style={{ fontSize: '1.35rem' }}>{biz.businessName}</h2>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                      {biz.businessType} · {biz.city}, {biz.state}
                    </div>
                  </div>
                </div>
                {biz.ratingAvg > 0 && (
                  <span className="badge badge-gold">
                    <Star size={13} fill="var(--accent-warm)" color="var(--accent-warm)" /> {biz.ratingAvg} / 5 ({biz.ratingCount})
                  </span>
                )}
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', marginBottom: 14 }}>
                {biz.description}
              </p>
              <Link to={`/suppliers/${biz._id}`} className="btn btn-outline btn-sm">
                Inspect Full Supplier Profile & Reviews
              </Link>
            </div>
          </div>
        </div>
      </div>

      <ModalDialog open={rfqOpen} onClose={() => setRfqOpen(false)} title={`Send RFQ: ${product.name}`}>
        <form onSubmit={handleRfqSubmit} className="form-grid">
          <div className="field">
            <label htmlFor="rfq-qty">Quantity ({product.unit})</label>
            <input
              id="rfq-qty"
              type="number"
              min="1"
              className="input"
              value={rfq.requestedQuantity}
              onChange={(e) => setRfq({ ...rfq, requestedQuantity: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="rfq-price">Your Target Price (₹/{product.unit})</label>
            <input
              id="rfq-price"
              type="number"
              min="1"
              className="input"
              value={rfq.buyerExpectedPrice}
              onChange={(e) => setRfq({ ...rfq, buyerExpectedPrice: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="rfq-date">Required Delivery Date</label>
            <input
              id="rfq-date"
              type="date"
              className="input"
              value={rfq.requiredDate}
              onChange={(e) => setRfq({ ...rfq, requiredDate: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="rfq-loc">Delivery Location</label>
            <input
              id="rfq-loc"
              className="input"
              placeholder="Factory / GIDC location"
              value={rfq.deliveryLocation}
              onChange={(e) => setRfq({ ...rfq, deliveryLocation: e.target.value })}
            />
          </div>
          <div className="field field-full">
            <label htmlFor="rfq-notes">Procurement Notes</label>
            <textarea
              id="rfq-notes"
              className="textarea"
              placeholder="Specify test certificates, payment terms, or transport preferences..."
              value={rfq.buyerNotes}
              onChange={(e) => setRfq({ ...rfq, buyerNotes: e.target.value })}
            />
          </div>
          <div
            className="field-full"
            style={{
              padding: 12,
              borderRadius: 10,
              background: 'var(--accent-primary-soft)',
              border: '1px solid var(--accent-primary-border)',
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>Estimated Target Deal Value</span>
            <span className="mono" style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
              {formatINR(Number(rfq.requestedQuantity || 0) * Number(rfq.buyerExpectedPrice || 0))}
            </span>
          </div>
          <div className="field-full modal-foot" style={{ padding: 0, borderTop: 'none' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setRfqOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Send size={15} />
              {submitting ? 'Dispatching...' : 'Submit Quotation Request'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
