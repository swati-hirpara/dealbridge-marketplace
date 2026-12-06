import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Handshake, Send, ShoppingBag, Sparkles, XCircle } from 'lucide-react';
import { apiRequest, formatDate, formatINR } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Negotiation() {
  const { user, addToast } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [negotiations, setNegotiations] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get('id') || '');
  const [loading, setLoading] = useState(true);
  const [advisor, setAdvisor] = useState(null);

  const [offerPrice, setOfferPrice] = useState('');
  const [offerQty, setOfferQty] = useState('');
  const [offerMsg, setOfferMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadNegotiations = async (keepSelection = true) => {
    try {
      const data = await apiRequest('/negotiations');
      setNegotiations(data);
      const paramId = searchParams.get('id');
      if (paramId && data.some((n) => n._id === paramId)) {
        setSelectedId(paramId);
      } else if (!keepSelection || !selectedId || !data.some((n) => n._id === selectedId)) {
        if (data.length > 0) setSelectedId(data[0]._id);
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNegotiations(false);
  }, []);

  const activeNeg = negotiations.find((n) => n._id === selectedId) || negotiations[0] || null;

  useEffect(() => {
    if (activeNeg) {
      const suggested =
        user?.role === 'buyer'
          ? Math.max(1, Math.round(activeNeg.currentOfferPrice * 0.96))
          : Math.max(1, Math.round(activeNeg.currentOfferPrice * 1.03));
      setOfferPrice(suggested);
      setOfferQty(activeNeg.quantity);
      setOfferMsg('');
      apiRequest(`/negotiations/${activeNeg._id}/advisor`)
        .then(setAdvisor)
        .catch(() => setAdvisor(null));
    }
  }, [activeNeg?._id, activeNeg?.currentOfferPrice, user?.role]);

  const sendCounterOffer = async (e) => {
    e.preventDefault();
    if (!activeNeg) return;
    setSubmitting(true);
    try {
      const updated = await apiRequest(`/negotiations/${activeNeg._id}/offer`, {
        method: 'POST',
        body: JSON.stringify({
          proposedPrice: Number(offerPrice),
          quantity: Number(offerQty),
          message: offerMsg,
        }),
      });
      setNegotiations((prev) => prev.map((n) => (n._id === updated._id ? updated : n)));
      setOfferMsg('');
      addToast('Counteroffer dispatched!');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const acceptOffer = async () => {
    if (!activeNeg) return;
    setSubmitting(true);
    try {
      const updated = await apiRequest(`/negotiations/${activeNeg._id}/accept`, {
        method: 'POST',
        body: JSON.stringify({ message: `Deal accepted at ₹${activeNeg.currentOfferPrice}/${activeNeg.productId?.unit}.` }),
      });
      setNegotiations((prev) => prev.map((n) => (n._id === updated._id ? updated : n)));
      addToast(`Agreement locked at ${formatINR(updated.finalPrice)}/${updated.productId?.unit}!`);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const rejectNegotiation = async () => {
    if (!activeNeg) return;
    setSubmitting(true);
    try {
      const updated = await apiRequest(`/negotiations/${activeNeg._id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ message: 'Negotiation closed without agreement.' }),
      });
      setNegotiations((prev) => prev.map((n) => (n._id === updated._id ? updated : n)));
      addToast('Negotiation closed.');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const placeOrderFromDeal = async () => {
    if (!activeNeg) return;
    setSubmitting(true);
    try {
      const order = await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({ negotiationId: activeNeg._id }),
      });
      addToast(`Bulk Order ${order.orderNumber} confirmed!`);
      navigate('/orders');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const isTurnToRespond =
    activeNeg &&
    activeNeg.status === 'active' &&
    user?.role !== 'admin' &&
    activeNeg.currentProposer !== user?.role;

  const savingsPct =
    activeNeg && activeNeg.initialPrice > 0
      ? (((activeNeg.initialPrice - (activeNeg.finalPrice || activeNeg.currentOfferPrice)) / activeNeg.initialPrice) * 100).toFixed(1)
      : '0.0';

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="badge badge-gold">Module 5 · Smart Negotiation Engine</span>
            <h1 style={{ fontSize: '2.4rem', marginTop: 10 }}>Price Negotiation Studio</h1>
            <p className="section-sub">
              Transparent multi-round counteroffers with real-time Smart Deal Advisor market benchmarks.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="card">Loading negotiation ledger...</div>
        ) : negotiations.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 48 }}>
            <Handshake size={32} color="var(--accent-primary)" style={{ margin: '0 auto 12px' }} />
            <h2>No Active Negotiations</h2>
            <p style={{ color: 'var(--ink-secondary)', marginTop: 8 }}>
              Request a quotation from a supplier first, then start a negotiation from My Quotations.
            </p>
          </div>
        ) : (
          <div className="neg-studio-grid">
            <div className="neg-list">
              {negotiations.map((n) => (
                <button
                  key={n._id}
                  type="button"
                  className={`neg-list-item ${activeNeg?._id === n._id ? 'active' : ''}`}
                  onClick={() => setSelectedId(n._id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 700 }}>
                      {n.negotiationCode}
                    </span>
                    <span
                      className={`badge ${
                        n.status === 'active'
                          ? 'badge-gold'
                          : n.status === 'accepted' || n.status === 'converted'
                            ? 'badge-emerald'
                            : 'badge-crimson'
                      }`}
                    >
                      {n.status}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{n.productId?.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', marginTop: 4 }}>
                    {user?.role === 'seller'
                      ? n.buyerId?.businessId?.businessName || n.buyerId?.name
                      : n.sellerId?.businessId?.businessName || n.sellerId?.name}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: '0.8rem' }}>
                    <span>{n.quantity} {n.productId?.unit}</span>
                    <span className="mono" style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>
                      {formatINR(n.finalPrice || n.currentOfferPrice)}/{n.productId?.unit}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {activeNeg && (
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 16 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span className="badge badge-gold mono">{activeNeg.negotiationCode}</span>
                      <span className="badge badge-muted">{activeNeg.history.length} Rounds</span>
                    </div>
                    <h2 style={{ fontSize: '1.85rem' }}>{activeNeg.productId?.name}</h2>
                    <div style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', marginTop: 4 }}>
                      Buyer: <strong>{activeNeg.buyerId?.businessId?.businessName}</strong> ↔ Seller:{' '}
                      <strong>{activeNeg.sellerId?.businessId?.businessName}</strong>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>Initial Price</div>
                      <div className="mono" style={{ textDecoration: 'line-through', color: 'var(--ink-muted)' }}>
                        {formatINR(activeNeg.initialPrice)}/{activeNeg.productId?.unit}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                        {activeNeg.finalPrice ? 'Final Agreed' : 'Current Offer'}
                      </div>
                      <div className="mono" style={{ fontSize: '1.45rem', fontWeight: 700, color: 'var(--emerald-400)' }}>
                        {formatINR(activeNeg.finalPrice || activeNeg.currentOfferPrice)}/{activeNeg.productId?.unit}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>Delta</div>
                      <div className="mono badge badge-emerald">{savingsPct}% saved</div>
                    </div>
                  </div>
                </div>

                {/* Smart Deal Advisor Box */}
                {advisor && activeNeg.status === 'active' && (
                  <div className="advisor-box">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: 'var(--accent-primary)', fontSize: '0.9rem' }}>
                        <Sparkles size={16} color="var(--accent-warm)" />
                        Smart Negotiation Advisor · {advisor.volumeTierLabel}
                      </div>
                      <div className="mono" style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                        Fair Deal Zone: {formatINR(advisor.fairMin)} – {formatINR(advisor.fairMax)}/{activeNeg.productId?.unit}
                      </div>
                    </div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--ink-secondary)', marginBottom: isTurnToRespond ? 10 : 0 }}>
                      {advisor.strategyTip}
                    </p>
                    {isTurnToRespond && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setOfferPrice(advisor.recommendedOffer);
                          setOfferMsg(`Proposing benchmark-aligned rate of ₹${advisor.recommendedOffer}/${activeNeg.productId?.unit} for ${advisor.volumeTierLabel}.`);
                        }}
                      >
                        Apply Recommended {formatINR(advisor.recommendedOffer)}/{activeNeg.productId?.unit}
                      </button>
                    )}
                  </div>
                )}

                <div className="timeline-feed">
                  {activeNeg.history.map((item) => (
                    <div
                      key={item._id || item.round}
                      className={`round-bubble ${
                        item.action === 'accept'
                          ? 'accept'
                          : item.action === 'reject'
                            ? 'reject'
                            : item.senderRole
                      }`}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="badge badge-muted mono">Round {item.round}</span>
                          <strong style={{ fontSize: '0.88rem', textTransform: 'capitalize' }}>
                            {item.senderRole} ({item.action})
                          </strong>
                        </div>
                        <span className="mono" style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
                          {formatINR(item.proposedPrice)}/{activeNeg.productId?.unit} · {item.quantity} {activeNeg.productId?.unit}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>{item.message}</p>
                      <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: 6 }}>
                        {formatDate(item.createdAt)}
                      </div>
                    </div>
                  ))}
                </div>

                {activeNeg.status === 'active' && user?.role !== 'admin' && (
                  <div
                    style={{
                      padding: 18,
                      borderRadius: 14,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--accent-primary-border)',
                    }}
                  >
                    {isTurnToRespond ? (
                      <form onSubmit={sendCounterOffer} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                          <strong>Your Turn to Respond</strong>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button
                              type="button"
                              className="btn btn-emerald btn-sm"
                              onClick={acceptOffer}
                              disabled={submitting}
                              data-cursor="Accept"
                            >
                              <CheckCircle2 size={15} /> Accept {formatINR(activeNeg.currentOfferPrice)}/{activeNeg.productId?.unit}
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={rejectNegotiation}
                              disabled={submitting}
                            >
                              <XCircle size={15} /> Reject
                            </button>
                          </div>
                        </div>

                        <div className="form-grid">
                          <div className="field">
                            <label htmlFor="counter-price">Counteroffer Price (₹/{activeNeg.productId?.unit})</label>
                            <input
                              id="counter-price"
                              type="number"
                              min="1"
                              className="input mono"
                              value={offerPrice}
                              onChange={(e) => setOfferPrice(e.target.value)}
                              required
                            />
                            <input
                              type="range"
                              aria-label="Adjust counteroffer price slider"
                              min={Math.max(1, Math.round(activeNeg.initialPrice * 0.65))}
                              max={Math.round(activeNeg.initialPrice * 1.15)}
                              value={Number(offerPrice) || activeNeg.currentOfferPrice}
                              onChange={(e) => setOfferPrice(e.target.value)}
                              style={{ accentColor: 'var(--accent-primary)', marginTop: 4 }}
                            />
                          </div>
                          <div className="field">
                            <label htmlFor="counter-qty">Quantity ({activeNeg.productId?.unit})</label>
                            <input
                              id="counter-qty"
                              type="number"
                              min="1"
                              className="input mono"
                              value={offerQty}
                              onChange={(e) => setOfferQty(e.target.value)}
                              required
                            />
                            <div style={{ fontSize: '0.78rem', color: 'var(--accent-primary)', marginTop: 4, fontWeight: 600 }}>
                              Est. Contract Total: <span className="mono">{formatINR(Number(offerPrice || 0) * Number(offerQty || 0))}</span>
                            </div>
                          </div>
                          <div className="field field-full">
                            <label htmlFor="counter-msg">Negotiation Message</label>
                            <input
                              id="counter-msg"
                              className="input"
                              placeholder="Explain freight, payment, or volume commitment..."
                              value={offerMsg}
                              onChange={(e) => setOfferMsg(e.target.value)}
                            />
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                          <button type="submit" className="btn btn-primary" disabled={submitting} data-cursor="Counter">
                            <Send size={15} /> Submit Counteroffer
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                        <div>
                          <strong style={{ color: 'var(--accent-primary)' }}>Proposal Sent — Awaiting Counterparty Response</strong>
                          <p style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: 4 }}>
                            Your latest offer of {formatINR(activeNeg.currentOfferPrice)}/{activeNeg.productId?.unit} is pending review by the {activeNeg.currentProposer === 'buyer' ? 'seller' : 'buyer'}.
                          </p>
                        </div>
                        <button type="button" className="btn btn-danger btn-sm" onClick={rejectNegotiation} disabled={submitting}>
                          Withdraw / Close
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {activeNeg.status === 'accepted' && (
                  <div
                    style={{
                      padding: 18,
                      borderRadius: 14,
                      background: 'var(--emerald-bg)',
                      border: '1px solid rgba(16, 185, 129, 0.35)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 14,
                    }}
                  >
                    <div>
                      <strong style={{ color: 'var(--emerald-400)', fontSize: '1.05rem' }}>
                        Deal Finalised at {formatINR(activeNeg.finalPrice)}/{activeNeg.productId?.unit}!
                      </strong>
                      <div style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)', marginTop: 4 }}>
                        Total Bulk Order Value: <span className="mono">{formatINR(activeNeg.finalPrice * activeNeg.quantity)}</span> for {activeNeg.quantity} {activeNeg.productId?.unit}
                      </div>
                    </div>
                    {user?.role === 'buyer' && (
                      <button
                        type="button"
                        className="btn btn-emerald"
                        onClick={placeOrderFromDeal}
                        disabled={submitting}
                        data-cursor="Confirm Order"
                      >
                        <ShoppingBag size={16} /> Finalise & Place Bulk Order
                      </button>
                    )}
                  </div>
                )}

                {activeNeg.status === 'converted' && (
                  <div className="badge badge-emerald" style={{ padding: '12px 16px', width: 'fit-content' }}>
                    <CheckCircle2 size={16} /> Converted into Confirmed Bulk Order
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
