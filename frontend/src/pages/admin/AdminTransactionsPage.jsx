import { useEffect, useState } from 'react';
import { Search, Download } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import { ADMIN_NAV } from './adminNav';
import api, { downloadAuthenticatedFile } from '../../api/client';
import { formatDateTime, formatInr } from '../../utils/format';

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const loadTx = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/transactions', {
        params: { search: search || undefined, status: status || undefined },
      });
      setTransactions(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTx();
  }, [status]);

  return (
    <DashboardLayout
      title="Platform Transactions"
      subtitle="Monitor every payment across all CableConnect operators"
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
              onKeyDown={(e) => e.key === 'Enter' && loadTx()}
              placeholder="Search Txn Ref, Customer, Operator..."
              className="input-field pl-10"
            />
          </div>
          <button type="button" onClick={loadTx} className="btn-primary">
            Search
          </button>
        </div>

        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field w-44">
          <option value="">All Statuses</option>
          <option value="paid">Paid</option>
          <option value="created">Created</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading transactions...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F3F6FB] text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Txn Ref</th>
                  <th className="px-5 py-3.5 font-semibold">Customer</th>
                  <th className="px-5 py-3.5 font-semibold">Operator</th>
                  <th className="px-5 py-3.5 font-semibold">Amount</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold">Date</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono font-bold text-[#101D35]">{t.transaction_ref}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#101D35]">{t.customer_name}</p>
                      <p className="font-mono text-[11px] text-slate-400">{t.connection_id}</p>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#2563EB]">{t.operator_name}</td>
                    <td className="px-5 py-3.5 font-bold text-[#101D35]">{formatInr(t.amount)}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={t.status} /></td>
                    <td className="px-5 py-3.5 text-slate-500">{formatDateTime(t.paid_at || t.created_at)}</td>
                    <td className="px-5 py-3.5 text-right">
                      {t.status === 'paid' ? (
                        <button
                          type="button"
                          onClick={() =>
                            downloadAuthenticatedFile(
                              `/payments/${t.id}/receipt`,
                              `CableConnect-Receipt-${t.receipt_number || t.transaction_ref}.pdf`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-[#2563EB] hover:bg-blue-50"
                        >
                          <Download className="h-3.5 w-3.5" /> PDF
                        </button>
                      ) : (
                        '—'
                      )}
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
