import { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, CreditCard, Smartphone, Landmark, CheckCircle2, Download, AlertCircle } from 'lucide-react';
import Modal from '../common/Modal';
import api, { downloadAuthenticatedFile, getApiError } from '../../api/client';
import { formatInr } from '../../utils/format';

export default function PaymentCheckoutModal({ open, onClose, orderData, summary, onSuccess }) {
  const [method, setMethod] = useState('UPI (GPay / PhonePe)');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [verifiedPayment, setVerifiedPayment] = useState(null);

  const handlePayNow = async () => {
    if (!orderData) return;
    setError('');
    setProcessing(true);

    try {
      if (orderData.gatewayMode === 'razorpay_live_test' && window.Razorpay) {
        const options = {
          key: orderData.razorpayKeyId,
          amount: orderData.amountPaise,
          currency: orderData.currency,
          name: 'CableConnect',
          description: `Cable Subscription (${orderData.transactionRef})`,
          order_id: orderData.orderId,
          prefill: orderData.customerPrefill,
          theme: { color: '#2563EB' },
          handler: async (response) => {
            try {
              const verifyRes = await api.post('/payments/verify', {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                paymentMethod: 'Razorpay Checkout',
              });
              setVerifiedPayment(verifyRes.data.data);
              onSuccess?.(verifyRes.data.data);
            } catch (verErr) {
              setError(getApiError(verErr, 'Signature verification failed'));
            } finally {
              setProcessing(false);
            }
          },
          modal: {
            ondismiss: () => setProcessing(false),
          },
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
        return;
      }

      // Sandbox Test Mode: request backend HMAC-signed payload, then run standard /payments/verify
      const simRes = await api.post('/payments/sandbox-simulate', {
        orderId: orderData.orderId,
        outcome: 'success',
      });
      const simPayload = simRes.data.data;

      const verifyRes = await api.post('/payments/verify', {
        razorpay_order_id: simPayload.razorpay_order_id,
        razorpay_payment_id: simPayload.razorpay_payment_id,
        razorpay_signature: simPayload.razorpay_signature,
        paymentMethod: method,
      });

      setVerifiedPayment(verifyRes.data.data);
      onSuccess?.(verifyRes.data.data);
    } catch (err) {
      setError(getApiError(err, 'Payment processing failed'));
    } finally {
      setProcessing(false);
    }
  };

  const handleSimulateFailure = async () => {
    setError('Simulated bank decline: Payment was not charged. You can retry safely.');
  };

  const handleDownloadReceipt = async () => {
    if (!verifiedPayment?.paymentId) return;
    await downloadAuthenticatedFile(
      `/payments/${verifiedPayment.paymentId}/receipt`,
      `CableConnect-Receipt-${verifiedPayment.receiptNumber}.pdf`
    );
  };

  const handleClose = () => {
    setVerifiedPayment(null);
    setError('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={verifiedPayment ? 'Payment Verified' : 'Complete Online Payment'}
      subtitle={verifiedPayment ? 'Transaction recorded in MySQL & receipt generated' : `Order ${orderData?.orderId || ''}`}
    >
      {verifiedPayment ? (
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center space-y-4 py-2"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-[#10B981]"
          >
            <CheckCircle2 className="h-9 w-9" />
          </motion.div>

          <div>
            <p className="text-2xl font-extrabold font-display text-[#101D35]">{formatInr(verifiedPayment.amount)}</p>
            <p className="text-xs font-medium text-slate-500 mt-1">
              Txn: <span className="font-mono text-slate-700">{verifiedPayment.transactionRef}</span> · Receipt:{' '}
              <span className="font-mono text-slate-700">{verifiedPayment.receiptNumber}</span>
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-left text-xs text-amber-800">
            <p className="font-bold">Next Step: Operator Set-Top Box Activation</p>
            <p className="mt-1">
              Your payment is verified! Your operator has received CAS Ref{' '}
              <span className="font-mono font-bold">{verifiedPayment.casReferenceId}</span> to confirm and push channels
              to your Set-Top Box.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button type="button" onClick={handleDownloadReceipt} className="btn-success flex-1">
              <Download className="h-4 w-4" /> Download PDF Receipt
            </button>
            <button type="button" onClick={handleClose} className="btn-secondary flex-1">
              Done
            </button>
          </div>
        </motion.div>
      ) : (
        <div className="space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {summary && (
            <div className="rounded-xl bg-[#F3F6FB] p-4 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Selected Channels / Pack ({summary.channelCount} channels)</span>
                <span className="font-semibold text-[#101D35]">
                  {formatInr((summary.packageSubtotal || 0) + (summary.channelsSubtotal || 0))}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Network Capacity Fee (NCF)</span>
                <span className="font-semibold text-[#101D35]">{formatInr(summary.ncfFee)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST ({summary.taxPercent}%)</span>
                <span className="font-semibold text-[#101D35]">{formatInr(summary.taxAmount)}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-bold text-[#101D35]">
                <span>Total Payable</span>
                <span className="text-[#2563EB]">{formatInr(orderData?.amount || summary.totalAmount)}</span>
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">Select Payment Method (Razorpay Test Mode)</p>
            <div className="grid grid-cols-1 gap-2">
              {[
                { label: 'UPI (GPay / PhonePe)', icon: Smartphone },
                { label: 'Debit / Credit Card', icon: CreditCard },
                { label: 'Netbanking', icon: Landmark },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = method === opt.label;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setMethod(opt.label)}
                    className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                      active ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-emerald-50/70 border border-emerald-200 px-3 py-2 text-[11px] text-emerald-800">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981]" />
            <span>
              {orderData?.gatewayMode === 'razorpay_live_test'
                ? 'Razorpay Live Test Keys active. Backend verifies HMAC-SHA256 signatures.'
                : 'Razorpay Sandbox Test Simulator active. Cryptographic HMAC-SHA256 signature verified on backend.'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button type="button" onClick={handlePayNow} disabled={processing} className="btn-primary flex-1 py-3">
              {processing ? 'Verifying Payment...' : `Pay ${formatInr(orderData?.amount || 0)} Securely`}
            </button>
            {orderData?.gatewayMode !== 'razorpay_live_test' && (
              <button
                type="button"
                onClick={handleSimulateFailure}
                disabled={processing}
                className="btn-secondary text-xs"
              >
                Test Failure
              </button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
