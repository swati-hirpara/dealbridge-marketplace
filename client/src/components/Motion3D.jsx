import { useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';

export function TiltCard3D({ children, className = '', cursorLabel = '', style = {} }) {
  const cardRef = useRef(null);
  const shouldReduce = useReducedMotion();

  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);

  const rotateX = useSpring(useTransform(y, [0, 1], [6, -6]), { stiffness: 260, damping: 24 });
  const rotateY = useSpring(useTransform(x, [0, 1], [-6, 6]), { stiffness: 260, damping: 24 });

  const handleMove = (e) => {
    if (shouldReduce || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    x.set(px);
    y.set(py);
    cardRef.current.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
  };

  const handleLeave = () => {
    x.set(0.5);
    y.set(0.5);
  };

  return (
    <div className="tilt-card-wrap">
      <motion.div
        ref={cardRef}
        data-cursor={cursorLabel || undefined}
        className={`tilt-card ${className}`}
        style={shouldReduce ? style : { ...style, rotateX, rotateY }}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        whileHover={shouldReduce ? undefined : { y: -4 }}
        transition={{ duration: 0.25 }}
      >
        <div className="tilt-glare" aria-hidden="true" />
        {children}
      </motion.div>
    </div>
  );
}

export function TradeStage3D() {
  const stageRef = useRef(null);
  const shouldReduce = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);

  const rx = useSpring(useTransform(py, [0, 1], [11, -11]), { stiffness: 180, damping: 22 });
  const ry = useSpring(useTransform(px, [0, 1], [-13, 13]), { stiffness: 180, damping: 22 });

  const handlePointer = (e) => {
    if (shouldReduce || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    px.set((e.clientX - rect.left) / rect.width);
    py.set((e.clientY - rect.top) / rect.height);
  };

  const resetPointer = () => {
    px.set(0.5);
    py.set(0.5);
  };

  const ledgerSteps = [
    { label: 'Supplier B Initial Quote', price: '₹80 / kg', tone: 'muted' },
    { label: 'Supplier C Bid (Matched)', price: '₹75 / kg', tone: 'primary' },
    { label: 'Buyer Counteroffer (500 kg)', price: '₹70 / kg', tone: 'warm' },
    { label: 'Contract Locked & Verified', price: '₹70 / kg · Deal Done', tone: 'final' },
  ];

  return (
    <div
      ref={stageRef}
      className="trade-stage-3d"
      data-cursor="3D Stage"
      onPointerMove={handlePointer}
      onPointerLeave={resetPointer}
    >
      <motion.div
        className="trade-monolith"
        style={shouldReduce ? {} : { rotateX: rx, rotateY: ry }}
        initial={shouldReduce ? false : { opacity: 0, y: 24, rotateX: 8 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="trade-float-badge trade-float-top">
          <div style={{ fontSize: '0.68rem', color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            Smart Advisor Savings
          </div>
          <div className="mono" style={{ fontSize: '0.92rem', color: 'var(--emerald-400)', fontWeight: 700 }}>
            -12.5% Below Quote
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <span className="badge badge-gold">NEG-2026-501</span>
            <h2 style={{ fontSize: '1.45rem', marginTop: 8 }}>Fe-550D Steel Rods</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
              Patel Steel Industries · Bhavnagar, Gujarat
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>Volume</div>
            <div className="mono" style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>500 kg</div>
          </div>
        </div>

        <div>
          {ledgerSteps.map((step, idx) => (
            <motion.div
              key={step.label}
              className={`neg-step-row ${step.tone === 'final' ? 'final' : ''}`}
              initial={shouldReduce ? false : { opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.16 + idx * 0.1 }}
            >
              <span style={{ fontSize: '0.82rem', color: step.tone === 'final' ? 'var(--emerald-400)' : 'var(--ink-secondary)' }}>
                {step.label}
              </span>
              <span
                className="mono"
                style={{
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  color:
                    step.tone === 'final'
                      ? 'var(--emerald-400)'
                      : step.tone === 'warm'
                        ? 'var(--accent-warm)'
                        : step.tone === 'primary'
                          ? 'var(--accent-primary)'
                          : 'var(--ink-primary)',
                }}
              >
                {step.price}
              </span>
            </motion.div>
          ))}
        </div>

        <div className="trade-float-badge trade-float-bottom">
          <div style={{ fontSize: '0.68rem', color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            GST Contract Ready
          </div>
          <div style={{ fontSize: '0.84rem', color: 'var(--accent-primary)', fontWeight: 700 }}>
            RFQ → Counteroffer → Invoice
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function RevealBlock({ children, delay = 0, className = '' }) {
  const shouldReduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={shouldReduce ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
