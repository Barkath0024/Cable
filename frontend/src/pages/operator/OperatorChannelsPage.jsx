import { useEffect, useState } from 'react';
import { Plus, Edit2, Power, Package, Tv, Upload, AlertCircle } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { OPERATOR_NAV } from './operatorNav';
import api, { ASSET_BASE_URL, getApiError } from '../../api/client';
import { formatInr, getChannelBadgeGradient, getChannelInitials } from '../../utils/format';

export default function OperatorChannelsPage() {
  const [tab, setTab] = useState('channels');
  const [categories, setCategories] = useState([]);
  const [channels, setChannels] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Channel modal state
  const [chModalOpen, setChModalOpen] = useState(false);
  const [editingCh, setEditingCh] = useState(null);
  const [chForm, setChForm] = useState({
    channelNumber: '',
    name: '',
    categoryId: '1',
    language: 'Tamil',
    quality: 'SD',
    monthlyPrice: '',
    description: '',
  });
  const [logoFile, setLogoFile] = useState(null);

  // Package modal state
  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState(null);
  const [pkgForm, setPkgForm] = useState({
    name: '',
    description: '',
    packagePrice: '',
    badgeText: 'Best Value',
    channelIds: [],
  });

  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [catRes, chRes, pkgRes] = await Promise.all([
        api.get('/channels/categories'),
        api.get('/channels/operator'),
        api.get('/channels/packages/operator'),
      ]);
      setCategories(catRes.data.data || []);
      setChannels(chRes.data.data || []);
      setPackages(pkgRes.data.data || []);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openAddChannel = () => {
    setEditingCh(null);
    setChForm({
      channelNumber: '',
      name: '',
      categoryId: categories[0]?.id ? String(categories[0].id) : '1',
      language: 'Tamil',
      quality: 'SD',
      monthlyPrice: '',
      description: '',
    });
    setLogoFile(null);
    setChModalOpen(true);
  };

  const openEditChannel = (ch) => {
    setEditingCh(ch);
    setChForm({
      channelNumber: String(ch.channel_number),
      name: ch.name,
      categoryId: String(ch.category_id),
      language: ch.language,
      quality: ch.quality,
      monthlyPrice: String(ch.monthly_price),
      description: ch.description || '',
    });
    setLogoFile(null);
    setChModalOpen(true);
  };

  const handleSaveChannel = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(chForm).forEach(([k, v]) => fd.append(k, v));
      if (logoFile) fd.append('logo', logoFile);

      if (editingCh) {
        await api.put(`/channels/operator/${editingCh.id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await api.post('/channels/operator', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      setChModalOpen(false);
      await loadAll();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleChannel = async (id) => {
    try {
      await api.patch(`/channels/operator/${id}/toggle`);
      await loadAll();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  const openAddPackage = () => {
    setEditingPkg(null);
    setPkgForm({
      name: '',
      description: '',
      packagePrice: '',
      badgeText: 'Best Value',
      channelIds: [],
    });
    setPkgModalOpen(true);
  };

  const openEditPackage = (pkg) => {
    setEditingPkg(pkg);
    setPkgForm({
      name: pkg.name,
      description: pkg.description || '',
      packagePrice: String(pkg.package_price),
      badgeText: pkg.badge_text || '',
      channelIds: pkg.channelIds || [],
    });
    setPkgModalOpen(true);
  };

  const togglePkgChannel = (chId) => {
    setPkgForm((prev) => ({
      ...prev,
      channelIds: prev.channelIds.includes(chId)
        ? prev.channelIds.filter((id) => id !== chId)
        : [...prev.channelIds, chId],
    }));
  };

  const handleSavePackage = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...pkgForm,
        packagePrice: parseFloat(pkgForm.packagePrice),
      };
      if (editingPkg) {
        await api.put(`/channels/packages/operator/${editingPkg.id}`, payload);
      } else {
        await api.post('/channels/packages/operator', payload);
      }
      setPkgModalOpen(false);
      await loadAll();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePackage = async (id) => {
    try {
      await api.patch(`/channels/packages/operator/${id}/toggle`);
      await loadAll();
    } catch (err) {
      setError(getApiError(err));
    }
  };

  return (
    <DashboardLayout
      title="Channel & Package Management"
      subtitle="Control channel pricing, logos, categories, and monthly value packs"
      navItems={OPERATOR_NAV}
    >
      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" /> <span>{error}</span>
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => setTab('channels')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === 'channels' ? 'bg-[#101D35] text-white' : 'text-slate-600 hover:text-[#101D35]'
            }`}
          >
            <Tv className="h-4 w-4" /> Channels ({channels.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('packages')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === 'packages' ? 'bg-[#101D35] text-white' : 'text-slate-600 hover:text-[#101D35]'
            }`}
          >
            <Package className="h-4 w-4" /> Packages ({packages.length})
          </button>
        </div>

        {tab === 'channels' ? (
          <button type="button" onClick={openAddChannel} className="btn-primary">
            <Plus className="h-4 w-4" /> Add Channel
          </button>
        ) : (
          <button type="button" onClick={openAddPackage} className="btn-primary">
            <Plus className="h-4 w-4" /> Create Package
          </button>
        )}
      </div>

      {loading ? (
        <div className="h-48 rounded-2xl bg-white animate-pulse" />
      ) : tab === 'channels' ? (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F3F6FB] text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Ch #</th>
                  <th className="px-5 py-3.5 font-semibold">Channel</th>
                  <th className="px-5 py-3.5 font-semibold">Category</th>
                  <th className="px-5 py-3.5 font-semibold">Quality / Lang</th>
                  <th className="px-5 py-3.5 font-semibold">Monthly Price</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {channels.map((ch) => (
                  <tr key={ch.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono font-bold text-[#101D35]">{ch.channel_number}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {ch.logo_url ? (
                          <img
                            src={`${ASSET_BASE_URL}${ch.logo_url}`}
                            alt={ch.name}
                            className="h-8 w-8 rounded-lg object-cover border border-slate-200"
                          />
                        ) : (
                          <div
                            className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${getChannelBadgeGradient(
                              ch.name
                            )} text-[10px] font-bold text-white`}
                          >
                            {getChannelInitials(ch.name)}
                          </div>
                        )}
                        <span className="font-bold text-[#101D35]">{ch.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{ch.category_name}</td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {ch.quality} · {ch.language}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-[#2563EB]">{formatInr(ch.monthly_price)}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={ch.is_active ? 'active' : 'inactive'} />
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-1.5">
                      <button
                        type="button"
                        onClick={() => openEditChannel(ch)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Edit2 className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleChannel(ch.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Power className="h-3.5 w-3.5" /> {ch.is_active ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {packages.map((pkg) => (
            <div key={pkg.id} className="card-surface p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={pkg.is_active ? 'active' : 'inactive'} />
                  <span className="text-lg font-extrabold font-display text-[#2563EB]">
                    {formatInr(pkg.package_price)}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold text-[#101D35]">{pkg.name}</h3>
                <p className="mt-1 text-xs text-slate-500">{pkg.description}</p>
                <div className="mt-3 flex flex-wrap gap-1">
                  {(pkg.channels || []).map((c) => (
                    <span
                      key={c.id}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                    >
                      {c.name}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button type="button" onClick={() => openEditPackage(pkg)} className="btn-secondary py-1.5 px-3 text-xs">
                  <Edit2 className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleTogglePackage(pkg.id)}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  <Power className="h-3.5 w-3.5" /> {pkg.is_active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Channel Add/Edit Modal */}
      <Modal
        open={chModalOpen}
        onClose={() => setChModalOpen(false)}
        title={editingCh ? 'Edit Channel' : 'Add New Channel'}
      >
        <form onSubmit={handleSaveChannel} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Channel #</label>
              <input
                type="number"
                required
                value={chForm.channelNumber}
                onChange={(e) => setChForm((f) => ({ ...f, channelNumber: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Price (INR)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                required
                value={chForm.monthlyPrice}
                onChange={(e) => setChForm((f) => ({ ...f, monthlyPrice: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Channel Name</label>
            <input
              type="text"
              required
              value={chForm.name}
              onChange={(e) => setChForm((f) => ({ ...f, name: e.target.value }))}
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={chForm.categoryId}
                onChange={(e) => setChForm((f) => ({ ...f, categoryId: e.target.value }))}
                className="input-field"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Quality</label>
              <select
                value={chForm.quality}
                onChange={(e) => setChForm((f) => ({ ...f, quality: e.target.value }))}
                className="input-field"
              >
                <option value="SD">SD</option>
                <option value="HD">HD</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Language</label>
              <input
                type="text"
                value={chForm.language}
                onChange={(e) => setChForm((f) => ({ ...f, language: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Channel Logo (Optional)</label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 p-3 text-xs font-semibold text-slate-600 hover:border-[#2563EB]">
              <Upload className="h-4 w-4 text-[#2563EB]" />
              <span>{logoFile ? logoFile.name : 'Upload PNG / JPG / SVG logo'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setChModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingCh ? 'Update Channel' : 'Create Channel'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Package Add/Edit Modal */}
      <Modal
        open={pkgModalOpen}
        onClose={() => setPkgModalOpen(false)}
        title={editingPkg ? 'Edit Channel Package' : 'Create Channel Package'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSavePackage} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Package Name</label>
              <input
                type="text"
                required
                value={pkgForm.name}
                onChange={(e) => setPkgForm((f) => ({ ...f, name: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bundle Price (INR)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                required
                value={pkgForm.packagePrice}
                onChange={(e) => setPkgForm((f) => ({ ...f, packagePrice: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Badge Text</label>
              <input
                type="text"
                value={pkgForm.badgeText}
                onChange={(e) => setPkgForm((f) => ({ ...f, badgeText: e.target.value }))}
                placeholder="Most Popular"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <input
                type="text"
                value={pkgForm.description}
                onChange={(e) => setPkgForm((f) => ({ ...f, description: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Select Channels Included ({pkgForm.channelIds.length} selected)
            </label>
            <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 p-3 grid grid-cols-2 gap-2">
              {channels.map((ch) => {
                const checked = pkgForm.channelIds.includes(ch.id);
                return (
                  <label
                    key={ch.id}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs cursor-pointer ${
                      checked ? 'border-[#2563EB] bg-blue-50 font-semibold' : 'border-slate-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePkgChannel(ch.id)}
                      className="rounded text-[#2563EB]"
                    />
                    <span className="truncate">
                      #{ch.channel_number} {ch.name}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPkgModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingPkg ? 'Save Package' : 'Create Package'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
