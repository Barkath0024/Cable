import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, Plus, Search, Package, Sparkles, Tv, AlertCircle, ArrowRight } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import PaymentCheckoutModal from '../../components/customer/PaymentCheckoutModal';
import { CUSTOMER_NAV } from './customerNav';
import api, { ASSET_BASE_URL, getApiError } from '../../api/client';
import { formatInr, getChannelBadgeGradient, getChannelInitials } from '../../utils/format';

export default function CustomerChannelsPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [catalog, setCatalog] = useState({ operator: null, gstPercent: 18, channels: [], packages: [] });
  const [activeCategory, setActiveCategory] = useState('all');
  const [qualityFilter, setQualityFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [selectedPackageId, setSelectedPackageId] = useState(null);
  const [selectedChannelIds, setSelectedChannelIds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderData, setOrderData] = useState(null);

  useEffect(() => {
    Promise.all([api.get('/channels/categories'), api.get('/channels/catalog')])
      .then(([catRes, catalogRes]) => {
        setCategories(catRes.data.data || []);
        setCatalog(catalogRes.data.data || { operator: null, gstPercent: 18, channels: [], packages: [] });
      })
      .catch((err) => setError(getApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  const selectedPackage = useMemo(
    () => catalog.packages.find((p) => p.id === selectedPackageId) || null,
    [catalog.packages, selectedPackageId]
  );

  const packageChannelIdSet = useMemo(() => {
    return new Set(selectedPackage?.channelIds || []);
  }, [selectedPackage]);

  // Prevent duplicates: strip out any channel already covered by selectedPackage
  const extraIndividualIds = useMemo(
    () => selectedChannelIds.filter((id) => !packageChannelIdSet.has(id)),
    [selectedChannelIds, packageChannelIdSet]
  );

  const togglePackage = (pkgId) => {
    setSelectedPackageId((prev) => (prev === pkgId ? null : pkgId));
  };

  const toggleChannel = (chId) => {
    if (packageChannelIdSet.has(chId)) return; // Already covered by package
    setSelectedChannelIds((prev) =>
      prev.includes(chId) ? prev.filter((id) => id !== chId) : [...prev, chId]
    );
  };

  const filteredChannels = useMemo(() => {
    return catalog.channels.filter((ch) => {
      if (activeCategory !== 'all' && String(ch.category_id) !== String(activeCategory)) return false;
      if (qualityFilter !== 'all' && ch.quality !== qualityFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const match =
          ch.name.toLowerCase().includes(q) ||
          ch.language.toLowerCase().includes(q) ||
          String(ch.channel_number).includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [catalog.channels, activeCategory, qualityFilter, search]);

  const breakdown = useMemo(() => {
    const ncfFee = Number(catalog.operator?.ncf_fee || 130);
    const gstPercent = Number(catalog.gstPercent || 18);
    const packageSubtotal = selectedPackage ? Number(selectedPackage.package_price) : 0;

    const extraChannels = catalog.channels.filter((c) => extraIndividualIds.includes(c.id));
    const channelsSubtotal = extraChannels.reduce((sum, c) => sum + Number(c.monthly_price), 0);

    const taxableBase = ncfFee + packageSubtotal + channelsSubtotal;
    const taxAmount = Math.round(taxableBase * gstPercent) / 100;
    const totalAmount = Math.round((taxableBase + taxAmount) * 100) / 100;
    const totalChannelCount = packageChannelIdSet.size + extraChannels.length;

    return {
      ncfFee,
      gstPercent,
      taxPercent: gstPercent,
      packageSubtotal,
      channelsSubtotal,
      taxAmount,
      totalAmount,
      channelCount: totalChannelCount,
      extraChannels,
    };
  }, [catalog, selectedPackage, packageChannelIdSet, extraIndividualIds]);

  const handleSaveAndPay = async () => {
    if (!selectedPackage && extraIndividualIds.length === 0) {
      setError('Please select at least one channel or package before proceeding.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const subRes = await api.post('/subscriptions', {
        packageId: selectedPackageId,
        channelIds: extraIndividualIds,
      });
      const subscriptionId = subRes.data.data.subscriptionId;

      const orderRes = await api.post('/payments/create-order', { subscriptionId });
      setOrderData(orderRes.data.data);
      setCheckoutOpen(true);
    } catch (err) {
      setError(getApiError(err, 'Unable to initiate checkout'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Channel Selection & Packages"
      subtitle={
        catalog.operator
          ? `Showing active channels supported by ${catalog.operator.company_name}`
          : 'Browse your operator channel lineup'
      }
      navItems={CUSTOMER_NAV}
    >
      {error && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="h-64 rounded-2xl bg-white animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Packages + Channels */}
          <div className="xl:col-span-8 space-y-6">
            {/* Predefined Packages */}
            {catalog.packages.length > 0 && (
              <div className="card-surface p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Package className="h-5 w-5 text-[#2563EB]" />
                  <div>
                    <h2 className="text-base font-bold font-display text-[#101D35]">Operator Value Packages</h2>
                    <p className="text-xs text-slate-500">Save more with curated bundles — duplicates are auto-excluded</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {catalog.packages.map((pkg) => {
                    const active = selectedPackageId === pkg.id;
                    return (
                      <motion.div
                        key={pkg.id}
                        whileHover={{ y: -2 }}
                        onClick={() => togglePackage(pkg.id)}
                        className={`cursor-pointer rounded-2xl border p-4 transition flex flex-col justify-between ${
                          active
                            ? 'border-[#2563EB] bg-blue-50/70 ring-2 ring-blue-500/20'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                              <Sparkles className="h-3 w-3" /> {pkg.badge_text || 'Package'}
                            </span>
                            <span className="text-base font-extrabold font-display text-[#101D35]">
                              {formatInr(pkg.package_price)}
                            </span>
                          </div>
                          <h3 className="mt-2.5 text-sm font-bold text-[#101D35]">{pkg.name}</h3>
                          <p className="mt-1 text-xs text-slate-500 line-clamp-2">{pkg.description}</p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-600">{pkg.channels?.length || 0} Channels</span>
                          <span className={active ? 'text-[#2563EB]' : 'text-slate-500'}>
                            {active ? 'Selected ✓' : 'Select Pack'}
                          </span>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Filters & Category Pills */}
            <div className="card-surface p-5 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search channel name, number, or language..."
                    className="input-field pl-10"
                  />
                </div>
                <select
                  value={qualityFilter}
                  onChange={(e) => setQualityFilter(e.target.value)}
                  className="input-field sm:w-36"
                >
                  <option value="all">All Quality</option>
                  <option value="HD">HD Only</option>
                  <option value="SD">SD Only</option>
                </select>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setActiveCategory('all')}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    activeCategory === 'all'
                      ? 'bg-[#101D35] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All Categories ({catalog.channels.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(String(cat.id))}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      String(activeCategory) === String(cat.id)
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* Channel Grid */}
              {filteredChannels.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  <Tv className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                  No channels match your filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filteredChannels.map((ch) => {
                    const inPackage = packageChannelIdSet.has(ch.id);
                    const isSelected = inPackage || extraIndividualIds.includes(ch.id);
                    return (
                      <motion.div
                        key={ch.id}
                        whileHover={{ y: -2 }}
                        className={`rounded-2xl border p-4 transition flex flex-col justify-between ${
                          inPackage
                            ? 'border-emerald-300 bg-emerald-50/40'
                            : isSelected
                              ? 'border-[#2563EB] bg-blue-50/50 shadow-sm'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            {ch.logo_url ? (
                              <img
                                src={`${ASSET_BASE_URL}${ch.logo_url}`}
                                alt={ch.name}
                                className="h-10 w-10 rounded-xl object-cover border border-slate-200 shrink-0"
                              />
                            ) : (
                              <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${getChannelBadgeGradient(
                                  ch.name
                                )} text-xs font-bold text-white shadow-sm`}
                              >
                                {getChannelInitials(ch.name)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#101D35] truncate">{ch.name}</p>
                              <p className="text-[11px] text-slate-500 truncate">
                                Ch #{ch.channel_number} · {ch.category_name}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                              ch.quality === 'HD'
                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {ch.quality}
                          </span>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                          <div>
                            <p className="text-sm font-extrabold text-[#101D35]">{formatInr(ch.monthly_price)}</p>
                            <p className="text-[10px] text-slate-400">per month</p>
                          </div>

                          {inPackage ? (
                            <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-700">
                              <Check className="h-3.5 w-3.5" /> In Pack
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggleChannel(ch.id)}
                              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                                isSelected
                                  ? 'bg-[#2563EB] text-white'
                                  : 'border border-slate-200 bg-white text-[#101D35] hover:bg-slate-50'
                              }`}
                            >
                              {isSelected ? (
                                <>
                                  <Check className="h-3.5 w-3.5" /> Selected
                                </>
                              ) : (
                                <>
                                  <Plus className="h-3.5 w-3.5" /> Select
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Sticky Pricing Summary */}
          <div className="xl:col-span-4 xl:sticky xl:top-24">
            <div className="card-surface p-6 space-y-4">
              <div>
                <h3 className="text-lg font-bold font-display text-[#101D35]">Subscription Summary</h3>
                <p className="text-xs text-slate-500">Automatic monthly calculation with TRAI NCF & GST</p>
              </div>

              <div className="rounded-xl bg-[#F3F6FB] p-4 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">Selected Package</span>
                  <span className="font-semibold text-[#101D35]">
                    {selectedPackage ? selectedPackage.name : 'None'}
                  </span>
                </div>
                {selectedPackage && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">Package Price ({packageChannelIdSet.size} ch)</span>
                    <span className="font-semibold text-[#101D35]">{formatInr(breakdown.packageSubtotal)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    Individual Channels ({breakdown.extraChannels.length})
                  </span>
                  <span className="font-semibold text-[#101D35]">{formatInr(breakdown.channelsSubtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Network Capacity Fee (NCF)</span>
                  <span className="font-semibold text-[#101D35]">{formatInr(breakdown.ncfFee)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">GST ({breakdown.gstPercent}%)</span>
                  <span className="font-semibold text-[#101D35]">{formatInr(breakdown.taxAmount)}</span>
                </div>
                <div className="border-t border-slate-200 pt-2.5 flex justify-between text-base font-extrabold text-[#101D35]">
                  <span>Monthly Total</span>
                  <span className="text-[#2563EB]">{formatInr(breakdown.totalAmount)}</span>
                </div>
              </div>

              {breakdown.extraChannels.length > 0 && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    A-la-carte Channels
                  </p>
                  <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                    {breakdown.extraChannels.map((c) => (
                      <span
                        key={c.id}
                        onClick={() => toggleChannel(c.id)}
                        className="cursor-pointer inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition"
                        title="Click to remove"
                      >
                        {c.name} ({formatInr(c.monthly_price)}) ×
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={saving || breakdown.channelCount === 0}
                onClick={handleSaveAndPay}
                className="btn-primary w-full py-3"
              >
                {saving ? 'Preparing Checkout...' : `Proceed to Pay ${formatInr(breakdown.totalAmount)}`}{' '}
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="text-[11px] text-slate-400 text-center">
                Total {breakdown.channelCount} unique channels · Instant PDF receipt after verification
              </p>
            </div>
          </div>
        </div>
      )}

      <PaymentCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        orderData={orderData}
        summary={breakdown}
        onSuccess={() => {
          setTimeout(() => {
            navigate('/customer/payments');
          }, 1500);
        }}
      />
    </DashboardLayout>
  );
}
