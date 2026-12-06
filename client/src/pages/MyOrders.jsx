import { useEffect, useState } from 'react';
import { Check, FileText, Printer, Star, Truck } from 'lucide-react';
import { apiRequest, formatDate, formatINR } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ModalDialog from '../components/ModalDialog';
import InvoiceModal from '../components/InvoiceModal';

const STAGES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export default function MyOrders() {
  const { user, addToast } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [invoiceOrder, setInvoiceOrder] = useState(null);

  const [reviewOrder, setReviewOrder] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    qualityRating: 5,
    communicationRating: 5,
    deliveryRating: 5,
    comment: '',
  });

  const loadOrders = async () => {
    setLoading(true);
    try {
      const endpoint = user?.role === 'seller' ? '/orders/seller' : '/orders/buyer';
      const data = await apiRequest(endpoint);
      setOrders(data);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [user?.role]);

  const updateOrderStatus = async (orderId, status) => {
    try {
      const updated = await apiRequest(`/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
      addToast(`Order updated to ${status}`);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/reviews', {
        method: 'POST',
        body: JSON.stringify({ orderId: reviewOrder._id, ...reviewForm }),
      });
      addToast('Review published! Seller rating updated.');
      setReviewOrder(null);
      await loadOrders();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const isSeller = user?.role === 'seller';

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="badge badge-gold">Module 7 & 9 · Fulfillment & GST Invoices</span>
            <h1 style={{ fontSize: '2.4rem', marginTop: 10 }}>
              {isSeller ? 'Customer Bulk Orders' : 'My Bulk Orders & Tracking'}
            </h1>
            <p className="section-sub">
              Track verified B2B dispatches and generate official CGST/SGST or IGST deal invoices.
            </p>
          </div>
          <button type="button" className="btn btn-outline btn-sm no-print" onClick={() => window.print()}>
            <Printer size={14} /> Print Ledger
          </button>
        </div>

        {loading ? (
          <div className="card">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 48 }}>
            <Truck size={32} color="var(--accent-primary)" style={{ margin: '0 auto 12px' }} />
            <h2>No Bulk Orders Yet</h2>
            <p style={{ color: 'var(--ink-secondary)', marginTop: 8 }}>
              Finalise a negotiation or accept a supplier quotation to place your first bulk order.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {orders.map((order) => {
              const stageIdx = STAGES.indexOf(order.status);
              return (
                <div key={order._id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <span className="badge badge-gold mono">{order.orderNumber}</span>
                        <span
                          className={`badge ${
                            order.status === 'Delivered'
                              ? 'badge-emerald'
                              : order.status === 'Cancelled'
                                ? 'badge-crimson'
                                : 'badge-sky'
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>
                      <h2 style={{ fontSize: '1.55rem' }}>{order.productId?.name}</h2>
                      <div style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)', marginTop: 4 }}>
                        {isSeller
                          ? `Buyer: ${order.buyerId?.businessId?.businessName || order.buyerId?.name}`
                          : `Supplier: ${order.sellerId?.businessId?.businessName || order.sellerId?.name}`}
                        {' · '}Ordered {formatDate(order.createdAt)} · Expected {formatDate(order.expectedDeliveryDate)}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                        Delivery Address: {order.deliveryAddress}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                        Negotiated Rate: <span className="mono">{formatINR(order.finalPrice)}/{order.unit}</span> × {order.quantity} {order.unit}
                      </div>
                      <div className="mono" style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--accent-primary)', marginTop: 4 }}>
                        {formatINR(order.totalAmount)}
                      </div>

                      <div className="no-print" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 10, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setInvoiceOrder(order)}
                        >
                          <FileText size={14} /> GST Tax Invoice
                        </button>

                        {isSeller && !['Delivered', 'Cancelled'].includes(order.status) && (
                          <select
                            aria-label={`Update status for ${order.orderNumber}`}
                            className="select"
                            style={{ width: 'auto', padding: '7px 12px', fontSize: '0.82rem' }}
                            value={order.status}
                            onChange={(e) => updateOrderStatus(order._id, e.target.value)}
                          >
                            {[...STAGES, 'Cancelled'].map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        )}

                        {!isSeller && order.status === 'Pending' && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => updateOrderStatus(order._id, 'Cancelled')}
                          >
                            Cancel Order
                          </button>
                        )}

                        {!isSeller && order.status === 'Delivered' && !order.isReviewed && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => setReviewOrder(order)}
                          >
                            <Star size={14} /> Rate Supplier
                          </button>
                        )}

                        {!isSeller && order.isReviewed && (
                          <span className="badge badge-emerald">Reviewed</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {order.status !== 'Cancelled' && (
                    <div className="order-stepper">
                      {STAGES.map((stage, idx) => {
                        const cls = idx < stageIdx ? 'done' : idx === stageIdx ? 'current' : '';
                        return (
                          <div key={stage} className={`step-node ${cls}`}>
                            <Check size={14} />
                            <span>{stage}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <InvoiceModal open={Boolean(invoiceOrder)} onClose={() => setInvoiceOrder(null)} order={invoiceOrder} />

      <ModalDialog
        open={Boolean(reviewOrder)}
        onClose={() => setReviewOrder(null)}
        title={`Rate Supplier: ${reviewOrder?.sellerId?.businessId?.businessName || ''}`}
      >
        <form onSubmit={submitReview} className="form-grid">
          <div className="field">
            <label htmlFor="rev-qual">Product Quality (1–5)</label>
            <input id="rev-qual" type="number" min="1" max="5" step="0.5" className="input" value={reviewForm.qualityRating} onChange={(e) => setReviewForm({ ...reviewForm, qualityRating: e.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="rev-comm">Communication (1–5)</label>
            <input id="rev-comm" type="number" min="1" max="5" step="0.5" className="input" value={reviewForm.communicationRating} onChange={(e) => setReviewForm({ ...reviewForm, communicationRating: e.target.value })} required />
          </div>
          <div className="field field-full">
            <label htmlFor="rev-del">Delivery Timeliness (1–5)</label>
            <input id="rev-del" type="number" min="1" max="5" step="0.5" className="input" value={reviewForm.deliveryRating} onChange={(e) => setReviewForm({ ...reviewForm, deliveryRating: e.target.value })} required />
          </div>
          <div className="field field-full">
            <label htmlFor="rev-cmt">Review Feedback</label>
            <textarea id="rev-cmt" className="textarea" placeholder="Share feedback on material grade, packaging, and dispatch..." value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} required />
          </div>
          <div className="field-full modal-foot" style={{ padding: 0, borderTop: 'none' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setReviewOrder(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Submit Supplier Review</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
