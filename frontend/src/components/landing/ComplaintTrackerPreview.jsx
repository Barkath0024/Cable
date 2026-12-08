import { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Wrench, Clock, Send, ShieldCheck } from 'lucide-react';

const STEPS = [
  { key: 'Submitted', label: 'Submitted', desc: 'Ticket TKT-26AA101 logged with photo attachment', icon: Send },
  { key: 'Assigned', label: 'Assigned', desc: 'Field technician Ramesh Velu assigned', icon: Wrench },
  { key: 'In Progress', label: 'In Progress', desc: 'Signal check at Anna Nagar junction box', icon: Clock },
  { key: 'Resolved', label: 'Resolved', desc: 'Signal restored to -5 dBmV & customer notified', icon: CheckCircle2 },
];

export default function ComplaintTrackerPreview() {
  const [activeIndex, setActiveIndex] = useState(2);

  return (
    <div className="card-surface p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#2563EB]">
            <ShieldCheck className="h-3.5 w-3.5" /> Live Complaint Tracking
          </span>
          <h3 className="mt-2 text-lg font-bold font-display text-[#101D35]">
            Ticket #TKT-26AA101 — Poor Picture Quality
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          {STEPS.map((s, idx) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                idx === activeIndex
                  ? 'bg-[#101D35] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Animated Progress Track */}
      <div className="mt-6 relative">
        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#10B981]"
            initial={false}
            animate={{ width: `${((activeIndex + 1) / STEPS.length) * 100}%` }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          />
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-4 gap-4">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            const completed = idx <= activeIndex;
            const current = idx === activeIndex;
            return (
              <motion.div
                key={step.key}
                whileHover={{ y: -2 }}
                onClick={() => setActiveIndex(idx)}
                className={`cursor-pointer rounded-xl border p-3.5 transition ${
                  current
                    ? 'border-[#2563EB] bg-blue-50/50 shadow-sm'
                    : completed
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-slate-200 bg-white opacity-70'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                      completed ? 'bg-[#10B981] text-white' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-bold text-[#101D35]">{step.label}</span>
                </div>
                <p className="mt-2 text-[11px] text-slate-600 leading-relaxed">{step.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
