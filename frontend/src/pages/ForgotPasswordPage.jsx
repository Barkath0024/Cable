import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Tv, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import api, { getApiError } from '../api/client';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(1);
  const [identifier, setIdentifier] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devCode, setDevCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { identifier });
      setMessage(res.data.message);
      if (res.data.devResetCode) setDevCode(res.data.devResetCode);
      setStep(2);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/reset-password', { identifier, resetCode, newPassword });
      setMessage(res.data.message);
      setStep(3);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F6FB] flex flex-col justify-center py-12 px-4 sm:px-6">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#101D35] text-white">
            <Tv className="h-5 w-5 text-[#2563EB]" />
          </div>
          <span className="text-2xl font-extrabold font-display text-[#101D35]">
            Cable<span className="text-[#2563EB]">Connect</span>
          </span>
        </Link>

        <div className="card-surface p-6 sm:p-8">
          <h2 className="text-xl font-bold font-display text-[#101D35]">Reset your password</h2>
          <p className="mt-1 text-xs text-slate-500">Recover access using your registered email or mobile</p>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" /> <span>{error}</span>
            </div>
          )}

          {step === 1 && (
            <form onSubmit={handleRequestCode} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email or Mobile</label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="customer@cableconnect.in"
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
                {loading ? 'Sending code...' : 'Send Reset Code'}
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleReset} className="mt-5 space-y-4">
              <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 text-xs text-blue-800">
                <p>{message}</p>
                {devCode && (
                  <p className="mt-1 font-mono font-bold">
                    Dev Mode Reset Code: <span className="underline">{devCode}</span>
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Verification Code</label>
                <input
                  type="text"
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="6-character code"
                  className="input-field font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}

          {step === 3 && (
            <div className="mt-5 space-y-4 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#10B981]" />
              <p className="text-sm font-semibold text-[#101D35]">{message}</p>
              <Link to="/login" className="btn-primary w-full">
                Proceed to Sign In
              </Link>
            </div>
          )}

          <div className="mt-6 text-center">
            <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#2563EB]">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
