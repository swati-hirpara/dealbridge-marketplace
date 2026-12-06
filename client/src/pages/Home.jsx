import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  GitCompareArrows,
  Handshake,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { apiRequest, formatINR } from '../services/api';
import { RevealBlock, TiltCard3D, TradeStage3D } from '../components/Motion3D';
import ProductCard from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [tickerPaused, setTickerPaused] = useState(false);
  const [announcements, setAnnouncements] = useState([]);
  const [bannerContent, setBannerContent] = useState(null);
  const [aboutContent, setAboutContent] = useState(null);
  const [settings, setSettings] = useState({});

  useEffect(() => {
    let active = true;
    const loadHomeData = async (attempt = 0) => {
      try {
        const [prods, biz, content, platformSettings] = await Promise.all([
          apiRequest('/products'),
          apiRequest('/businesses?verified=true'),
          apiRequest('/site/content'),
          apiRequest('/site/settings'),
        ]);
        if (!active) return;
        setProducts(prods.slice(0, 6));
        setBusinesses(biz.slice(0, 4));
        setAnnouncements(content.filter((item) => item.type === 'announcement' && item.active));
        setBannerContent(content.find((item) => item.type === 'banner' && item.active) || null);
        setAboutContent(content.find((item) => item.type === 'about' && item.active) || null);
        setSettings(platformSettings);
      } catch {
        if (active && attempt < 5) {
          setTimeout(() => loadHomeData(attempt + 1), 2500);
        }
      }
    };
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const tickerItems =
    products.length > 0
      ? products.map((p) => `${p.name} · ${formatINR(p.expectedPrice)}/${p.unit} · ${p.location}`)
      : [
          'Fe-550D Steel Rods · ₹75/kg · Bhavnagar',
          '6061-T6 Aluminium Sheet · ₹210/kg · Bhavnagar',
          'ETP Copper Wire · ₹850/kg · Bhavnagar',
        ];

  return (
    <div className="page-shell" style={{ paddingTop: 'var(--nav-height)' }}>
      {announcements.length > 0 && (
        <section className="container" aria-label="Platform announcements" style={{ marginBottom: 16 }}>
          {announcements.map((item) => (
            <div key={item._id} className="card" style={{ marginBottom: 8, padding: '12px 16px', borderColor: 'var(--accent-warm-border)' }}>
              <strong>{item.title || 'Platform announcement'}</strong>
              {item.content && <span style={{ marginLeft: 8, color: 'var(--ink-secondary)' }}>{item.content}</span>}
            </div>
          ))}
        </section>
      )}
      {/* Live Commodity Ticker with WCAG Pause */}
      <div className="ticker-bar" aria-label="Live B2B market reference rates">
        <div className="container" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setTickerPaused((p) => !p)}
            style={{ padding: '4px 10px', flexShrink: 0 }}
            aria-label={tickerPaused ? 'Resume market ticker' : 'Pause market ticker'}
          >
            {tickerPaused ? <Play size={13} /> : <Pause size={13} />}
            <span>{tickerPaused ? 'Play' : 'Pause'}</span>
          </button>
          <div style={{ overflow: 'hidden', flex: 1 }}>
            <div className={`ticker-track ${tickerPaused ? 'paused' : ''}`}>
              {[...tickerItems, ...tickerItems].map((item, idx) => (
                <span key={idx} className="mono" style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                  ◆ {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <div className="eyebrow">
              <Sparkles size={14} />
              <span>50+ Wholesale Commodities · Real-Time Negotiation</span>
            </div>
            <h1 className="hero-title">
              {bannerContent?.title || <>Where Bulk Trade Moves Beyond <em>Fixed Prices</em>.</>}
            </h1>
            <p className="hero-lead">
              {bannerContent?.content || 'DealBridge replaces scattered phone calls and WhatsApp haggling with an architectural B2B exchange. Send batch RFQs, compare verified suppliers, get Smart Negotiation Advisor benchmarks, and generate GST contract invoices.'}
            </p>

            <div className="hero-cta-row">
              <Link to="/products" className="btn btn-primary" data-cursor="Explore">
                Explore 50+ Products
                <ArrowRight size={16} />
              </Link>
              {user ? (
                <Link to="/negotiations" className="btn btn-outline" data-cursor="Negotiate">
                  Open Negotiation Studio
                </Link>
              ) : (
                <Link to="/register" className="btn btn-outline" data-cursor="Join">
                  Register Your Business
                </Link>
              )}
            </div>

            <div className="hero-stats-strip">
              <div>
                <div className="hero-stat-num">50+ SKUs</div>
                <div className="hero-stat-label">Across 8 Industrial Categories</div>
              </div>
              <div>
                <div className="hero-stat-num">AI Coach</div>
                <div className="hero-stat-label">Fair Deal Benchmark Advisor</div>
              </div>
              <div>
                <div className="hero-stat-num">18% GST</div>
                <div className="hero-stat-label">CGST/SGST & IGST Invoice Ready</div>
              </div>
            </div>
          </div>

          <TradeStage3D />
        </div>
      </section>

      {/* Why DealBridge vs Traditional E-Commerce */}
      <section className="section-block">
        <div className="container">
          <RevealBlock>
            <div className="section-head">
              <div>
                <span className="badge badge-warm">The DealBridge Advantage</span>
                <h2 className="section-title" style={{ marginTop: 10 }}>
                  Built for Industrial Procurement, Not Retail Carts
                </h2>
              </div>
              <p className="section-sub">
                From Bhavnagar rolling mills to Ahmedabad fabrication plants, every bulk contract follows a structured, auditable negotiation cycle.
              </p>
            </div>
          </RevealBlock>

          <div className="compare-split">
            <RevealBlock delay={0.05}>
              <div className="card" style={{ height: '100%' }}>
                <span className="badge badge-muted">Traditional E-Commerce</span>
                <h3 style={{ fontSize: '1.5rem', margin: '12px 0 10px' }}>Rigid & Fragmented</h3>
                <p style={{ color: 'var(--ink-secondary)', marginBottom: 18 }}>
                  Product → Fixed MRP → Add to Cart → Checkout. No room for volume discounts, delivery-date matching, or multi-supplier rate discovery.
                </p>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
                  <li>• Price negotiations lost across phone calls and WhatsApp</li>
                  <li>• Difficult to compare 3–5 supplier quotations side-by-side</li>
                  <li>• No centralized history of counteroffers or GST contracts</li>
                </ul>
              </div>
            </RevealBlock>

            <RevealBlock delay={0.12}>
              <TiltCard3D cursorLabel="Compare" className="card" style={{ height: '100%', borderColor: 'var(--accent-primary-border)' }}>
                <span className="badge badge-gold">DealBridge Workflow</span>
                <h3 style={{ fontSize: '1.5rem', margin: '12px 0 10px', color: 'var(--accent-primary)' }}>
                  Product → RFQ → Counteroffer → Agreement → Order
                </h3>
                <p style={{ color: 'var(--ink-secondary)', marginBottom: 18 }}>
                  Send a single RFQ to multiple suppliers, compare landed rates and delivery timelines, negotiate round-by-round with Smart Advisor insights, and print GST invoices.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div style={{ padding: 12, borderRadius: 10, background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
                    <GitCompareArrows size={18} color="var(--accent-primary)" />
                    <div style={{ fontWeight: 600, fontSize: '0.88rem', marginTop: 6 }}>Multi-Quote Matrix</div>
                  </div>
                  <div style={{ padding: 12, borderRadius: 10, background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
                    <Handshake size={18} color="var(--emerald-400)" />
                    <div style={{ fontWeight: 600, fontSize: '0.88rem', marginTop: 6 }}>Smart Deal Advisor</div>
                  </div>
                </div>
              </TiltCard3D>
            </RevealBlock>
          </div>
        </div>
      </section>

      {/* Featured Commodities */}
      <section className="section-block">
        <div className="container">
          <RevealBlock>
            <div className="section-head">
              <div>
                <span className="badge badge-gold">Featured Bulk Listings</span>
                <h2 className="section-title" style={{ marginTop: 10 }}>
                  Negotiable Industrial Commodities
                </h2>
              </div>
              <Link to="/products" className="btn btn-outline btn-sm">
                Browse All 50+ Listings <ArrowRight size={14} />
              </Link>
            </div>
          </RevealBlock>

          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Verified Suppliers Spotlight */}
      <section className="section-block">
        <div className="container">
          <RevealBlock>
            <div className="section-head">
              <div>
                <span className="badge badge-emerald">Verified Trade Partners</span>
                <h2 className="section-title" style={{ marginTop: 10 }}>
                  Trusted Manufacturers & Wholesalers
                </h2>
              </div>
            </div>
          </RevealBlock>

          <div className="product-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
            {businesses.map((biz) => (
              <TiltCard3D key={biz._id} cursorLabel="Profile" className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <Building2 size={20} color="var(--accent-primary)" />
                  <span className="badge badge-emerald">
                    <BadgeCheck size={13} /> Verified
                  </span>
                </div>
                <h3 style={{ fontSize: '1.35rem', marginBottom: 4 }}>{biz.businessName}</h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--accent-warm)', fontWeight: 600, marginBottom: 10 }}>
                  {biz.businessType} · {biz.city}, {biz.state}
                </div>
                <p style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)', marginBottom: 16 }}>
                  {biz.description?.slice(0, 105) || 'Verified B2B supplier on DealBridge.'}...
                </p>
                <Link to={`/suppliers/${biz._id}`} className="btn btn-ghost btn-sm" style={{ width: '100%' }}>
                  View Supplier Profile
                </Link>
              </TiltCard3D>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="section-block">
        <div className="container">
          <div
            className="card"
            style={{
              background: 'linear-gradient(135deg, var(--accent-primary-soft), var(--accent-warm-soft))',
              borderColor: 'var(--accent-primary-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 24,
              padding: '36px 32px',
            }}
          >
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--accent-primary)', fontSize: '0.84rem', fontWeight: 700 }}>
                <ShieldCheck size={16} /> Ready for Transparent Procurement?
              </div>
              <h2 style={{ fontSize: '2rem', marginTop: 8 }}>Start Requesting & Negotiating Bulk Deals Today</h2>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <Link to="/products" className="btn btn-primary">
                Browse 50+ Products
              </Link>
              <Link to="/login" className="btn btn-outline">
                Sign In to Trade Desk
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
