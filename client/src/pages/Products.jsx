import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, GitCompareArrows, Search, Send } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import ModalDialog from '../components/ModalDialog';

export default function Products() {
  const { user, addToast } = useAuth();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [category, setCategory] = useState('All');
  const [location, setLocation] = useState('');
  const [sort, setSort] = useState('newest');
  const [onlySaved, setOnlySaved] = useState(false);

  const [savedIds, setSavedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('dealbridge_saved') || '[]');
    } catch {
      return [];
    }
  });

  const [selectedIds, setSelectedIds] = useState([]);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [rfqForm, setRfqForm] = useState({
    requestedQuantity: 500,
    buyerExpectedPrice: 70,
    requiredDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
    deliveryLocation: '',
    buyerNotes: '',
  });
  const [sendingBatch, setSendingBatch] = useState(false);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (category !== 'All') params.set('category', category);
      if (location) params.set('location', location);
      if (sort) params.set('sort', sort);
      const data = await apiRequest(`/products?${params.toString()}`);
      setProducts(data);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    apiRequest('/categories').then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(fetchProducts, 200);
    return () => clearTimeout(t);
  }, [q, category, location, sort]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSave = (id) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem('dealbridge_saved', JSON.stringify(next));
      return next;
    });
  };

  const handleBatchSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      addToast('Please sign in as a buyer to send quotation requests.', 'error');
      navigate('/login');
      return;
    }
    setSendingBatch(true);
    try {
      const res = await apiRequest('/quotations', {
        method: 'POST',
        body: JSON.stringify({
          productIds: selectedIds,
          ...rfqForm,
        }),
      });
      addToast(res.message);
      setBatchModalOpen(false);
      setSelectedIds([]);
      navigate('/quotations');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSendingBatch(false);
    }
  };

  const displayedProducts = onlySaved
    ? products.filter((p) => savedIds.includes(p._id))
    : products;

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="badge badge-gold">Module 3 & 4 · Wholesale Catalog ({products.length} Items)</span>
            <h1 style={{ fontSize: '2.5rem', marginTop: 10 }}>Bulk Marketplace</h1>
            <p className="section-sub">
              Explore 50+ industrial commodities with real photography. Bookmark items to your shortlist or select multiple suppliers to send a batch RFQ.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${onlySaved ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setOnlySaved((s) => !s)}
            >
              <Bookmark size={14} /> Shortlist ({savedIds.length})
            </button>
            {selectedIds.length > 0 && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setBatchModalOpen(true)}
                data-cursor="Send RFQ"
              >
                <GitCompareArrows size={16} />
                Send Batch RFQ ({selectedIds.length} Selected)
              </button>
            )}
          </div>
        </div>

        <search>
          <div className="filter-bar">
            <div className="field">
              <label htmlFor="prod-search">Search Commodity or Material</label>
              <input
                id="prod-search"
                type="search"
                className="input"
                placeholder="Steel rod, transformer, HDPE, bearings..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="prod-cat">Category</label>
              <select
                id="prod-cat"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="All">All Categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="prod-loc">City / Hub</label>
              <input
                id="prod-loc"
                className="input"
                placeholder="e.g. Bhavnagar"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="prod-sort">Sort By</label>
              <select
                id="prod-sort"
                className="select"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="newest">Newest Listed</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="popular">Most Inspected</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setQ('');
                  setCategory('All');
                  setLocation('');
                  setSort('newest');
                  setOnlySaved(false);
                }}
              >
                <Search size={15} /> Reset
              </button>
            </div>
          </div>
        </search>

        {loading ? (
          <div className="card" style={{ textAlign: 'center', padding: 48 }}>
            Loading bulk commodities...
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 48 }}>
            <h3>No Matching Commodities Found</h3>
            <p style={{ color: 'var(--ink-secondary)', marginTop: 8 }}>
              Try clearing your filters or switching off the shortlist view.
            </p>
          </div>
        ) : (
          <div className="product-grid">
            {displayedProducts.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                selectable={!user || user.role === 'buyer'}
                selected={selectedIds.includes(product._id)}
                onToggleSelect={toggleSelect}
                saved={savedIds.includes(product._id)}
                onToggleSave={toggleSave}
              />
            ))}
          </div>
        )}
      </div>

      <ModalDialog
        open={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
        title={`Send Batch RFQ (${selectedIds.length} Suppliers)`}
      >
        <form onSubmit={handleBatchSubmit} className="form-grid">
          <div className="field">
            <label htmlFor="batch-qty">Required Quantity</label>
            <input
              id="batch-qty"
              type="number"
              min="1"
              className="input"
              value={rfqForm.requestedQuantity}
              onChange={(e) => setRfqForm({ ...rfqForm, requestedQuantity: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="batch-price">Target Expected Price (₹/unit)</label>
            <input
              id="batch-price"
              type="number"
              min="1"
              className="input"
              value={rfqForm.buyerExpectedPrice}
              onChange={(e) => setRfqForm({ ...rfqForm, buyerExpectedPrice: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="batch-date">Required Delivery Date</label>
            <input
              id="batch-date"
              type="date"
              className="input"
              value={rfqForm.requiredDate}
              onChange={(e) => setRfqForm({ ...rfqForm, requiredDate: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="batch-loc">Delivery City / GIDC</label>
            <input
              id="batch-loc"
              className="input"
              placeholder="e.g. Naroda GIDC, Ahmedabad"
              value={rfqForm.deliveryLocation}
              onChange={(e) => setRfqForm({ ...rfqForm, deliveryLocation: e.target.value })}
            />
          </div>
          <div className="field field-full">
            <label htmlFor="batch-notes">Specification / Packing Notes</label>
            <textarea
              id="batch-notes"
              className="textarea"
              placeholder="Any tolerance, certification, or freight terms..."
              value={rfqForm.buyerNotes}
              onChange={(e) => setRfqForm({ ...rfqForm, buyerNotes: e.target.value })}
            />
          </div>
          <div className="field-full modal-foot" style={{ padding: 0, borderTop: 'none' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setBatchModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={sendingBatch}>
              <Send size={15} />
              {sendingBatch ? 'Sending RFQs...' : 'Dispatch RFQ to Selected Suppliers'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
