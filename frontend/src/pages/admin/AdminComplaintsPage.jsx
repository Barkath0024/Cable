import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import { ADMIN_NAV } from './adminNav';
import api from '../../api/client';
import { formatDateTime } from '../../utils/format';

export default function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadComplaints = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/complaints', {
        params: { status: status || undefined, search: search || undefined },
      });
      setComplaints(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComplaints();
  }, [status]);

  return (
    <DashboardLayout
      title="Platform Complaints Monitor"
      subtitle="Audit SLA and resolution speed across all cable operators"
      navItems={ADMIN_NAV}
    >
      <div className="card-surface p-4 mb-6 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-1 gap-2.5">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadComplaints()}
              placeholder="Search Ticket ID, Customer, Operator..."
              className="input-field pl-10"
            />
          </div>
          <button type="button" onClick={loadComplaints} className="btn-primary">
            Search
          </button>
        </div>

        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field w-44">
          <option value="">All Statuses</option>
          <option value="Submitted">Submitted</option>
          <option value="Assigned">Assigned</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
          <option value="Closed">Closed</option>
        </select>
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading complaints...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F3F6FB] text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Ticket ID</th>
                  <th className="px-5 py-3.5 font-semibold">Subject & Category</th>
                  <th className="px-5 py-3.5 font-semibold">Customer</th>
                  <th className="px-5 py-3.5 font-semibold">Operator</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {complaints.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono font-bold text-[#2563EB]">{c.tracking_id}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#101D35]">{c.subject}</p>
                      <p className="text-[11px] text-slate-500">{c.category}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold">{c.customer_name}</p>
                      <p className="font-mono text-[11px] text-slate-400">{c.connection_id}</p>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#101D35]">{c.operator_name}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={c.status} /></td>
                    <td className="px-5 py-3.5 text-slate-500">{formatDateTime(c.created_at)}</td>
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
