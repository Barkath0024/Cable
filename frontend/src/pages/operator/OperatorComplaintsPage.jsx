import { useEffect, useState } from 'react';
import { Search, Wrench, MessageSquare, Image as ImageIcon, AlertCircle } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { OPERATOR_NAV } from './operatorNav';
import api, { ASSET_BASE_URL, getApiError } from '../../api/client';
import { formatDateTime } from '../../utils/format';

const STATUSES = ['Submitted', 'Assigned', 'In Progress', 'Resolved', 'Closed'];

export default function OperatorComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Assign technician modal
  const [assignTarget, setAssignTarget] = useState(null);
  const [techForm, setTechForm] = useState({
    technicianName: '',
    technicianPhone: '',
    visitScheduledAt: '',
    assignmentNotes: '',
  });

  // Update status modal
  const [updateTarget, setUpdateTarget] = useState(null);
  const [statusForm, setStatusForm] = useState({
    status: 'In Progress',
    operatorReply: '',
    resolutionNotes: '',
  });
  const [saving, setSaving] = useState(false);

  const loadComplaints = async () => {
    setLoading(true);
    try {
      const res = await api.get('/complaints/operator', {
        params: { status: statusFilter || undefined, search: search || undefined },
      });
      setComplaints(res.data.data || []);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComplaints();
  }, [statusFilter]);

  const handleAssignTech = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post(`/complaints/${assignTarget.id}/assign`, techForm);
      setAssignTarget(null);
      setTechForm({ technicianName: '', technicianPhone: '', visitScheduledAt: '', assignmentNotes: '' });
      await loadComplaints();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.patch(`/complaints/${updateTarget.id}/status`, statusForm);
      setUpdateTarget(null);
      await loadComplaints();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Complaint Management"
      subtitle="Assign field technicians, reply to customers, and resolve service tickets"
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
              onKeyDown={(e) => e.key === 'Enter' && loadComplaints()}
              placeholder="Search Ticket ID, Customer, Connection ID..."
              className="input-field pl-10"
            />
          </div>
          <button type="button" onClick={loadComplaints} className="btn-secondary">
            Search
          </button>
        </div>

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field sm:w-48">
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="h-48 rounded-2xl bg-white animate-pulse" />
      ) : complaints.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-slate-500">No complaints match your criteria.</div>
      ) : (
        <div className="space-y-4">
          {complaints.map((cmp) => (
            <div key={cmp.id} className="card-surface p-5 space-y-3">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#2563EB] bg-blue-50 px-2.5 py-0.5 rounded-full">
                      {cmp.tracking_id}
                    </span>
                    <StatusBadge status={cmp.status} />
                    <span className="text-xs font-semibold text-slate-500">{cmp.category}</span>
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-[#101D35]">{cmp.subject}</h3>
                  <p className="text-xs text-slate-500">
                    {cmp.customer_name} ({cmp.connection_id} · {cmp.customer_mobile}) · {cmp.area} ·{' '}
                    {formatDateTime(cmp.created_at)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setAssignTarget(cmp)}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    <Wrench className="h-3.5 w-3.5" /> Assign Technician
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUpdateTarget(cmp);
                      setStatusForm({
                        status: cmp.status,
                        operatorReply: cmp.operator_reply || '',
                        resolutionNotes: cmp.resolution_notes || '',
                      });
                    }}
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    <MessageSquare className="h-3.5 w-3.5" /> Update & Reply
                  </button>
                </div>
              </div>

              <p className="text-sm text-slate-700">{cmp.description}</p>

              {cmp.attachments?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {cmp.attachments.map((att) => (
                    <a
                      key={att.id}
                      href={`${ASSET_BASE_URL}${att.file_path}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-[#2563EB] hover:bg-blue-50"
                    >
                      <ImageIcon className="h-3.5 w-3.5" /> {att.file_name}
                    </a>
                  ))}
                </div>
              )}

              {cmp.assignments?.length > 0 && (
                <div className="rounded-xl bg-indigo-50/60 border border-indigo-100 p-3 text-xs text-indigo-900">
                  <strong>Assigned Technician:</strong> {cmp.assignments[0].technician_name} (
                  {cmp.assignments[0].technician_phone})
                  {cmp.assignments[0].assignment_notes ? ` — ${cmp.assignments[0].assignment_notes}` : ''}
                </div>
              )}

              {cmp.operator_reply && (
                <div className="rounded-xl bg-[#F3F6FB] border border-slate-200 p-3 text-xs text-slate-700">
                  <strong>Your Reply:</strong> {cmp.operator_reply}
                  {cmp.resolution_notes && <p className="mt-1 text-slate-500">Resolution: {cmp.resolution_notes}</p>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Assign Technician Modal */}
      <Modal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={`Assign Technician — ${assignTarget?.tracking_id || ''}`}
      >
        <form onSubmit={handleAssignTech} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Technician Name</label>
            <input
              type="text"
              required
              value={techForm.technicianName}
              onChange={(e) => setTechForm((f) => ({ ...f, technicianName: e.target.value }))}
              placeholder="e.g., Ramesh Velu"
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Technician Phone</label>
              <input
                type="text"
                required
                value={techForm.technicianPhone}
                onChange={(e) => setTechForm((f) => ({ ...f, technicianPhone: e.target.value }))}
                placeholder="9840991122"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Visit Date & Time</label>
              <input
                type="datetime-local"
                value={techForm.visitScheduledAt}
                onChange={(e) => setTechForm((f) => ({ ...f, visitScheduledAt: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Dispatch Notes</label>
            <textarea
              rows={2}
              value={techForm.assignmentNotes}
              onChange={(e) => setTechForm((f) => ({ ...f, assignmentNotes: e.target.value }))}
              placeholder="Carry optical power meter / replacement LNB..."
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAssignTarget(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Assigning...' : 'Assign & Notify Customer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Update Status & Reply Modal */}
      <Modal
        open={Boolean(updateTarget)}
        onClose={() => setUpdateTarget(null)}
        title={`Update Ticket — ${updateTarget?.tracking_id || ''}`}
      >
        <form onSubmit={handleUpdateStatus} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Complaint Status</label>
            <select
              value={statusForm.status}
              onChange={(e) => setStatusForm((f) => ({ ...f, status: e.target.value }))}
              className="input-field"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reply to Customer</label>
            <textarea
              rows={2}
              value={statusForm.operatorReply}
              onChange={(e) => setStatusForm((f) => ({ ...f, operatorReply: e.target.value }))}
              placeholder="Visible to the customer in their complaint tracker..."
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Resolution Notes</label>
            <textarea
              rows={2}
              value={statusForm.resolutionNotes}
              onChange={(e) => setStatusForm((f) => ({ ...f, resolutionNotes: e.target.value }))}
              placeholder="Internal technical root cause & fix..."
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setUpdateTarget(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Updating...' : 'Save & Notify Customer'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
