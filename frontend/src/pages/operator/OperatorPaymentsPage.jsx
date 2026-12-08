import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, Search, AlertCircle } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import { OPERATOR_NAV } from './operatorNav';
import api, { downloadAuthenticatedFile, getApiError } from '../../api/client';
import { formatDateTime, formatInr } from '../../utils/format';

export default function OperatorPaymentsPage() {
  const [tab, setTab] = useState('transactions');
  const [transactions, setTransactions] = useState([]);
  const [pendingSubscriptions, setPendingSubscriptions] = useState([]);
  const [filters, setFilters] = useState({ search: '', status: '', fromDate: '', toDate: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPayments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/operator/payments', {
        params: {
          search: filters.search || undefined,
          status: filters.status || undefined,
          fromDate: filters.fromDate || undefined,
          toDate: filters.toDate || undefined,
        },
      });
      setTransactions(res.data.data.transactions || []);
      setPendingSubscriptions(res.data.data.pendingSubscriptions || []);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const handleExportCsv = async () => {
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.search) params.set('search', filters.search);
      if (filters.status) params.set('status', filters.status);
      if (filters.fromDate) params.set('fromDate', filters.fromDate);
      if (filters.toDate) params.set('toDate', filters.toDate);
      await downloadAuthenticatedFile(
        `/operator/payments/export?${params.toString()}`,
        'CableConnect-Payments-Report.csv'
      );
    } catch (err) {
      setError(getApiError(err, 'CSV export failed or disabled'));
    }
  };

  return (
    <DashboardLayout
      title="Payments & Financial Reports"
      subtitle="Track verified payments, pending bills, and export CSV reports"
      navItems={OPERATOR_NAV}
    >
      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" /> <span>{error}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="card-surface p-4 mb-6 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              placeholder="Search customer, Connection ID, Txn..."
              className="input-field pl-10"
            />
          </div>
          <select
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            className="input-field"
          >
            <option value="">All Statuses</option>
            <option value="paid">Paid</option>
            <option value="created">Created (Unpaid)</option>
            <option value="failed">Failed</option>
          </select>
          <input
            type="date"
            value={filters.fromDate}
            onChange={(e) => setFilters((f) => ({ ...f, fromDate: e.target.value }))}
            className="input-field"
          />
          <input
            type="date"
            value={filters.toDate}
            onChange={(e) => setFilters((f) => ({ ...f, toDate: e.target.value }))}
            className="input-field"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="inline-flex rounded-xl bg-[#F3F6FB] p-1">
            <button
              type="button"
              onClick={() => setTab('transactions')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                tab === 'transactions' ? 'bg-white text-[#101D35] shadow-sm' : 'text-slate-600'
              }`}
            >
              All Transactions ({transactions.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('pending')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                tab === 'pending' ? 'bg-white text-[#101D35] shadow-sm' : 'text-slate-600'
              }`}
            >
              Pending Payments ({pendingSubscriptions.length})
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button type="button" onClick={loadPayments} className="btn-primary py-2">
              Apply Filters
            </button>
            <button type="button" onClick={handleExportCsv} className="btn-navy py-2">
              <FileSpreadsheet className="h-4 w-4" /> Export CSV
            </button>
          </div>
        </div>
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading payment records...</div>
        ) : tab === 'transactions' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F3F6FB] text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Transaction Ref</th>
                  <th className="px-5 py-3.5 font-semibold">Customer</th>
                  <th className="px-5 py-3.5 font-semibold">Connection ID</th>
                  <th className="px-5 py-3.5 font-semibold">Amount</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold">Paid Date</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono font-bold text-[#101D35]">{t.transaction_ref}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#101D35]">{t.customer_name}</p>
                      <p className="text-[11px] text-slate-400">{t.customer_mobile}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-600">{t.connection_id}</td>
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
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F3F6FB] text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Connection ID</th>
                  <th className="px-5 py-3.5 font-semibold">Customer</th>
                  <th className="px-5 py-3.5 font-semibold">STB Number</th>
                  <th className="px-5 py-3.5 font-semibold">Due Amount</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingSubscriptions.map((ps) => (
                  <tr key={ps.subscription_id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono font-bold text-[#101D35]">{ps.connection_id}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#101D35]">{ps.customer_name}</p>
                      <p className="text-[11px] text-slate-400">{ps.customer_mobile}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-600">{ps.stb_number}</td>
                    <td className="px-5 py-3.5 font-bold text-rose-600">{formatInr(ps.total_amount)}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={ps.payment_status} /></td>
                    <td className="px-5 py-3.5 text-slate-500">{formatDateTime(ps.created_at)}</td>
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
