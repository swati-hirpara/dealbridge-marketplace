import { FileCheck2, Printer } from 'lucide-react';
import ModalDialog from './ModalDialog';
import { formatDate, formatINR } from '../services/api';

export default function InvoiceModal({ open, onClose, order }) {
  if (!order) return null;

  const buyerBiz = order.buyerId?.businessId || {};
  const sellerBiz = order.sellerId?.businessId || {};
  const subtotal = Number(order.totalAmount || order.finalPrice * order.quantity);
  const sameState =
    (buyerBiz.state || 'Gujarat').toLowerCase() === (sellerBiz.state || 'Gujarat').toLowerCase();
  const cgst = sameState ? Math.round(subtotal * 0.09) : 0;
  const sgst = sameState ? Math.round(subtotal * 0.09) : 0;
  const igst = sameState ? 0 : Math.round(subtotal * 0.18);
  const grandTotal = subtotal + cgst + sgst + igst;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={`B2B Tax Invoice & Deal Agreement · ${order.orderNumber}`}
      maxWidth="700px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 14,
            padding: 14,
            borderRadius: 12,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
            fontSize: '0.84rem',
          }}
        >
          <div>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--ink-muted)', fontWeight: 700 }}>
              Supplier (Seller)
            </div>
            <strong>{sellerBiz.businessName || order.sellerId?.name}</strong>
            <div>{sellerBiz.address || ''}, {sellerBiz.city || ''}, {sellerBiz.state || 'Gujarat'}</div>
            <div className="mono" style={{ color: 'var(--accent-primary)', marginTop: 4 }}>
              GSTIN: {sellerBiz.gstNumber || '24AAACP7712M1Z8'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--ink-muted)', fontWeight: 700 }}>
              Recipient (Buyer)
            </div>
            <strong>{buyerBiz.businessName || order.buyerId?.name}</strong>
            <div>{order.deliveryAddress}</div>
            <div className="mono" style={{ color: 'var(--accent-primary)', marginTop: 4 }}>
              GSTIN: {buyerBiz.gstNumber || '24AABCC4821D1Z5'}
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="db-table">
            <thead>
              <tr>
                <th>Commodity</th>
                <th>Qty</th>
                <th>Agreed Rate</th>
                <th>Taxable Value</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <strong>{order.productId?.name}</strong>
                  <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{order.productId?.category}</div>
                </td>
                <td className="mono">{order.quantity} {order.unit}</td>
                <td className="mono">{formatINR(order.finalPrice)}/{order.unit}</td>
                <td className="mono">{formatINR(subtotal)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div
          style={{
            padding: 14,
            borderRadius: 12,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            fontSize: '0.88rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Taxable Subtotal</span>
            <span className="mono">{formatINR(subtotal)}</span>
          </div>
          {sameState ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-secondary)' }}>
                <span>CGST (9% Intra-State)</span>
                <span className="mono">{formatINR(cgst)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-secondary)' }}>
                <span>SGST (9% Intra-State)</span>
                <span className="mono">{formatINR(sgst)}</span>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-secondary)' }}>
              <span>IGST (18% Inter-State)</span>
              <span className="mono">{formatINR(igst)}</span>
            </div>
          )}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              paddingTop: 8,
              borderTop: '1px solid var(--border-strong)',
              fontWeight: 700,
              fontSize: '1.05rem',
              color: 'var(--accent-primary)',
            }}
          >
            <span>Grand Contract Value (Incl. GST)</span>
            <span className="mono">{formatINR(grandTotal)}</span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <FileCheck2 size={14} color="var(--emerald-400)" /> Digital DealBridge Contract · Date: {formatDate(order.createdAt)}
          </span>
          <button type="button" className="btn btn-primary btn-sm no-print" onClick={() => window.print()}>
            <Printer size={14} /> Print / Save PDF
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
