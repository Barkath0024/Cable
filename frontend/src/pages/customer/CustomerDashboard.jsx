import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Tv,
  CreditCard,
  CalendarClock,
  MessageSquareWarning,
  Download,
  ArrowRight,
  Radio,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import { CUSTOMER_NAV } from './customerNav';
import api, { downloadAuthenticatedFile } from '../../api/client';
import { formatDate, formatInr } from '../../utils/format';

export default function CustomerDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    try {
      const res = await api.get('/customer/dashboard');
      setData(res.data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const customer = data?.customer;
  const sub = data?.currentSubscription;

  return (
    <DashboardLayout
      title={customer ? `Welcome, ${customer.full_name}` : 'Customer Dashboard'}
      subtitle={
        customer
          ? `Connection ${customer.connection_id} · Operator: ${customer.operator_name || 'Unassigned'}`
          : 'Manage your Cable TV channels, payments, and support tickets'
      }
      navItems={CUSTOMER_NAV}
    >
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card-surface h-28 animate-pulse bg-white" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <StatCard
              title="Connection ID"
              value={customer?.connection_id || '—'}
              subtitle={`STB: ${customer?.stb_number || '—'}`}
              icon={Radio}
              accent="navy"
            />
            <StatCard
              title="Current Subscription"
              value={sub ? Number(sub.total_amount) : 0}
              isCurrency
              subtitle={sub ? `${sub.channels?.length || 0} channels selected` : 'No plan selected'}
              icon={CreditCard}
              accent="blue"
            />
            <StatCard
              title="Subscription Validity"
              value={sub?.validity_end ? formatDate(sub.validity_end) : 'Pending'}
              subtitle={sub ? `Status: ${sub.status.replace(/_/g, ' ')}` : 'Select channels to begin'}
              icon={CalendarClock}
              accent="green"
            />
            <StatCard
              title="Active Complaints"
              value={data?.activeComplaints?.length || 0}
              subtitle="Tracked service tickets"
              icon={MessageSquareWarning}
              accent="amber"
            />
          </div>

          {/* Connection & STB Activation Banner */}
          {sub && (
            <div className="card-surface p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    sub.activation_status === 'activated'
                      ? 'bg-emerald-100 text-[#10B981]'
                      : 'bg-amber-100 text-amber-600'
                  }`}
                >
                  {sub.activation_status === 'activated' ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <Clock className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold font-display text-[#101D35]">
                      {sub.package_name || 'Custom A-la-carte Plan'}
                    </h2>
                    <StatusBadge status={sub.payment_status} />
                    <StatusBadge status={sub.activation_status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {sub.activation_status === 'activated'
                      ? `Channels are active on Set-Top Box ${customer?.stb_number} until ${formatDate(sub.validity_end)}.`
                      : sub.payment_status === 'paid'
                        ? `Payment verified! Operator ${customer?.operator_name} is confirming Set-Top Box activation (CAS Ref: ${sub.cas_reference_id || 'Pending'}).`
                        : 'Complete online payment so your cable operator can activate these channels on your Set-Top Box.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link to="/customer/channels" className="btn-secondary">
                  <Tv className="h-4 w-4" /> Modify Channels
                </Link>
                {sub.payment_status !== 'paid' && (
                  <Link to="/customer/payments" className="btn-primary">
                    Pay {formatInr(sub.total_amount)} <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* Selected Channels + Recent Transactions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 card-surface p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold font-display text-[#101D35]">Selected TV Channels</h3>
                  <p className="text-xs text-slate-500">
                    {sub?.channels?.length || 0} channels configured for {customer?.operator_name}
                  </p>
                </div>
                <Link to="/customer/channels" className="text-xs font-semibold text-[#2563EB] hover:underline">
                  Browse All Channels →
                </Link>
              </div>

              {!sub?.channels?.length ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                  <Tv className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-medium text-slate-600">No channels selected yet</p>
                  <Link to="/customer/channels" className="btn-primary mt-4">
                    Build Your Channel Plan
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
                  {sub.channels.map((ch) => (
                    <div
                      key={ch.channel_id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F3F6FB]/60 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#101D35] truncate">
                          #{ch.channel_number} · {ch.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {ch.category_name} · {ch.quality}
                        </p>
                      </div>
                      <span className="ml-2 shrink-0 text-xs font-semibold text-[#2563EB]">
                        {ch.source_type === 'package' ? 'Pack' : formatInr(ch.unit_price)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Transactions */}
            <div className="lg:col-span-5 card-surface p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold font-display text-[#101D35]">Recent Transactions</h3>
                <Link to="/customer/payments" className="text-xs font-semibold text-[#2563EB] hover:underline">
                  View All →
                </Link>
              </div>

              {!data?.recentTransactions?.length ? (
                <p className="py-8 text-center text-xs text-slate-500">No transactions recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {data.recentTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 p-3 hover:bg-slate-50 transition"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#101D35] font-mono">{tx.transaction_ref}</p>
                        <p className="text-[11px] text-slate-500">
                          {formatDate(tx.paid_at || tx.created_at)} · {tx.payment_method || 'Online'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="text-right">
                          <p className="text-xs font-bold text-[#101D35]">{formatInr(tx.amount)}</p>
                          <StatusBadge status={tx.status} />
                        </div>
                        {tx.status === 'paid' && (
                          <button
                            type="button"
                            onClick={() =>
                              downloadAuthenticatedFile(
                                `/payments/${tx.id}/receipt`,
                                `CableConnect-Receipt-${tx.receipt_number || tx.transaction_ref}.pdf`
                              )
                            }
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-blue-50 hover:text-[#2563EB]"
                            title="Download PDF Receipt"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Active Complaints */}
          <div className="card-surface p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold font-display text-[#101D35]">Active Complaints</h3>
                <p className="text-xs text-slate-500">Real-time operator updates & technician tracking</p>
              </div>
              <Link to="/customer/complaints" className="btn-primary text-xs py-2">
                Raise / Track Complaints
              </Link>
            </div>

            {!data?.activeComplaints?.length ? (
              <p className="py-4 text-xs text-slate-500">No open complaints. Everything looks great!</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data.activeComplaints.map((cmp) => (
                  <div key={cmp.id} className="rounded-xl border border-slate-200 p-4 bg-[#F3F6FB]/50">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#2563EB]">{cmp.tracking_id}</span>
                      <StatusBadge status={cmp.status} />
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-[#101D35]">{cmp.subject}</p>
                    <p className="text-xs text-slate-500">{cmp.category}</p>
                    {cmp.operator_reply && (
                      <p className="mt-2 rounded-lg bg-white border border-slate-200 p-2 text-xs text-slate-700">
                        <span className="font-semibold">Operator:</span> {cmp.operator_reply}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
