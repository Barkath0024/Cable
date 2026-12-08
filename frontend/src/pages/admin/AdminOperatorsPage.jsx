import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Ban, Sliders, AlertCircle } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { ADMIN_NAV } from './adminNav';
import api, { getApiError } from '../../api/client';
import { formatInr } from '../../utils/format';

export default function AdminOperatorsPage() {
  const [operators, setOperators] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [permTarget, setPermTarget] = useState(null);
  const [permForm, setPermForm] = useState({
    approvalStatus: 'approved',
    canManageChannels: true,
    canCreatePackages: true,
    canExportReports: true,
    ncfFee: 130,
  });
  const [saving, setSaving] = useState(false);

  const loadOperators = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/operators', { params: { status: statusFilter || undefined } });
      setOperators(res.data.data || []);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOperators();
  }, [statusFilter]);

  const quickApproval = async (opId, approvalStatus) => {
    setError('');
    try {
      await api.patch(`/admin/operators/${opId}`, { approvalStatus });
      await loadOperators();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const openPermissions = (op) => {
    setPermTarget(op);
    setPermForm({
      approvalStatus: op.approval_status,
      canManageChannels: Boolean(op.can_manage_channels),
      canCreatePackages: Boolean(op.can_create_packages),
      canExportReports: Boolean(op.can_export_reports),
      ncfFee: Number(op.ncf_fee || 130),
    });
  };

  const savePermissions = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/admin/operators/${permTarget.id}`, permForm);
      setPermTarget(null);
      await loadOperators();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Cable Operator Management"
      subtitle="Approve new operator registrations and configure operator permissions"
      navItems={ADMIN_NAV}
    >
      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" /> <span>{error}</span>
        </div>
      )}

      <div className="mb-6 flex justify-end">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field w-48">
          <option value="">All Operators</option>
          <option value="pending">Pending Approval</option>
          <option value="approved">Approved</option>
          <option value="suspended">Suspended</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading operators...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F3F6FB] text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Operator / Code</th>
                  <th className="px-5 py-3.5 font-semibold">Owner & Contact</th>
                  <th className="px-5 py-3.5 font-semibold">Area / City</th>
                  <th className="px-5 py-3.5 font-semibold">Customers</th>
                  <th className="px-5 py-3.5 font-semibold">Revenue</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {operators.map((op) => (
                  <tr key={op.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#101D35]">{op.company_name}</p>
                      <p className="font-mono text-[11px] text-slate-400">{op.operator_code}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#101D35]">{op.full_name}</p>
                      <p className="text-[11px] text-slate-500">{op.mobile} · {op.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{op.service_area}, {op.city}</td>
                    <td className="px-5 py-3.5 font-bold">{op.customer_count}</td>
                    <td className="px-5 py-3.5 font-bold text-[#10B981]">{formatInr(op.total_revenue)}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={op.approval_status} /></td>
                    <td className="px-5 py-3.5 text-right space-x-1.5">
                      {op.approval_status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => quickApproval(op.id, 'approved')}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#10B981] px-2.5 py-1.5 font-semibold text-white hover:bg-emerald-600"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => quickApproval(op.id, 'rejected')}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 font-semibold text-white hover:bg-rose-700"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </>
                      )}
                      {op.approval_status === 'approved' && (
                        <button
                          type="button"
                          onClick={() => quickApproval(op.id, 'suspended')}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          <Ban className="h-3.5 w-3.5" /> Suspend
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openPermissions(op)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Sliders className="h-3.5 w-3.5" /> Permissions
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(permTarget)}
        onClose={() => setPermTarget(null)}
        title={`Operator Permissions — ${permTarget?.company_name || ''}`}
      >
        <form onSubmit={savePermissions} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Approval Status</label>
              <select
                value={permForm.approvalStatus}
                onChange={(e) => setPermForm((f) => ({ ...f, approvalStatus: e.target.value }))}
                className="input-field"
              >
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="suspended">Suspended</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">NCF Fee (INR)</label>
              <input
                type="number"
                step="0.5"
                value={permForm.ncfFee}
                onChange={(e) => setPermForm((f) => ({ ...f, ncfFee: parseFloat(e.target.value) || 0 }))}
                className="input-field"
              />
            </div>
          </div>

          <div className="space-y-2 pt-1">
            {[
              ['canManageChannels', 'Allow managing TV channels & pricing'],
              ['canCreatePackages', 'Allow creating custom channel packages'],
              ['canExportReports', 'Allow exporting CSV financial reports'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2.5 rounded-xl border border-slate-200 p-3 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={permForm[key]}
                  onChange={(e) => setPermForm((f) => ({ ...f, [key]: e.target.checked }))}
                  className="rounded text-[#2563EB]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPermTarget(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Update Operator'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
