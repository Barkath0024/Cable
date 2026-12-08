import { useEffect, useState } from 'react';
import { Search, Plus, Eye, Edit2, AlertCircle } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { OPERATOR_NAV } from './operatorNav';
import api, { getApiError } from '../../api/client';
import { formatDate, formatInr } from '../../utils/format';

export default function OperatorCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    stbNumber: '',
    addressLine: '',
    area: '',
    city: 'Chennai',
    pincode: '',
    connectionStatus: 'active',
  });

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/operator/customers', {
        params: { search: search || undefined, status: statusFilter || undefined },
      });
      setCustomers(res.data.data || []);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, [statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      fullName: '',
      email: '',
      mobile: '',
      password: '',
      stbNumber: '',
      addressLine: '',
      area: '',
      city: 'Chennai',
      pincode: '',
      connectionStatus: 'active',
    });
    setFormOpen(true);
  };

  const openEdit = (cust) => {
    setEditing(cust);
    setForm({
      fullName: cust.full_name,
      email: cust.email,
      mobile: cust.mobile,
      password: '',
      stbNumber: cust.stb_number,
      addressLine: cust.address_line,
      area: cust.area,
      city: cust.city,
      pincode: cust.pincode,
      connectionStatus: cust.connection_status,
    });
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/operator/customers/${editing.id}`, form);
      } else {
        await api.post('/operator/customers', form);
      }
      setFormOpen(false);
      await loadCustomers();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const openDetail = async (id) => {
    try {
      const res = await api.get(`/operator/customers/${id}`);
      setDetailData(res.data.data);
      setDetailOpen(true);
    } catch (err) {
      setError(getApiError(err));
    }
  };

  return (
    <DashboardLayout
      title="Customer Management"
      subtitle="Add subscribers, inspect selected channels, payment history & complaints"
      navItems={OPERATOR_NAV}
    >
      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" /> <span>{error}</span>
        </div>
      )}

      <div className="card-surface p-4 mb-6 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-1 gap-2.5">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadCustomers()}
              placeholder="Search name, mobile, Connection ID, STB..."
              className="input-field pl-10"
            />
          </div>
          <button type="button" onClick={loadCustomers} className="btn-secondary">
            Search
          </button>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field w-36"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        <button type="button" onClick={openAdd} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Customer
        </button>
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading customers...</div>
        ) : customers.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No customers found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F3F6FB] text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Connection / STB</th>
                  <th className="px-5 py-3.5 font-semibold">Customer</th>
                  <th className="px-5 py-3.5 font-semibold">Area</th>
                  <th className="px-5 py-3.5 font-semibold">Plan Amount</th>
                  <th className="px-5 py-3.5 font-semibold">Payment</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-mono font-bold text-[#101D35]">{c.connection_id}</p>
                      <p className="text-[11px] font-mono text-slate-400">{c.stb_number}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#101D35]">{c.full_name}</p>
                      <p className="text-[11px] text-slate-500">{c.mobile} · {c.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{c.area}, {c.city}</td>
                    <td className="px-5 py-3.5 font-bold text-[#101D35]">
                      {c.current_amount ? formatInr(c.current_amount) : '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      {c.payment_status ? <StatusBadge status={c.payment_status} /> : '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={c.connection_status} />
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-1.5">
                      <button
                        type="button"
                        onClick={() => openDetail(c.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-[#2563EB] hover:bg-blue-50"
                      >
                        <Eye className="h-3.5 w-3.5" /> View
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Edit2 className="h-3.5 w-3.5" /> Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Customer Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Customer' : 'Add New Customer'}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile</label>
              <input
                type="text"
                required
                value={form.mobile}
                onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>

          {!editing && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Password</label>
                <input
                  type="text"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="Default: Customer@123"
                  className="input-field"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Set-Top Box Number</label>
              <input
                type="text"
                value={form.stbNumber}
                onChange={(e) => setForm((f) => ({ ...f, stbNumber: e.target.value }))}
                placeholder="Auto-generated if blank"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Area / Locality</label>
              <input
                type="text"
                required
                value={form.area}
                onChange={(e) => setForm((f) => ({ ...f, area: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
            <input
              type="text"
              required
              value={form.addressLine}
              onChange={(e) => setForm((f) => ({ ...f, addressLine: e.target.value }))}
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pincode</label>
              <input
                type="text"
                required
                value={form.pincode}
                onChange={(e) => setForm((f) => ({ ...f, pincode: e.target.value }))}
                className="input-field"
              />
            </div>
            {editing && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={form.connectionStatus}
                  onChange={(e) => setForm((f) => ({ ...f, connectionStatus: e.target.value }))}
                  className="input-field"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Customer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Customer 360 Detail Modal */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detailData?.customer?.full_name || 'Customer Details'}
        subtitle={detailData?.customer ? `${detailData.customer.connection_id} · STB ${detailData.customer.stb_number}` : ''}
        maxWidth="max-w-2xl"
      >
        {detailData && (
          <div className="space-y-5 text-xs">
            <div className="rounded-xl bg-[#F3F6FB] p-4 grid grid-cols-2 gap-3">
              <div>
                <p className="text-slate-400 font-semibold">Address</p>
                <p className="text-[#101D35] font-medium mt-0.5">
                  {detailData.customer.address_line}, {detailData.customer.area}, {detailData.customer.city} -{' '}
                  {detailData.customer.pincode}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-semibold">Contact</p>
                <p className="text-[#101D35] font-medium mt-0.5">
                  {detailData.customer.mobile} · {detailData.customer.email}
                </p>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-sm text-[#101D35] mb-2">Latest Selected Channels</h4>
              {detailData.subscriptions?.[0]?.channels?.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {detailData.subscriptions[0].channels.map((ch) => (
                    <span
                      key={ch.channel_number}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700"
                    >
                      #{ch.channel_number} {ch.name} ({ch.quality})
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500">No channels selected yet.</p>
              )}
            </div>

            <div>
              <h4 className="font-bold text-sm text-[#101D35] mb-2">Payment History</h4>
              {detailData.payments?.length ? (
                <div className="space-y-1.5">
                  {detailData.payments.map((p) => (
                    <div key={p.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5">
                      <span className="font-mono font-bold">{p.transaction_ref}</span>
                      <span>{formatDate(p.paid_at || p.created_at)}</span>
                      <span className="font-bold">{formatInr(p.amount)}</span>
                      <StatusBadge status={p.status} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500">No payments yet.</p>
              )}
            </div>

            <div>
              <h4 className="font-bold text-sm text-[#101D35] mb-2">Complaints</h4>
              {detailData.complaints?.length ? (
                <div className="space-y-1.5">
                  {detailData.complaints.map((c) => (
                    <div key={c.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-2.5">
                      <span className="font-mono font-bold text-[#2563EB]">{c.tracking_id}</span>
                      <span className="truncate mx-2">{c.subject}</span>
                      <StatusBadge status={c.status} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500">No complaints recorded.</p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
