import { useEffect, useState } from 'react';
import { Radio, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { OPERATOR_NAV } from './operatorNav';
import api, { getApiError } from '../../api/client';
import { formatDate, formatInr } from '../../utils/format';

export default function OperatorSubscriptionsPage() {
  const [subs, setSubs] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [confirmTarget, setConfirmTarget] = useState(null);
  const [notes, setNotes] = useState('');
  const [activating, setActivating] = useState(false);

  const loadSubs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/operator/subscriptions', {
        params: { activationStatus: filter || undefined },
      });
      setSubs(res.data.data || []);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubs();
  }, [filter]);

  const handleConfirmActivate = async (e) => {
    e.preventDefault();
    if (!confirmTarget) return;
    setActivating(true);
    setError('');
    try {
      await api.post(`/operator/subscriptions/${confirmTarget.id}/activate`, { notes });
      setConfirmTarget(null);
      setNotes('');
      await loadSubs();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setActivating(false);
    }
  };

  return (
    <DashboardLayout
      title="Set-Top Box Activation Queue"
      subtitle="Confirm paid subscriptions onto physical Set-Top Boxes (CAS / SMS workflow)"
      navItems={OPERATOR_NAV}
    >
      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" /> <span>{error}</span>
        </div>
      )}

      <div className="mb-6 card-surface p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-600">
          Online payment verifies funds securely; operator confirmation pushes channel entitlements to the subscriber&apos;s Set-Top Box.
        </p>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="input-field w-56">
          <option value="">All Subscriptions</option>
          <option value="pending_operator_confirmation">Pending STB Activation</option>
          <option value="activated">Activated on STB</option>
          <option value="not_requested">Unpaid / Not Requested</option>
        </select>
      </div>

      {loading ? (
        <div className="h-48 rounded-2xl bg-white animate-pulse" />
      ) : subs.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-slate-500">No subscriptions found.</div>
      ) : (
        <div className="space-y-4">
          {subs.map((sub) => {
            const canActivate =
              sub.payment_status === 'paid' && sub.activation_status === 'pending_operator_confirmation';
            return (
              <div key={sub.id} className="card-surface p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#101D35]">{sub.connection_id}</span>
                    <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded-md text-slate-700">
                      STB: {sub.stb_number}
                    </span>
                    <StatusBadge status={sub.payment_status} />
                    <StatusBadge status={sub.activation_status} />
                  </div>

                  <p className="text-sm font-bold text-[#101D35]">
                    {sub.customer_name} ({sub.customer_mobile}) · {sub.package_name || 'Custom A-la-carte'} —{' '}
                    <span className="text-[#2563EB]">{formatInr(sub.total_amount)}</span>
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {(sub.channels || []).map((ch) => (
                      <span
                        key={ch.channel_number}
                        className="rounded-md bg-[#F3F6FB] border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        #{ch.channel_number} {ch.name}
                      </span>
                    ))}
                  </div>

                  {sub.validity_end && (
                    <p className="text-xs text-emerald-700 font-medium">
                      Active Validity: {formatDate(sub.validity_start)} to {formatDate(sub.validity_end)} (CAS:{' '}
                      <span className="font-mono">{sub.cas_reference_id}</span>)
                    </p>
                  )}
                </div>

                <div className="shrink-0">
                  {canActivate ? (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmTarget(sub);
                        setNotes(`Pushed ${sub.channels?.length || 0} channels to STB ${sub.stb_number}`);
                      }}
                      className="btn-success"
                    >
                      <Radio className="h-4 w-4" /> Confirm & Activate STB
                    </button>
                  ) : sub.activation_status === 'activated' ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#10B981]">
                      <CheckCircle2 className="h-4 w-4" /> Activated
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                      <Clock className="h-4 w-4" /> Awaiting Payment
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title="Confirm Set-Top Box Activation"
        subtitle={
          confirmTarget
            ? `${confirmTarget.customer_name} · STB ${confirmTarget.stb_number} (${confirmTarget.connection_id})`
            : ''
        }
      >
        <form onSubmit={handleConfirmActivate} className="space-y-4">
          <div className="rounded-xl bg-[#F3F6FB] p-3.5 text-xs text-slate-700">
            Confirming will mark this subscription as <strong>Active</strong> for 30 days, generate a CAS activation
            reference, and notify the customer via In-App, Email, and SMS.
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Headend / CAS Activation Note</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input-field"
              placeholder="e.g., Activated via local MSO headend console"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setConfirmTarget(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={activating} className="btn-success">
              {activating ? 'Activating...' : 'Confirm Activation'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
