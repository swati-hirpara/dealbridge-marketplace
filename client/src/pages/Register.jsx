import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Factory, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register, addToast } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    role: 'buyer',
    businessName: '',
    ownerName: '',
    email: '',
    mobile: '',
    address: '',
    city: 'Bhavnagar',
    state: 'Gujarat',
    businessType: 'Manufacturer',
    gstNumber: '',
    description: '',
    password: '',
  });

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await register(form);
      navigate(res.user.role === 'seller' ? '/seller/dashboard' : '/buyer/dashboard');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-shell">
      <div className="container auth-wrapper">
        <div className="card auth-card">
          <span className="badge badge-gold">Module 1 · Business Onboarding</span>
          <h1 style={{ fontSize: '2.2rem', marginTop: 12, marginBottom: 6 }}>
            Register Your Business on DealBridge
          </h1>
          <p style={{ color: 'var(--ink-secondary)', marginBottom: 22, fontSize: '0.92rem' }}>
            Create a verified B2B buyer or supplier desk to send RFQs, list bulk commodities, and negotiate contracts.
          </p>

          <div className="role-selector" role="radiogroup" aria-label="Account role">
            <button
              type="button"
              className={`role-option ${form.role === 'buyer' ? 'selected' : ''}`}
              onClick={() => setForm({ ...form, role: 'buyer', businessType: 'Industrial Buyer' })}
            >
              <ShoppingBag size={20} color="var(--gold-400)" />
              <div style={{ fontWeight: 700, marginTop: 8 }}>Register as Buyer</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                Request quotations, compare suppliers & negotiate bulk prices
              </div>
            </button>
            <button
              type="button"
              className={`role-option ${form.role === 'seller' ? 'selected' : ''}`}
              onClick={() => setForm({ ...form, role: 'seller', businessType: 'Manufacturer' })}
            >
              <Factory size={20} color="var(--gold-400)" />
              <div style={{ fontWeight: 700, marginTop: 8 }}>Register as Seller</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                List wholesale products, respond to RFQs & fulfill bulk orders
              </div>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="form-grid">
            <div className="field">
              <label htmlFor="businessName">Business Name *</label>
              <input
                id="businessName"
                name="businessName"
                className="input"
                placeholder="e.g. Patel Steel Industries"
                value={form.businessName}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="ownerName">Owner / Authorized Name *</label>
              <input
                id="ownerName"
                name="ownerName"
                className="input"
                autoComplete="name"
                placeholder="e.g. Rajeshbhai Patel"
                value={form.ownerName}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="email">Business Email *</label>
              <input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                className="input"
                placeholder="contact@company.in"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="mobile">Mobile Number *</label>
              <input
                id="mobile"
                name="mobile"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                className="input"
                placeholder="+91 98250 00000"
                value={form.mobile}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="businessType">Business Type *</label>
              <select
                id="businessType"
                name="businessType"
                className="select"
                value={form.businessType}
                onChange={handleChange}
              >
                <option value="Manufacturer">Manufacturer</option>
                <option value="Wholesaler">Wholesaler</option>
                <option value="Distributor">Distributor</option>
                <option value="Industrial Buyer">Industrial Buyer</option>
                <option value="Retailer">Retailer</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="gstNumber">GST Number (Optional)</label>
              <input
                id="gstNumber"
                name="gstNumber"
                className="input mono"
                placeholder="24AAACP7712M1Z8"
                value={form.gstNumber}
                onChange={handleChange}
              />
            </div>

            <div className="field">
              <label htmlFor="city">City *</label>
              <input
                id="city"
                name="city"
                className="input"
                value={form.city}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="state">State *</label>
              <input
                id="state"
                name="state"
                className="input"
                value={form.state}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field field-full">
              <label htmlFor="address">Business Address *</label>
              <input
                id="address"
                name="address"
                autoComplete="street-address"
                className="input"
                placeholder="Plot / GIDC / Industrial Estate Address"
                value={form.address}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field field-full">
              <label htmlFor="description">Business Overview</label>
              <textarea
                id="description"
                name="description"
                className="textarea"
                placeholder="Describe your manufacturing capacity or procurement requirements..."
                value={form.description}
                onChange={handleChange}
              />
            </div>

            <div className="field field-full">
              <label htmlFor="password">Password (min 6 characters) *</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                className="input"
                minLength={6}
                value={form.password}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field-full" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginTop: 6 }}>
              <span style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                Already registered? <Link to="/login" style={{ color: 'var(--gold-400)', fontWeight: 600 }}>Sign in here</Link>
              </span>
              <button type="submit" className="btn btn-primary" disabled={submitting} data-cursor="Register">
                <Building2 size={16} />
                {submitting ? 'Creating Account...' : 'Create Business Account'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
