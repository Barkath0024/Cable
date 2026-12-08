import { useEffect, useState } from 'react';
import { CreditCard, Download, ArrowRight, AlertCircle } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import PaymentCheckoutModal from '../../components/customer/PaymentCheckoutModal';
import { CUSTOMER_NAV } from './customerNav';
import api, { downloadAuthenticatedFile, getApiError } from '../../api/client';
import { formatDate, formatDateTime, formatInr } from '../../utils/format';

export default function CustomerPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderData, setOrderData] = useState(null);
  const [activeSummary, setActiveSummary] = useState(null);

  const loadData = async () => {
    try {
      const [payRes, subRes] = await Promise.all([api.get('/payments/my'), api.get('/subscriptions/my')]);
      setPayments(payRes.data.data || []);
      setSubscriptions(subRes.data.data || []);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const pendingSub = subscriptions.find((s) => s.payment_status !== 'paid');

  const handlePayPending = async (sub) => {
    setError('');
    try {
      const orderRes = await api.post('/payments/create-order', { subscriptionId: sub.id });
      setOrderData(orderRes.data.data);
      setActiveSummary({
        channelCount: sub.channels?.length || 0,
        packageSubtotal: Number(sub.package_subtotal),
        channelsSubtotal: Number(sub.channels_subtotal),
        ncfFee: Number(sub.ncf_fee),
        taxPercent: Number(sub.tax_percent),
        taxAmount: Number(sub.tax_amount),
        totalAmount: Number(sub.total_amount),
      });
      setCheckoutOpen(true);
    } catch (err) {
      setError(getApiError(err));
    }
  };

  return (
    <DashboardLayout
      title="Payments & Digital Receipts"
      subtitle="Pay online anytime and download GST-verified PDF receipts"
      navItems={CUSTOMER_NAV}
    >
      {error && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" /> <span>{error}</span>
        </div>
      )}

      <div className="space-y-6">
        {pendingSub && (
          <div className="card-surface p-5 border-l-4 border-l-[#2563EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">Pending Payment</span>
              <h2 className="mt-1 text-lg font-bold font-display text-[#101D35]">
                {pendingSub.package_name || 'Custom Channel Plan'} — {formatInr(pendingSub.total_amount)}
              </h2>
              <p className="text-xs text-slate-500">
                {pendingSub.channels?.length || 0} channels selected · Includes NCF ({formatInr(pendingSub.ncf_fee)}) +{' '}
                {pendingSub.tax_percent}% GST
              </p>
            </div>
            <button type="button" onClick={() => handlePayPending(pendingSub)} className="btn-primary shrink-0">
              <CreditCard className="h-4 w-4" /> Pay Online Now <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="card-surface overflow-hidden">
          <div className="border-b border-slate-100 px-6 py-4 flex items-center justify-between">
            <h3 className="text-base font-bold font-display text-[#101D35]">Transaction History</h3>
            <span className="text-xs text-slate-500">{payments.length} records</span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading transactions...</div>
          ) : payments.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">No payments yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F3F6FB] text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Transaction ID</th>
                    <th className="px-5 py-3.5 font-semibold">Receipt No</th>
                    <th className="px-5 py-3.5 font-semibold">Paid Date</th>
                    <th className="px-5 py-3.5 font-semibold">Method</th>
                    <th className="px-5 py-3.5 font-semibold">Amount</th>
                    <th className="px-5 py-3.5 font-semibold">Payment</th>
                    <th className="px-5 py-3.5 font-semibold">STB Activation</th>
                    <th className="px-5 py-3.5 font-semibold text-right">PDF Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono font-bold text-[#101D35]">{p.transaction_ref}</td>
                      <td className="px-5 py-3.5 font-mono text-slate-600">{p.receipt_number || '—'}</td>
                      <td className="px-5 py-3.5 text-slate-600">{formatDateTime(p.paid_at || p.created_at)}</td>
                      <td className="px-5 py-3.5 text-slate-600">{p.payment_method || 'Online'}</td>
                      <td className="px-5 py-3.5 font-bold text-[#101D35]">{formatInr(p.amount)}</td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={p.activation_status} />
                        {p.validity_end && (
                          <p className="mt-0.5 text-[10px] text-slate-400">Valid till {formatDate(p.validity_end)}</p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {p.status === 'paid' ? (
                          <button
                            type="button"
                            onClick={() =>
                              downloadAuthenticatedFile(
                                `/payments/${p.id}/receipt`,
                                `CableConnect-Receipt-${p.receipt_number || p.transaction_ref}.pdf`
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-[#2563EB] hover:bg-blue-50 transition"
                          >
                            <Download className="h-3.5 w-3.5" /> PDF
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <PaymentCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        orderData={orderData}
        summary={activeSummary}
        onSuccess={loadData}
      />
    </DashboardLayout>
  );
}
