import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Radio,
  IndianRupee,
  CheckCircle2,
  Clock,
  MessageSquareWarning,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import { OPERATOR_NAV } from './operatorNav';
import { useAuth } from '../../context/AuthContext';
import api, { getApiError } from '../../api/client';
import { formatDateTime, formatInr } from '../../utils/format';

export default function OperatorDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/operator/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(getApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats || {};
  const navWithBadges = OPERATOR_NAV.map((item) => {
    if (item.to === '/operator/activations') return { ...item, badge: stats.pendingActivations || 0 };
    if (item.to === '/operator/complaints') return { ...item, badge: stats.openComplaints || 0 };
    return item;
  });

  return (
    <DashboardLayout
      title={user?.operator?.company_name || 'Cable Operator Dashboard'}
      subtitle={
        user?.operator
          ? `${user.operator.service_area}, ${user.operator.city} · Code: ${user.operator.operator_code}`
          : 'Manage subscribers, channels, payments & tickets'
      }
      navItems={navWithBadges}
    >
      {error && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-800">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Operator Access Notice</p>
            <p className="text-xs mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card-surface h-28 animate-pulse" />
          ))}
        </div>
      ) : (
        data && (
          <div className="space-y-6">
            {/* Pending STB Activation Banner */}
            {stats.pendingActivations > 0 && (
              <div className="rounded-2xl bg-[#101D35] text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-amber-400/20 p-2.5 text-amber-300">
                    <Radio className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">
                      {stats.pendingActivations} Paid Subscription(s) Awaiting Set-Top Box Activation
                    </p>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Customers have paid online. Confirm their channels on your headend / CAS console to start validity.
                    </p>
                  </div>
                </div>
                <Link to="/operator/activations" className="btn-primary shrink-0">
                  Open Activation Queue <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}

            {/* All 7 Operator KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <StatCard
                title="Total Customers"
                value={stats.totalCustomers}
                subtitle={`${stats.activeConnections} Active Connections`}
                icon={Users}
                accent="navy"
              />
              <StatCard
                title="Monthly Revenue"
                value={stats.monthlyRevenue}
                isCurrency
                subtitle={`Total Collected: ${formatInr(stats.totalRevenue)}`}
                icon={IndianRupee}
                accent="blue"
              />
              <StatCard
                title="Paid Customers"
                value={stats.paidCustomers}
                subtitle={`${stats.pendingPayments} Pending Payment(s)`}
                icon={CheckCircle2}
                accent="green"
              />
              <StatCard
                title="Complaints"
                value={stats.openComplaints}
                subtitle={`${stats.resolvedComplaints} Resolved`}
                icon={MessageSquareWarning}
                accent="amber"
              />
            </div>

            {/* Secondary Metrics Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <StatCard
                title="Active Connections"
                value={stats.activeConnections}
                icon={ShieldCheck}
                accent="green"
              />
              <StatCard
                title="Pending Payments"
                value={stats.pendingPayments}
                icon={Clock}
                accent="rose"
              />
              <StatCard
                title="Resolved Complaints"
                value={stats.resolvedComplaints}
                icon={CheckCircle2}
                accent="blue"
              />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 card-surface p-5 sm:p-6">
                <h3 className="text-base font-bold font-display text-[#101D35]">Monthly Revenue Trend</h3>
                <p className="text-xs text-slate-500 mb-4">Verified online collections across billing cycles</p>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.revenueSeries || []}>
                      <defs>
                        <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563EB" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="monthLabel" tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                      <Tooltip formatter={(v) => formatInr(v)} />
                      <Area type="monotone" dataKey="revenue" stroke="#2563EB" strokeWidth={2.5} fill="url(#revGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 card-surface p-5 sm:p-6">
                <h3 className="text-base font-bold font-display text-[#101D35]">Complaints by Category</h3>
                <p className="text-xs text-slate-500 mb-4">Service issues breakdown</p>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.complaintsByCategory || []} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                      <YAxis dataKey="category" type="category" width={125} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#101D35" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Recent Payments */}
            <div className="card-surface overflow-hidden">
              <div className="border-b border-slate-100 px-6 py-4 flex items-center justify-between">
                <h3 className="text-base font-bold font-display text-[#101D35]">Recent Customer Payments</h3>
                <Link to="/operator/payments" className="text-xs font-semibold text-[#2563EB] hover:underline">
                  View All & Export CSV →
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F3F6FB] text-slate-500 uppercase">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Txn Ref</th>
                      <th className="px-5 py-3 font-semibold">Customer</th>
                      <th className="px-5 py-3 font-semibold">Connection ID</th>
                      <th className="px-5 py-3 font-semibold">Method</th>
                      <th className="px-5 py-3 font-semibold">Amount</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(data.recentPayments || []).map((p) => (
                      <tr key={p.id}>
                        <td className="px-5 py-3 font-mono font-bold text-[#101D35]">{p.transaction_ref}</td>
                        <td className="px-5 py-3 font-semibold">{p.customer_name}</td>
                        <td className="px-5 py-3 font-mono text-slate-600">{p.connection_id}</td>
                        <td className="px-5 py-3 text-slate-600">{p.payment_method || 'Online'}</td>
                        <td className="px-5 py-3 font-bold text-[#101D35]">{formatInr(p.amount)}</td>
                        <td className="px-5 py-3"><StatusBadge status={p.status} /></td>
                        <td className="px-5 py-3 text-slate-500">{formatDateTime(p.paid_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )
      )}
    </DashboardLayout>
  );
}
