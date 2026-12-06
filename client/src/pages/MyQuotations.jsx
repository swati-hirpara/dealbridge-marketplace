import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BadgeCheck, GitCompareArrows, Handshake, ShoppingBag, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { apiRequest, formatDate, formatINR } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ModalDialog from '../components/ModalDialog';

export default function MyQuotations() {
  const { user, addToast } = useAuth();
  const navigate = useNavigate();

  const [quotations, setQuotations] = useState([]);
  const [compareQuotes, setCompareQuotes] = useState([]);
  const [tab, setTab] = useState('list');
  const [loading, setLoading] = useState(true);

  // Seller respond modal
  const [respondTarget, setRespondTarget] = useState(null);
  const [respondForm, setRespondForm] = useState({
    sellerQuotedPrice: '',
    sellerMinQty: '',
    estimatedDeliveryDays: 5,
    sellerNotes: '',
  });

  // Buyer start negotiation modal
  const [negTarget, setNegTarget] = useState(null);
  const [negOffer, setNegOffer] = useState('');
  const [negMessage, setNegMessage] = useState('');

  const loadQuotations = async () => {
    setLoading(true);
    try {
      if (user?.role === 'seller') {
        const data = await apiRequest('/quotations/seller');
        setQuotations(data);
      } else {
        const [data, comp] = await Promise.all([
          apiRequest('/quotations/buyer'),
          apiRequest('/quotations/compare'),
        ]);
        setQuotations(data);
        setCompareQuotes(comp);
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuotations();
  }, [user?.role]);

  const submitSellerQuote = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/quotations/${respondTarget._id}/respond`, {
        method: 'PUT',
        body: JSON.stringify(respondForm),
      });
      addToast('Quotation submitted to buyer!');
      setRespondTarget(null);
      await loadQuotations();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const startNegotiation = async (e) => {
    e.preventDefault();
    try {
      const neg = await apiRequest('/negotiations/start', {
        method: 'POST',
        body: JSON.stringify({
          quotationId: negTarget._id,
          proposedPrice: Number(negOffer),
          quantity: negTarget.requestedQuantity,
          message: negMessage,
        }),
      });
      addToast(`Negotiation ${neg.negotiationCode} opened!`);
      setNegTarget(null);
      navigate(`/negotiations?id=${neg._id}`);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const placeDirectOrder = async (quote) => {
    try {
      const currentQuotations = await apiRequest('/quotations/buyer');
      setQuotations(currentQuotations);
      const currentQuote = currentQuotations.find((item) => item._id === quote._id);
      if (!currentQuote) {
        addToast('This quotation is no longer available.', 'error');
        return;
      }

      if (currentQuote.status === 'negotiating') {
        const negotiations = await apiRequest('/negotiations');
        const negotiation = negotiations.find((item) => {
          const linkedQuotationId = item.quotationId?._id || item.quotationId;
          return linkedQuotationId === currentQuote._id;
        });
        addToast('This RFQ has an active negotiation. Accept the final offer before ordering.', 'error');
        navigate(negotiation ? `/negotiations?id=${negotiation._id}` : '/negotiations');
        return;
      }

      if (!['quoted', 'accepted'].includes(currentQuote.status)) {
        addToast(`This quotation cannot be ordered while it is ${currentQuote.status}.`, 'error');
        return;
      }

      const order = await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({ quotationId: currentQuote._id }),
      });
      addToast(`Order ${order.orderNumber} placed!`);
      navigate('/orders');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const rejectQuote = async (id) => {
    try {
      await apiRequest(`/quotations/${id}/reject`, { method: 'PUT' });
      addToast('Quotation declined.');
      await loadQuotations();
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
            <span className="badge badge-gold">Module 4 & 6 · RFQ & Comparison</span>
            <h1 style={{ fontSize: '2.4rem', marginTop: 10 }}>
              {isSeller ? 'Incoming Buyer RFQs' : 'My Quotations & Supplier Comparison'}
            </h1>
            <p className="section-sub">
              {isSeller
                ? 'Review buyer volume requests and submit tailored B2B quotations.'
                : 'Compare quoted supplier rates, delivery timelines, and supplier ratings before opening price negotiations.'}
            </p>
          </div>

          {!isSeller && (
            <div className="tab-bar" style={{ marginBottom: 0 }}>
              <button
                type="button"
                className={`tab-btn ${tab === 'list' ? 'active' : ''}`}
                onClick={() => setTab('list')}
              >
                {tab === 'list' && <motion.span layoutId="quote-tab" className="tab-pill" />}
                All RFQs ({quotations.length})
              </button>
              <button
                type="button"
                className={`tab-btn ${tab === 'compare' ? 'active' : ''}`}
                onClick={() => setTab('compare')}
              >
                {tab === 'compare' && <motion.span layoutId="quote-tab" className="tab-pill" />}
                <GitCompareArrows size={14} style={{ marginRight: 5 }} />
                Compare Quotes ({compareQuotes.length})
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="card">Loading quotations...</div>
        ) : tab === 'compare' && !isSeller ? (
          <div className="card">
            <h2 style={{ fontSize: '1.6rem', marginBottom: 16 }}>Side-by-Side Supplier Quotation Comparison</h2>
            {compareQuotes.length === 0 ? (
              <p style={{ color: 'var(--ink-secondary)' }}>No supplier-quoted RFQs ready for comparison yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="db-table">
                  <thead>
                    <tr>
                      <th>Supplier</th>
                      <th>Product</th>
                      <th>Rate & Total</th>
                      <th>Delivery</th>
                      <th>Rating</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {compareQuotes.map((q) => {
                      const biz = q.productId?.businessId || {};
                      const total = (q.sellerQuotedPrice || 0) * q.requestedQuantity;
                      return (
                        <tr key={q._id}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{biz.businessName || q.sellerId?.name}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                              {biz.city} {biz.verified && <BadgeCheck size={12} color="var(--emerald-400)" style={{ display: 'inline' }} />}
                            </div>
                          </td>
                          <td>
                            <div>{q.productId?.name}</div>
                            <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                              {q.requestedQuantity} {q.productId?.unit}
                            </div>
                          </td>
                          <td>
                            <div className="mono" style={{ color: 'var(--gold-400)', fontWeight: 700 }}>
                              {formatINR(q.sellerQuotedPrice)}/{q.productId?.unit}
                            </div>
                            <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)' }}>
                              Total {formatINR(total)}
                            </div>
                          </td>
                          <td className="mono">{q.estimatedDeliveryDays}d</td>
                          <td>
                            {biz.ratingAvg > 0 ? (
                              <span className="badge badge-gold">
                                <Star size={12} fill="var(--gold-400)" /> {biz.ratingAvg}/5
                              </span>
                            ) : (
                              <span className="badge badge-muted">New</span>
                            )}
                          </td>
                          <td><span className="badge badge-sky">{q.status}</span></td>
                          <td>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {q.status === 'quoted' && (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => {
                                    setNegTarget(q);
                                    setNegOffer(q.buyerExpectedPrice);
                                    setNegMessage(`Proposing ₹${q.buyerExpectedPrice}/${q.productId?.unit} for ${q.requestedQuantity} ${q.productId?.unit}.`);
                                  }}
                                >
                                  <Handshake size={13} /> Negotiate
                                </button>
                              )}
                              {q.status === 'negotiating' && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => navigate('/negotiations')}
                                >
                                  Open Studio
                                </button>
                              )}
                              {['quoted', 'accepted'].includes(q.status) && (
                                <button
                                  type="button"
                                  className="btn btn-emerald btn-sm"
                                  onClick={() => placeDirectOrder(q)}
                                >
                                  <ShoppingBag size={13} /> Order
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : quotations.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 48 }}>
            <h3>No Quotations Found</h3>
            <p style={{ color: 'var(--ink-secondary)', marginTop: 8 }}>
              {isSeller
                ? 'Incoming buyer quotation requests will appear here.'
                : 'Browse the marketplace to send your first Request for Quotation.'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {quotations.map((q) => (
              <div key={q._id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                      <span className="badge badge-muted mono">{q.rfqCode}</span>
                      {q.batchId && <span className="badge badge-sky mono">{q.batchId}</span>}
                      <span
                        className={`badge ${
                          q.status === 'quoted'
                            ? 'badge-emerald'
                            : q.status === 'negotiating'
                              ? 'badge-gold'
                              : q.status === 'rejected'
                                ? 'badge-crimson'
                                : 'badge-amber'
                        }`}
                      >
                        {q.status.toUpperCase()}
                      </span>
                    </div>
                    <h2 style={{ fontSize: '1.5rem' }}>{q.productId?.name}</h2>
                    <div style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)', marginTop: 4 }}>
                      {isSeller
                        ? `Buyer: ${q.buyerId?.businessId?.businessName || q.buyerId?.name} (${q.buyerId?.businessId?.city || 'India'})`
                        : `Supplier: ${q.productId?.businessId?.businessName || q.sellerId?.name}`}
                      {' · '}Required by {formatDate(q.requiredDate)}
                    </div>
                    {q.buyerNotes && (
                      <p style={{ fontSize: '0.85rem', color: 'var(--ink-muted)', marginTop: 8 }}>
                        Buyer Note: “{q.buyerNotes}”
                      </p>
                    )}
                    {q.sellerNotes && (
                      <p style={{ fontSize: '0.85rem', color: 'var(--gold-400)', marginTop: 4 }}>
                        Seller Note: “{q.sellerNotes}”
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10 }}>
                    <div style={{ display: 'flex', gap: 18, textAlign: 'right' }}>
                      <div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>Quantity</div>
                        <div className="mono" style={{ fontWeight: 700 }}>{q.requestedQuantity} {q.productId?.unit}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>Buyer Target</div>
                        <div className="mono" style={{ fontWeight: 700 }}>{formatINR(q.buyerExpectedPrice)}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>Seller Quote</div>
                        <div className="mono" style={{ fontWeight: 700, color: 'var(--gold-400)' }}>
                          {q.sellerQuotedPrice ? `${formatINR(q.sellerQuotedPrice)} (${q.estimatedDeliveryDays}d)` : 'Pending'}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {isSeller && ['requested', 'quoted'].includes(q.status) && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            setRespondTarget(q);
                            setRespondForm({
                              sellerQuotedPrice: q.sellerQuotedPrice || q.productId?.expectedPrice || q.buyerExpectedPrice,
                              sellerMinQty: q.sellerMinQty || q.requestedQuantity,
                              estimatedDeliveryDays: q.estimatedDeliveryDays || q.productId?.deliveryDays || 5,
                              sellerNotes: q.sellerNotes || '',
                            });
                          }}
                        >
                          {q.status === 'requested' ? 'Submit Quotation' : 'Revise Quote'}
                        </button>
                      )}

                      {!isSeller && q.status === 'quoted' && (
                        <>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setNegTarget(q);
                              setNegOffer(q.buyerExpectedPrice);
                              setNegMessage(`Proposing ₹${q.buyerExpectedPrice}/${q.productId?.unit} for ${q.requestedQuantity} ${q.productId?.unit}.`);
                            }}
                          >
                            <Handshake size={14} /> Negotiate Price
                          </button>
                          <button
                            type="button"
                            className="btn btn-emerald btn-sm"
                            onClick={() => placeDirectOrder(q)}
                          >
                            <ShoppingBag size={14} /> Accept & Order
                          </button>
                        </>
                      )}

                      {q.status === 'negotiating' && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => navigate('/negotiations')}
                        >
                          Open Active Negotiation →
                        </button>
                      )}

                      {['requested', 'quoted'].includes(q.status) && (
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => rejectQuote(q._id)}>
                          Decline
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Seller Respond Modal */}
      <ModalDialog
        open={Boolean(respondTarget)}
        onClose={() => setRespondTarget(null)}
        title={`Submit Quotation (${respondTarget?.rfqCode || ''})`}
      >
        <form onSubmit={submitSellerQuote} className="form-grid">
          <div className="field">
            <label htmlFor="sq-price">Quoted Price (₹/{respondTarget?.productId?.unit})</label>
            <input
              id="sq-price"
              type="number"
              min="1"
              className="input"
              value={respondForm.sellerQuotedPrice}
              onChange={(e) => setRespondForm({ ...respondForm, sellerQuotedPrice: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="sq-days">Estimated Delivery (Days)</label>
            <input
              id="sq-days"
              type="number"
              min="1"
              className="input"
              value={respondForm.estimatedDeliveryDays}
              onChange={(e) => setRespondForm({ ...respondForm, estimatedDeliveryDays: e.target.value })}
              required
            />
          </div>
          <div className="field field-full">
            <label htmlFor="sq-notes">Quotation Terms / Dispatch Note</label>
            <textarea
              id="sq-notes"
              className="textarea"
              value={respondForm.sellerNotes}
              onChange={(e) => setRespondForm({ ...respondForm, sellerNotes: e.target.value })}
            />
          </div>
          <div className="field-full modal-foot" style={{ padding: 0, borderTop: 'none' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setRespondTarget(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Send Quotation to Buyer</button>
          </div>
        </form>
      </ModalDialog>

      {/* Buyer Start Negotiation Modal */}
      <ModalDialog
        open={Boolean(negTarget)}
        onClose={() => setNegTarget(null)}
        title={`Start Price Negotiation`}
      >
        <form onSubmit={startNegotiation} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ padding: 12, borderRadius: 10, background: 'rgba(8,11,18,0.8)', border: '1px solid var(--border-subtle)', fontSize: '0.88rem' }}>
            Supplier Quote: <strong className="mono" style={{ color: 'var(--gold-400)' }}>
              {formatINR(negTarget?.sellerQuotedPrice)}/{negTarget?.productId?.unit}
            </strong> for {negTarget?.requestedQuantity} {negTarget?.productId?.unit}
          </div>
          <div className="field">
            <label htmlFor="neg-offer">Your Opening Counteroffer (₹/{negTarget?.productId?.unit})</label>
            <input
              id="neg-offer"
              type="number"
              min="1"
              className="input"
              value={negOffer}
              onChange={(e) => setNegOffer(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="neg-msg">Justification / Volume Note</label>
            <textarea
              id="neg-msg"
              className="textarea"
              value={negMessage}
              onChange={(e) => setNegMessage(e.target.value)}
            />
          </div>
          <div className="modal-foot" style={{ padding: 0, borderTop: 'none' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setNegTarget(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary"><Handshake size={15} /> Launch Negotiation</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
