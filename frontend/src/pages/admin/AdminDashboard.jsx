import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Users, IndianRupee, MessageSquareWarning, ArrowRight, ShieldCheck } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar } from 'recharts';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import { ADMIN_NAV } from './adminNav';
import api from '../../api/client';
import { formatInr } from '../../utils/format';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats || {};
  const navWithBadges = ADMIN_NAV.map((item) =>
    item.to === '/admin/operators' ? { ...item, badge: stats.pendingOperators || 0 } : item
  );

  return (
    <DashboardLayout
      title="Super Admin Console"
      subtitle="Platform-wide analytics, operator approvals, revenue monitoring & governance"
      navItems={navWithBadges}
    >
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card-surface h-28 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {stats.pendingOperators > 0 && (
            <div className="rounded-2xl bg-[#101D35] text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="h-6 w-6 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold">{stats.pendingOperators} Operator Registration(s) Pending Approval</p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Review KYC/GST details and approve local cable operators to start onboarding customers.
                  </p>
                </div>
              </div>
              <Link to="/admin/operators" className="btn-primary shrink-0">
                Review Operators <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <StatCard
              title="Cable Operators"
              value={stats.totalOperators}
              subtitle={`${stats.approvedOperators} Approved · ${stats.pendingOperators} Pending`}
              icon={Building2}
              accent="navy"
            />
            <StatCard
              title="Total Customers"
              value={stats.totalCustomers}
              subtitle={`${stats.activeCustomers} Active Connections`}
              icon={Users}
              accent="blue"
            />
            <StatCard
              title="Platform Revenue"
              value={stats.totalRevenue}
              isCurrency
              subtitle={`${stats.paidTransactions} Verified Transactions`}
              icon={IndianRupee}
              accent="green"
            />
            <StatCard
              title="Platform Complaints"
              value={stats.totalComplaints}
              subtitle={`${stats.openComplaints} Currently Open`}
              icon={MessageSquareWarning}
              accent="amber"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 card-surface p-5 sm:p-6">
              <h3 className="text-base font-bold font-display text-[#101D35]">Platform Revenue Growth</h3>
              <p className="text-xs text-slate-500 mb-4">Aggregate verified online transactions</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data?.revenueSeries || []}>
                    <defs>
                      <linearGradient id="adminRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="monthLabel" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => formatInr(v)} />
                    <Area type="monotone" dataKey="revenue" stroke="#10B981" strokeWidth={2.5} fill="url(#adminRev)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 card-surface p-5 sm:p-6">
              <h3 className="text-base font-bold font-display text-[#101D35]">Revenue by Operator</h3>
              <p className="text-xs text-slate-500 mb-4">Top cable networks on CableConnect</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.operatorRevenue || []} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="company_name" type="category" width={135} tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(v) => formatInr(v)} />
                    <Bar dataKey="revenue" fill="#2563EB" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
