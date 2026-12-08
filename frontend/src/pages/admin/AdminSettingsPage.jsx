import { useEffect, useState } from 'react';
import { Save, CheckCircle2, AlertCircle } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import { ADMIN_NAV } from './adminNav';
import api, { getApiError } from '../../api/client';

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/settings')
      .then((res) => setSettings(res.data.data || []))
      .catch((err) => setError(getApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  const updateVal = (key, val) => {
    setSettings((prev) =>
      prev.map((item) => (item.setting_key === key ? { ...item, setting_value: val } : item))
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setError('');
    try {
      const res = await api.put('/admin/settings', { settings });
      setSettings(res.data.data || settings);
      setSavedMsg('Platform settings saved successfully.');
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Platform Settings"
      subtitle="Configure global GST rate, default NCF fee, and CAS integration mode"
      navItems={ADMIN_NAV}
    >
      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" /> <span>{error}</span>
        </div>
      )}
      {savedMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> <span>{savedMsg}</span>
        </div>
      )}

      <div className="card-surface p-6 max-w-2xl">
        {loading ? (
          <div className="h-40 animate-pulse" />
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            {settings.map((s) => (
              <div key={s.setting_key}>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#101D35] mb-1">
                  {s.setting_key.replace(/_/g, ' ')}
                </label>
                {s.description && <p className="text-[11px] text-slate-500 mb-1.5">{s.description}</p>}
                <input
                  type="text"
                  value={s.setting_value}
                  onChange={(e) => updateVal(s.setting_key, e.target.value)}
                  className="input-field"
                />
              </div>
            ))}
            <div className="pt-2">
              <button type="submit" disabled={saving} className="btn-primary">
                <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
