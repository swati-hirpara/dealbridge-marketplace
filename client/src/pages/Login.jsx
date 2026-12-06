import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, addToast } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const submitLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await login(email, password);
      if (res.user.role === 'admin') navigate('/admin');
      else if (res.user.role === 'seller') navigate('/seller/dashboard');
      else navigate('/buyer/dashboard');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-shell">
      <div className="container auth-wrapper">
        <div className="card auth-card" style={{ maxWidth: 540 }}>
          <span className="badge badge-gold">Secure JWT Access</span>
          <h1 style={{ fontSize: '2.2rem', marginTop: 12, marginBottom: 6 }}>
            Sign In to Your Trade Desk
          </h1>
          <p style={{ color: 'var(--ink-secondary)', marginBottom: 22, fontSize: '0.92rem' }}>
            Access quotations, Smart Negotiation Studio, and GST contracts.
          </p>

          <form onSubmit={submitLogin} autoComplete="off" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="field">
              <label htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                type="email"
                inputMode="email"
                autoComplete="off"
                readOnly
                onFocus={(e) => e.target.removeAttribute('readonly')}
                className="input"
                placeholder="name@business.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                autoComplete="new-password"
                readOnly
                onFocus={(e) => e.target.removeAttribute('readonly')}
                className="input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading} data-cursor="Sign In">
              <KeyRound size={16} />
              {loading ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>

          <p style={{ marginTop: 18, fontSize: '0.88rem', color: 'var(--ink-secondary)', textAlign: 'center' }}>
            New to DealBridge? <Link to="/register" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>Register a Business</Link>
          </p>
        </div>
      </div>
    </div>
  );
}