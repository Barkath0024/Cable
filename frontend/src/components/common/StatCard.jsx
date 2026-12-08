import { useEffect, useState } from 'react';
import { motion, animate, useReducedMotion } from 'framer-motion';

export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'blue', prefix = '', isCurrency = false }) {
  const prefersReduced = useReducedMotion();
  const numericTarget = typeof value === 'number' ? value : null;
  const [displayValue, setDisplayValue] = useState(numericTarget !== null ? (prefersReduced ? numericTarget : 0) : value);

  useEffect(() => {
    if (numericTarget === null) {
      setDisplayValue(value);
      return;
    }
    if (prefersReduced) {
      setDisplayValue(numericTarget);
      return;
    }
    const controls = animate(0, numericTarget, {
      duration: 0.7,
      ease: 'easeOut',
      onUpdate: (latest) => setDisplayValue(latest),
    });
    return () => controls.stop();
  }, [numericTarget, value, prefersReduced]);

  const accentMap = {
    blue: 'bg-blue-50 text-[#2563EB]',
    green: 'bg-emerald-50 text-[#10B981]',
    navy: 'bg-slate-100 text-[#101D35]',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
  };

  let formatted = displayValue;
  if (numericTarget !== null) {
    formatted = isCurrency
      ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(displayValue)
      : `${prefix}${Math.round(displayValue).toLocaleString('en-IN')}`;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="card-surface p-5 flex items-start justify-between gap-4 hover:shadow-md transition-shadow"
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
        <p className="mt-2 text-2xl font-bold font-display text-[#101D35] truncate">{formatted}</p>
        {subtitle && <p className="mt-1 text-xs text-slate-500 truncate">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={`shrink-0 rounded-xl p-3 ${accentMap[accent] || accentMap.blue}`}>
          <Icon className="h-5 w-5" />
        </div>
      )}
    </motion.div>
  );
}
