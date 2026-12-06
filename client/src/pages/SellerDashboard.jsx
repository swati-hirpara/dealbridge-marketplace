import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, FileText, Handshake, Plus, Trash2 } from 'lucide-react';
import { apiRequest, formatINR } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ModalDialog from '../components/ModalDialog';

export default function SellerDashboard() {
  const { user, business, setBusiness, addToast } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [negotiations, setNegotiations] = useState([]);
  const [orders, setOrders] = useState([]);

  const [productModal, setProductModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({});
  const [saving, setSaving] = useState(false);

  const [pForm, setPForm] = useState({
    name: '',
    category: 'Industrial Metals',
    description: '',
    availableQuantity: 1000,
    minOrderQuantity: 100,
    expectedPrice: 80,
    unit: 'kg',
    deliveryDays: 4,
    location: '',
  });
  const [imageFiles, setImageFiles] = useState([]);

  const loadData = async () => {
    try {
      const [p, c, q, n, o] = await Promise.all([
        apiRequest('/products/mine'),
        apiRequest('/categories'),
        apiRequest('/quotations/seller'),
        apiRequest('/negotiations'),
        apiRequest('/orders/seller'),
      ]);
      setProducts(p);
      setCategories(c);
      setQuotations(q);
      setNegotiations(n);
      setOrders(o);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (business) {
      setProfileForm({
        businessName: business.businessName || '',
        ownerName: business.ownerName || '',
        address: business.address || '',
        city: business.city || '',
        state: business.state || '',
        gstNumber: business.gstNumber || '',
        description: business.description || '',
        productFocus: (business.productFocus || []).join(', '),
      });
      setPForm((prev) => ({
        ...prev,
        location: prev.location || `${business.city}, ${business.state}`,
      }));
    }
  }, [business]);

  const openNewProduct = () => {
    setEditingId(null);
    setPForm({
      name: '',
      category: categories[0]?.name || 'Industrial Metals',
      description: '',
      availableQuantity: 1000,
      minOrderQuantity: 100,
      expectedPrice: 80,
      unit: 'kg',
      deliveryDays: 4,
      location: business ? `${business.city}, ${business.state}` : 'Bhavnagar, Gujarat',
    });
    setImageFiles([]);
    setProductModal(true);
  };

  const openEditProduct = (prod) => {
    setEditingId(prod._id);
    setPForm({
      name: prod.name,
      category: prod.category,
      description: prod.description,
      availableQuantity: prod.availableQuantity,
      minOrderQuantity: prod.minOrderQuantity,
      expectedPrice: prod.expectedPrice,
      unit: prod.unit,
      deliveryDays: prod.deliveryDays,
      location: prod.location,
    });
    setImageFiles([]);
    setProductModal(true);
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(pForm).forEach(([k, v]) => fd.append(k, v));
      for (const file of imageFiles) {
        fd.append('images', file);
      }

      if (editingId) {
        await apiRequest(`/products/${editingId}`, { method: 'PUT', body: fd });
        addToast('Product updated successfully.');
      } else {
        await apiRequest('/products', { method: 'POST', body: fd });
        addToast('Product published to catalog.');
      }
      setProductModal(false);
      await loadData();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (id) => {
    try {
      await apiRequest(`/products/${id}`, { method: 'DELETE' });
      addToast('Product removed.');
      setProducts((prev) => prev.filter((p) => p._id !== id));
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const updated = await apiRequest('/businesses/profile', {
        method: 'PUT',
        body: JSON.stringify(profileForm),
      });
      setBusiness(updated);
      setProfileOpen(false);
      addToast('Supplier profile updated.');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const revenue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="badge badge-gold">Seller Trade & Fulfillment Desk</span>
            <h1 style={{ fontSize: '2.4rem', marginTop: 10 }}>
              {business?.businessName || user?.name}
            </h1>
            <p className="section-sub">
              {business?.businessType} · {business?.city}, {business?.state} · Manage inventory, quotation bids, counteroffers, and dispatch orders.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setProfileOpen(true)}>
              <Edit3 size={14} /> Edit Business Profile
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={openNewProduct} data-cursor="Add Product">
              <Plus size={15} /> Add Bulk Product
            </button>
          </div>
        </div>

        <div className="kpi-grid">
          <div className="kpi-card">
            <span className="kpi-label">Listed Products</span>
            <div className="kpi-value">{products.length}</div>
            <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Wholesale SKUs</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Pending RFQs</span>
            <div className="kpi-value">{quotations.filter((q) => q.status === 'requested').length}</div>
            <Link to="/quotations" style={{ fontSize: '0.8rem', color: 'var(--gold-400)' }}>Respond to buyers →</Link>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Live Negotiations</span>
            <div className="kpi-value">{negotiations.filter((n) => n.status === 'active').length}</div>
            <Link to="/negotiations" style={{ fontSize: '0.8rem', color: 'var(--gold-400)' }}>Open negotiation studio →</Link>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Order Revenue</span>
            <div className="kpi-value mono" style={{ fontSize: '1.65rem', color: 'var(--emerald-400)' }}>
              {formatINR(revenue)}
            </div>
            <Link to="/orders" style={{ fontSize: '0.8rem', color: 'var(--gold-400)' }}>Manage shipments →</Link>
          </div>
        </div>

        {/* Product Inventory Table */}
        <div className="card" style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: '1.5rem' }}>My Bulk Product Catalog</h2>
            <button type="button" className="btn btn-outline btn-sm" onClick={openNewProduct}>
              <Plus size={14} /> New Listing
            </button>
          </div>

          {products.length === 0 ? (
            <p style={{ color: 'var(--ink-secondary)' }}>No products added yet. Click "Add Bulk Product" to publish your first listing.</p>
          ) : (
            <div className="table-wrap">
              <table className="db-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Expected Price</th>
                    <th>Available / MOQ</th>
                    <th>Approval</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <img
                            src={p.images?.[0] || '/products/p01.jpg'}
                            alt={p.name}
                            style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover' }}
                          />
                          <div>
                            <strong>{p.name}</strong>
                            <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{p.location}</div>
                          </div>
                        </div>
                      </td>
                      <td>{p.category}</td>
                      <td className="mono">{formatINR(p.expectedPrice)}/{p.unit}</td>
                      <td className="mono">{p.availableQuantity} / {p.minOrderQuantity} {p.unit}</td>
                      <td>
                        <span className={`badge ${p.approvalStatus === 'approved' ? 'badge-emerald' : p.approvalStatus === 'pending' ? 'badge-amber' : 'badge-crimson'}`}>
                          {p.approvalStatus}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEditProduct(p)}>
                            <Edit3 size={13} /> Edit
                          </button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteProduct(p._id)}>
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="compare-split">
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ fontSize: '1.4rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileText size={18} color="var(--gold-400)" /> Incoming RFQs
              </h2>
              <Link to="/quotations" className="btn btn-ghost btn-sm">Respond</Link>
            </div>
            {quotations.slice(0, 4).map((q) => (
              <div key={q._id} className="neg-list-item" style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{q.productId?.name}</strong>
                  <span className="badge badge-gold">{q.status}</span>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginTop: 4 }}>
                  {q.buyerId?.businessId?.businessName || q.buyerId?.name} · {q.requestedQuantity} {q.productId?.unit} · Target {formatINR(q.buyerExpectedPrice)}
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ fontSize: '1.4rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Handshake size={18} color="var(--gold-400)" /> Active Counteroffers
              </h2>
              <Link to="/negotiations" className="btn btn-ghost btn-sm">Negotiate</Link>
            </div>
            {negotiations.slice(0, 4).map((n) => (
              <Link key={n._id} to={`/negotiations?id=${n._id}`} className="neg-list-item" style={{ display: 'block', marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{n.productId?.name}</strong>
                  <span className="badge badge-gold">{n.status}</span>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginTop: 4 }}>
                  {n.buyerId?.businessId?.businessName} · Offer {formatINR(n.currentOfferPrice)}/{n.productId?.unit}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Add/Edit Product Modal */}
      <ModalDialog
        open={productModal}
        onClose={() => setProductModal(false)}
        title={editingId ? 'Update Bulk Product' : 'Add New Wholesale Product'}
      >
        <form onSubmit={saveProduct} className="form-grid">
          <div className="field field-full">
            <label htmlFor="p-name">Product Name *</label>
            <input id="p-name" className="input" value={pForm.name} onChange={(e) => setPForm({ ...pForm, name: e.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="p-cat">Category *</label>
            <select id="p-cat" className="select" value={pForm.category} onChange={(e) => setPForm({ ...pForm, category: e.target.value })}>
              {categories.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="p-unit">Unit *</label>
            <select id="p-unit" className="select" value={pForm.unit} onChange={(e) => setPForm({ ...pForm, unit: e.target.value })}>
              <option value="kg">kg</option>
              <option value="ton">ton</option>
              <option value="piece">piece</option>
              <option value="meter">meter</option>
              <option value="litre">litre</option>
              <option value="box">box</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="p-price">Expected Price (₹/unit) *</label>
            <input id="p-price" type="number" min="1" className="input" value={pForm.expectedPrice} onChange={(e) => setPForm({ ...pForm, expectedPrice: e.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="p-qty">Available Quantity *</label>
            <input id="p-qty" type="number" min="1" className="input" value={pForm.availableQuantity} onChange={(e) => setPForm({ ...pForm, availableQuantity: e.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="p-moq">Minimum Order Quantity *</label>
            <input id="p-moq" type="number" min="1" className="input" value={pForm.minOrderQuantity} onChange={(e) => setPForm({ ...pForm, minOrderQuantity: e.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="p-days">Estimated Dispatch (Days)</label>
            <input id="p-days" type="number" min="1" className="input" value={pForm.deliveryDays} onChange={(e) => setPForm({ ...pForm, deliveryDays: e.target.value })} required />
          </div>
          <div className="field field-full">
            <label htmlFor="p-loc">Warehouse / Plant Location *</label>
            <input id="p-loc" className="input" value={pForm.location} onChange={(e) => setPForm({ ...pForm, location: e.target.value })} required />
          </div>
          <div className="field field-full">
            <label htmlFor="p-img">Upload Product Images (PNG/JPG)</label>
            <input
              id="p-img"
              type="file"
              accept="image/*"
              multiple
              className="input"
              onChange={(e) => setImageFiles(Array.from(e.target.files || []))}
            />
          </div>
          <div className="field field-full">
            <label htmlFor="p-desc">Description & Grade Details *</label>
            <textarea id="p-desc" className="textarea" value={pForm.description} onChange={(e) => setPForm({ ...pForm, description: e.target.value })} required />
          </div>
          <div className="field-full modal-foot" style={{ padding: 0, borderTop: 'none' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setProductModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Product'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Edit Profile Modal */}
      <ModalDialog open={profileOpen} onClose={() => setProfileOpen(false)} title="Edit Supplier Profile">
        <form onSubmit={saveProfile} className="form-grid">
          <div className="field">
            <label htmlFor="sp-name">Business Name</label>
            <input id="sp-name" className="input" value={profileForm.businessName || ''} onChange={(e) => setProfileForm({ ...profileForm, businessName: e.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="sp-owner">Owner Name</label>
            <input id="sp-owner" className="input" value={profileForm.ownerName || ''} onChange={(e) => setProfileForm({ ...profileForm, ownerName: e.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="sp-city">City</label>
            <input id="sp-city" className="input" value={profileForm.city || ''} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="sp-gst">GST Number</label>
            <input id="sp-gst" className="input mono" value={profileForm.gstNumber || ''} onChange={(e) => setProfileForm({ ...profileForm, gstNumber: e.target.value })} />
          </div>
          <div className="field field-full">
            <label htmlFor="sp-focus">Core Products (comma separated)</label>
            <input id="sp-focus" className="input" value={profileForm.productFocus || ''} onChange={(e) => setProfileForm({ ...profileForm, productFocus: e.target.value })} />
          </div>
          <div className="field field-full">
            <label htmlFor="sp-desc">Description</label>
            <textarea id="sp-desc" className="textarea" value={profileForm.description || ''} onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })} />
          </div>
          <div className="field-full modal-foot" style={{ padding: 0, borderTop: 'none' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setProfileOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Profile</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
