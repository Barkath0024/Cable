import { useEffect, useState } from 'react';
import { Search, Power } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import { ADMIN_NAV } from './adminNav';
import api from '../../api/client';

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/customers', { params: { search: search || undefined } });
      setCustomers(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const toggleUser = async (userId) => {
    await api.patch(`/admin/users/${userId}/toggle-active`);
    await loadCustomers();
  };

  return (
    <DashboardLayout
      title="Platform Customer Directory"
      subtitle="View all registered households across local cable operators"
      navItems={ADMIN_NAV}
    >
      <div className="card-surface p-4 mb-6 flex gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadCustomers()}
            placeholder="Search customer, Connection ID, or operator..."
            className="input-field pl-10"
          />
        </div>
        <button type="button" onClick={loadCustomers} className="btn-primary">
          Search
        </button>
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F3F6FB] text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Connection ID</th>
                  <th className="px-5 py-3.5 font-semibold">Customer</th>
                  <th className="px-5 py-3.5 font-semibold">Cable Operator</th>
                  <th className="px-5 py-3.5 font-semibold">Location</th>
                  <th className="px-5 py-3.5 font-semibold">Account Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono font-bold text-[#101D35]">{c.connection_id}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#101D35]">{c.full_name}</p>
                      <p className="text-[11px] text-slate-500">{c.email} · {c.mobile}</p>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#2563EB]">{c.operator_name || 'Unassigned'}</td>
                    <td className="px-5 py-3.5 text-slate-600">{c.area}, {c.city}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={c.is_active ? 'active' : 'suspended'} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => toggleUser(c.user_id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Power className="h-3.5 w-3.5" /> {c.is_active ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
