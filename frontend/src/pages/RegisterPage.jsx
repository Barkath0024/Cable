import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Tv, ArrowRight, AlertCircle, User, Building2 } from 'lucide-react';
import api, { getApiError } from '../api/client';
import { useAuth, getRoleHomeRoute } from '../context/AuthContext';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'operator' ? 'operator' : 'customer';
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState(initialRole);
  const [operators, setOperators] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    operatorId: '',
    stbNumber: '',
    addressLine: '',
    area: '',
    city: 'Chennai',
    pincode: '',
    companyName: '',
    serviceArea: '',
    gstNumber: '',
  });

  useEffect(() => {
    api
      .get('/auth/operators')
      .then((res) => {
        const list = res.data.data || [];
        setOperators(list);
        if (list.length > 0) {
          setForm((f) => ({ ...f, operatorId: String(list[0].id) }));
        }
      })
      .catch(() => {});
  }, []);

  const update = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = {
        ...form,
        role,
        operatorId: role === 'customer' ? parseInt(form.operatorId, 10) : undefined,
      };
      const profile = await register(payload);
      navigate(getRoleHomeRoute(profile.role));
    } catch (err) {
      setError(getApiError(err, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F6FB] py-10 px-4 sm:px-6 lg:px-8 flex flex-col justify-center">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto w-full max-w-xl"
      >
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#101D35] text-white">
            <Tv className="h-5 w-5 text-[#2563EB]" />
          </div>
          <span className="text-2xl font-extrabold font-display text-[#101D35]">
            Cable<span className="text-[#2563EB]">Connect</span>
          </span>
        </Link>

        <div className="card-surface p-6 sm:p-8">
          <h2 className="text-2xl font-bold font-display text-[#101D35]">Create your CableConnect account</h2>
          <p className="mt-1 text-sm text-slate-500">Choose your account type to get started</p>

          {/* Role Toggle */}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole('customer')}
              className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                role === 'customer'
                  ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <User className="h-4 w-4" /> Cable Customer
            </button>
            <button
              type="button"
              onClick={() => setRole('operator')}
              className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                role === 'operator'
                  ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Building2 className="h-4 w-4" /> Cable Operator
            </button>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => update('fullName', e.target.value)}
                  placeholder="Arjun Kumar"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
                <input
                  type="tel"
                  required
                  value={form.mobile}
                  onChange={(e) => update('mobile', e.target.value)}
                  placeholder="9840556677"
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => update('email', e.target.value)}
                  placeholder="you@example.com"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => update('password', e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="input-field"
                />
              </div>
            </div>

            {role === 'customer' ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Your Local Cable Operator
                  </label>
                  <select
                    required
                    value={form.operatorId}
                    onChange={(e) => update('operatorId', e.target.value)}
                    className="input-field"
                  >
                    {operators.length === 0 && <option value="">No approved operators available</option>}
                    {operators.map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.company_name} — {op.service_area}, {op.city} (NCF ₹{op.ncf_fee})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Set-Top Box Number (Optional)
                    </label>
                    <input
                      type="text"
                      value={form.stbNumber}
                      onChange={(e) => update('stbNumber', e.target.value)}
                      placeholder="Auto-assigned if blank"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Area / Locality</label>
                    <input
                      type="text"
                      required
                      value={form.area}
                      onChange={(e) => update('area', e.target.value)}
                      placeholder="Anna Nagar"
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Street Address</label>
                  <input
                    type="text"
                    required
                    value={form.addressLine}
                    onChange={(e) => update('addressLine', e.target.value)}
                    placeholder="Door No, Street Name"
                    className="input-field"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                    <input
                      type="text"
                      required
                      value={form.city}
                      onChange={(e) => update('city', e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Pincode</label>
                    <input
                      type="text"
                      required
                      value={form.pincode}
                      onChange={(e) => update('pincode', e.target.value)}
                      placeholder="600040"
                      className="input-field"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Cable Network Name</label>
                    <input
                      type="text"
                      required
                      value={form.companyName}
                      onChange={(e) => update('companyName', e.target.value)}
                      placeholder="Sri Murugan Cable Vision"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Service Area</label>
                    <input
                      type="text"
                      required
                      value={form.serviceArea}
                      onChange={(e) => update('serviceArea', e.target.value)}
                      placeholder="T. Nagar & Kodambakkam"
                      className="input-field"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                    <input
                      type="text"
                      required
                      value={form.city}
                      onChange={(e) => update('city', e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Pincode</label>
                    <input
                      type="text"
                      required
                      value={form.pincode}
                      onChange={(e) => update('pincode', e.target.value)}
                      placeholder="600017"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">GSTIN (Optional)</label>
                    <input
                      type="text"
                      value={form.gstNumber}
                      onChange={(e) => update('gstNumber', e.target.value)}
                      placeholder="33AAAC..."
                      className="input-field"
                    />
                  </div>
                </div>
                <p className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-800">
                  Note: New operator accounts require Super Admin approval before managing subscribers.
                </p>
              </>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? 'Creating account...' : 'Create Account'} <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#2563EB] hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
