import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Upload, MessageSquareWarning, Wrench, Image as ImageIcon, AlertCircle } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { CUSTOMER_NAV } from './customerNav';
import api, { ASSET_BASE_URL, getApiError } from '../../api/client';
import { formatDateTime } from '../../utils/format';

const CATEGORIES = [
  'No Signal',
  'Channels Not Working',
  'Selected Channel Missing',
  'Poor Picture Quality',
  'Set-top Box Problem',
  'Payment Issue',
  'Other Technical Issues',
];

const STATUS_FLOW = ['Submitted', 'Assigned', 'In Progress', 'Resolved', 'Closed'];

export default function CustomerComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    category: CATEGORIES[0],
    subject: '',
    description: '',
    priority: 'medium',
  });
  const [files, setFiles] = useState([]);

  const loadComplaints = async () => {
    try {
      const res = await api.get('/complaints/my');
      setComplaints(res.data.data || []);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComplaints();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('category', form.category);
      fd.append('subject', form.subject);
      fd.append('description', form.description);
      fd.append('priority', form.priority);
      for (const file of files) {
        fd.append('attachments', file);
      }

      await api.post('/complaints', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setForm({ category: CATEGORIES[0], subject: '', description: '', priority: 'medium' });
      setFiles([]);
      setModalOpen(false);
      await loadComplaints();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Complaints & Support Tickets"
      subtitle="Submit technical issues with photos and track operator resolution in real time"
      navItems={CUSTOMER_NAV}
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-slate-600">
          Every complaint automatically routes to your assigned local cable operator.
        </p>
        <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Raise New Complaint
        </button>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" /> <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="h-48 rounded-2xl bg-white animate-pulse" />
      ) : complaints.length === 0 ? (
        <div className="card-surface p-12 text-center">
          <MessageSquareWarning className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-600">No complaints submitted yet</p>
          <button type="button" onClick={() => setModalOpen(true)} className="btn-primary mt-4">
            Submit a Complaint
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {complaints.map((cmp) => {
            const stepIndex = Math.max(0, STATUS_FLOW.indexOf(cmp.status));
            const progressPct = ((stepIndex + 1) / STATUS_FLOW.length) * 100;
            const latestAssign = cmp.assignments?.[0];

            return (
              <div key={cmp.id} className="card-surface p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#2563EB] bg-blue-50 px-2.5 py-0.5 rounded-full">
                        {cmp.tracking_id}
                      </span>
                      <StatusBadge status={cmp.status} />
                      <span className="text-xs font-semibold text-slate-500 uppercase">{cmp.priority} priority</span>
                    </div>
                    <h3 className="mt-2 text-base font-bold font-display text-[#101D35]">{cmp.subject}</h3>
                    <p className="text-xs text-slate-500">
                      Category: {cmp.category} · Submitted {formatDateTime(cmp.created_at)}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{cmp.description}</p>

                {/* Animated Progress Bar */}
                <div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${progressPct}%` }}
                      transition={{ duration: 0.5 }}
                      className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#10B981]"
                    />
                  </div>
                  <div className="mt-2 flex justify-between text-[10px] font-semibold text-slate-400">
                    {STATUS_FLOW.map((st, idx) => (
                      <span key={st} className={idx <= stepIndex ? 'text-[#101D35] font-bold' : ''}>
                        {st}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Attachments */}
                {cmp.attachments?.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {cmp.attachments.map((att) => (
                      <a
                        key={att.id}
                        href={`${ASSET_BASE_URL}${att.file_path}`}
                        target="_blank"
                        rel="noreferrer"
                        className="group flex items-center gap-2 rounded-xl border border-slate-200 p-2 hover:border-[#2563EB] transition"
                      >
                        <ImageIcon className="h-4 w-4 text-[#2563EB]" />
                        <span className="text-xs font-medium text-slate-700 group-hover:text-[#2563EB]">
                          {att.file_name}
                        </span>
                      </a>
                    ))}
                  </div>
                )}

                {/* Technician Assignment & Operator Reply */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {latestAssign && (
                    <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5 text-xs">
                      <p className="font-bold text-indigo-900 flex items-center gap-1.5">
                        <Wrench className="h-3.5 w-3.5" /> Assigned Technician
                      </p>
                      <p className="mt-1 text-indigo-800">
                        {latestAssign.technician_name} · {latestAssign.technician_phone}
                      </p>
                      {latestAssign.assignment_notes && (
                        <p className="mt-0.5 text-indigo-700">{latestAssign.assignment_notes}</p>
                      )}
                    </div>
                  )}

                  {(cmp.operator_reply || cmp.resolution_notes) && (
                    <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5 text-xs">
                      <p className="font-bold text-emerald-900">Operator Response</p>
                      {cmp.operator_reply && <p className="mt-1 text-emerald-800">{cmp.operator_reply}</p>}
                      {cmp.resolution_notes && (
                        <p className="mt-1 text-emerald-700 italic">Resolution: {cmp.resolution_notes}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Submit a Support Complaint"
        subtitle="Attach photos of error screens or cable damage for faster resolution"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Issue Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="input-field"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                className="input-field"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
              placeholder="e.g., No signal on Tamil channels since morning"
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Describe any Set-Top Box error codes or signal issues..."
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Photo Attachments (Optional, up to 3 images)
            </label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 p-4 text-xs font-semibold text-slate-600 hover:border-[#2563EB] hover:bg-blue-50/40 transition">
              <Upload className="h-4 w-4 text-[#2563EB]" />
              <span>{files.length ? `${files.length} image(s) selected` : 'Click to attach JPG / PNG images'}</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 3))}
              />
            </label>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
