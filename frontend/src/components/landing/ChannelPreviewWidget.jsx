import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Plus, Tv, Sparkles } from 'lucide-react';
import { formatInr, getChannelBadgeGradient, getChannelInitials } from '../../utils/format';

const DEMO_CHANNELS = [
  { id: 1, name: 'Sun TV HD', category: 'Tamil Entertainment', price: 22, quality: 'HD' },
  { id: 2, name: 'Star Vijay HD', category: 'Tamil Entertainment', price: 22, quality: 'HD' },
  { id: 3, name: 'Puthiya Thalaimurai', category: 'Tamil News', price: 2, quality: 'SD' },
  { id: 4, name: 'KTV HD', category: 'Tamil Movies', price: 18, quality: 'HD' },
  { id: 5, name: 'Star Sports 1 Tamil', category: 'Sports', price: 19, quality: 'SD' },
  { id: 6, name: 'Chutti TV', category: 'Kids', price: 6, quality: 'SD' },
];

export default function ChannelPreviewWidget() {
  const [selectedIds, setSelectedIds] = useState([1, 3, 5]);
  const ncf = 130;

  const toggle = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const channelsTotal = DEMO_CHANNELS.filter((c) => selectedIds.includes(c.id)).reduce((s, c) => s + c.price, 0);
  const tax = (ncf + channelsTotal) * 0.18;
  const grandTotal = ncf + channelsTotal + tax;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.15 }}
      className="rounded-3xl bg-white p-5 sm:p-6 shadow-2xl shadow-slate-900/10 border border-slate-200/90"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
            <Tv className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#101D35]">Interactive Channel Builder</p>
            <p className="text-xs text-slate-500">Tap channels to preview live monthly bill</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#10B981]">
          <Sparkles className="h-3 w-3" /> Live Preview
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {DEMO_CHANNELS.map((ch) => {
          const active = selectedIds.includes(ch.id);
          return (
            <motion.button
              key={ch.id}
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => toggle(ch.id)}
              className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                active
                  ? 'border-[#2563EB] bg-blue-50/60 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${getChannelBadgeGradient(
                    ch.name
                  )} text-xs font-bold text-white`}
                >
                  {getChannelInitials(ch.name)}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#101D35] truncate">{ch.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {ch.category} · {formatInr(ch.price)}
                  </p>
                </div>
              </div>
              <span
                className={`ml-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                  active ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {active ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              </span>
            </motion.button>
          );
        })}
      </div>

      <div className="mt-4 rounded-2xl bg-[#101D35] p-4 text-white flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] text-slate-300">
            {selectedIds.length} Channels + NCF (₹130) + 18% GST
          </p>
          <p className="text-xl font-extrabold font-display text-white mt-0.5">{formatInr(grandTotal)}</p>
        </div>
        <div className="text-right">
          <span className="inline-block rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-bold text-white">
            Pay Online · Instant Receipt
          </span>
        </div>
      </div>
    </motion.div>
  );
}
