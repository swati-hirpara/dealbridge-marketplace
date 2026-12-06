import { Link } from 'react-router-dom';
import { BadgeCheck, Bookmark, MapPin, Star, Truck } from 'lucide-react';
import { TiltCard3D } from './Motion3D';
import { formatINR } from '../services/api';

export default function ProductCard({
  product,
  selectable = false,
  selected = false,
  onToggleSelect,
  saved = false,
  onToggleSave,
}) {
  const biz = product.businessId || {};
  const imgSrc = product.images?.[0] || '/products/p01.jpg';

  return (
    <TiltCard3D cursorLabel="Inspect">
      <div className="product-card-img-wrap">
        <img
          src={imgSrc}
          alt={product.name}
          className="product-card-img"
          loading="lazy"
        />
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            right: 10,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span
            className="badge"
            style={{
              background: 'rgba(14, 23, 42, 0.78)',
              color: '#ffffff',
              backdropFilter: 'blur(6px)',
              border: '1px solid rgba(255,255,255,0.18)',
            }}
          >
            {product.category}
          </span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {onToggleSave && (
              <button
                type="button"
                aria-label={saved ? 'Remove from shortlist' : 'Save to shortlist'}
                onClick={(e) => {
                  e.preventDefault();
                  onToggleSave(product._id);
                }}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  border: '1px solid rgba(255,255,255,0.28)',
                  background: saved ? 'var(--accent-warm)' : 'rgba(14, 23, 42, 0.75)',
                  color: '#ffffff',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Bookmark size={14} fill={saved ? '#ffffff' : 'none'} />
              </button>
            )}
            {biz.verified && (
              <span
                className="badge"
                style={{
                  background: 'rgba(5, 150, 105, 0.9)',
                  color: '#ffffff',
                }}
              >
                <BadgeCheck size={13} />
                Verified
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="product-card-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <h3 style={{ fontSize: '1.25rem', lineHeight: 1.2 }}>{product.name}</h3>
          {selectable && (
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: '0.75rem',
                color: selected ? 'var(--accent-primary)' : 'var(--ink-muted)',
                fontWeight: 600,
                flexShrink: 0,
              }}
            >
              <input
                type="checkbox"
                checked={selected}
                onChange={() => onToggleSelect?.(product._id)}
                style={{ accentColor: 'var(--accent-primary)', width: 16, height: 16 }}
              />
              Compare
            </label>
          )}
        </div>

        <Link
          to={biz._id ? `/suppliers/${biz._id}` : '#'}
          style={{ fontSize: '0.84rem', color: 'var(--accent-primary)', fontWeight: 600 }}
        >
          {biz.businessName || 'Verified Supplier'}
        </Link>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            padding: '10px 12px',
            borderRadius: '10px',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div>
            <div style={{ fontSize: '0.68rem', color: 'var(--ink-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
              Expected Rate
            </div>
            <div className="mono" style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
              {formatINR(product.expectedPrice)}
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>/{product.unit}</span>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.68rem', color: 'var(--ink-muted)', fontWeight: 700 }}>MOQ / Stock</div>
            <div className="mono" style={{ fontSize: '0.8rem', color: 'var(--ink-primary)' }}>
              {product.minOrderQuantity} / {product.availableQuantity.toLocaleString('en-IN')} {product.unit}
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.78rem',
            color: 'var(--ink-secondary)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <MapPin size={13} color="var(--accent-warm)" />
            {product.location}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Truck size={13} color="var(--accent-primary)" />
            {product.deliveryDays}d
          </span>
          {biz.ratingAvg > 0 && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Star size={13} fill="var(--accent-warm)" color="var(--accent-warm)" />
              {biz.ratingAvg}
            </span>
          )}
        </div>

        <Link
          to={`/products/${product._id}`}
          className="btn btn-primary btn-sm"
          style={{ width: '100%', marginTop: 4 }}
          data-cursor="Negotiate"
        >
          Inspect & Request Quote
        </Link>
      </div>
    </TiltCard3D>
  );
}
