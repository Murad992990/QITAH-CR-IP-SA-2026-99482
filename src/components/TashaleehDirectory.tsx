import React, { useState, useEffect } from 'react';
import {
  Building2,
  MapPin,
  CheckCircle2,
  Search,
  Star,
  Phone,
  MessageCircle,
  Eye,
  X,
  User,
  Car,
  ShieldCheck,
  Package,
  Clock,
  Heart
} from 'lucide-react';
import { YARD_DIRECTORIES, WAREHOUSE_IMAGE } from '../data/partsData';
import { YardStore } from '../types';
import { evaluateStoreOpenStatus } from '../lib/storeHours';
import { getStoreStarDistribution } from '../lib/storeRatings';
import { TashaleehMapExplorer } from './TashaleehMapExplorer';

interface TashaleehDirectoryProps {
  lang: 'ar' | 'en';
  stores: YardStore[];
  userStoreRatings: Record<string, number>;
  onRateStore: (storeId: string, rating: number) => void;
  onFilterByCity: (city: string) => void;
  onFilterByStore: (storeId: string) => void;
  onOpenDispatch: () => void;
  onOpenCreateStore?: () => void;
  favoriteIds?: Set<string>;
  onToggleFavoriteStore?: (store: YardStore) => void;
}

export const TashaleehDirectory: React.FC<TashaleehDirectoryProps> = ({
  lang,
  stores,
  userStoreRatings,
  onRateStore,
  onFilterByCity,
  onFilterByStore,
  onOpenDispatch,
  onOpenCreateStore,
  favoriteIds,
  onToggleFavoriteStore
}) => {
  const [hoveredRatings, setHoveredRatings] = useState<Record<string, number>>({});
  const [selectedStoreIdForDetail, setSelectedStoreIdForDetail] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'open'>('all');
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const selectedStore = selectedStoreIdForDetail
    ? stores.find((s) => s.id === selectedStoreIdForDetail) || null
    : null;

  useEffect(() => {
    if (!selectedStoreIdForDetail) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedStoreIdForDetail(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [selectedStoreIdForDetail]);

  const renderStarDistribution = (store: YardStore, compact: boolean = false) => {
    const rows = getStoreStarDistribution(store);

    return (
      <div
        className={`${compact ? 'pt-2.5 border-t border-slate-800/80 space-y-1.5' : 'pt-3 border-t border-slate-800/80 space-y-2'}`}
        aria-label={lang === 'ar' ? 'توزيع النجوم من 1 إلى 5' : '1 to 5 star rating distribution'}
      >
        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
          <span className="font-semibold text-slate-300">
            {lang === 'ar' ? 'توزيع التقييمات' : 'Rating Breakdown'}
          </span>
          <span className="text-[10px] text-slate-500">
            {lang === 'ar' ? 'النسبة المئوية لكل نجمة (5 - 1)' : 'Percentage per star (5 - 1)'}
          </span>
        </div>

        <div className={compact ? 'space-y-1' : 'space-y-1.5'}>
          {rows.map((row) => (
            <div key={row.stars} className="flex items-center gap-2 text-[11px]">
              <div
                className="flex items-center justify-end gap-1 w-9 shrink-0 font-mono font-bold text-slate-300 tabular-nums"
                dir="ltr"
              >
                <span>{row.stars}</span>
                <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
              </div>

              <div className="flex-1 h-1.5 sm:h-2 rounded-full bg-slate-800/90 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    row.stars >= 4
                      ? 'bg-amber-400'
                      : row.stars === 3
                      ? 'bg-amber-500/80'
                      : 'bg-amber-600/70'
                  }`}
                  style={{ width: `${row.percentage}%` }}
                />
              </div>

              <div
                className={`flex items-center justify-end gap-1.5 shrink-0 font-mono tabular-nums ${
                  compact ? 'w-10' : 'w-20'
                }`}
                dir="ltr"
              >
                <span className="font-bold text-slate-200">{row.percentage}%</span>
                {!compact && (
                  <span className="text-[10px] text-slate-500">({row.count})</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderStarRatingControl = (
    store: YardStore,
    compact: boolean = false,
    showDistribution: boolean = true
  ) => {
    const userRating = userStoreRatings[store.id];
    const hovered = hoveredRatings[store.id] || 0;
    const activePreview = hovered > 0 ? hovered : (userRating || 0);
    const avg = typeof store.averageRating === 'number' ? store.averageRating : store.rating;
    const count = typeof store.ratingCount === 'number' ? store.ratingCount : store.reviewsCount;

    return (
      <div
        className={`rounded-xl border border-slate-800/90 bg-slate-900/70 space-y-2.5 ${
          compact ? 'px-3 py-2.5' : 'px-4 py-3'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Average Rating & Rater Count Display */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-0.5" dir="ltr">
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= Math.round(avg);
                return (
                  <Star
                    key={star}
                    className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} ${
                      filled ? 'text-amber-400 fill-amber-400' : 'text-slate-600'
                    }`}
                  />
                );
              })}
            </div>
            <span className="font-mono font-bold text-amber-400 text-xs sm:text-sm tabular-nums" dir="ltr">
              {avg.toFixed(1)}
            </span>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {lang === 'ar' ? `(${count} مقيّم)` : `(${count} ratings)`}
            </span>
          </div>

          {/* Interactive 1-5 Star Rating Input */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400 font-medium">
              {userRating
                ? lang === 'ar'
                  ? `تقييمك (${userRating}/5):`
                  : `Your rating (${userRating}/5):`
                : lang === 'ar'
                ? 'قيّم المتجر:'
                : 'Rate store:'}
            </span>
            <div
              className="flex items-center gap-0.5"
              dir="ltr"
              onMouseLeave={() =>
                setHoveredRatings((prev) => {
                  const next = { ...prev };
                  delete next[store.id];
                  return next;
                })
              }
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const isActive = star <= activePreview;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => onRateStore(store.id, star)}
                    onMouseEnter={() => setHoveredRatings((prev) => ({ ...prev, [store.id]: star }))}
                    aria-label={
                      lang === 'ar'
                        ? `تقييم ${store.nameAr} بـ ${star} من 5 نجوم`
                        : `Rate ${store.nameEn || store.nameAr} ${star} out of 5 stars`
                    }
                    title={lang === 'ar' ? `${star} من 5` : `${star} / 5`}
                    className="p-0.5 rounded transition-transform hover:scale-110 focus:outline-none cursor-pointer"
                  >
                    <Star
                      className={`${compact ? 'w-4 h-4' : 'w-5 h-5'} transition-colors ${
                        isActive
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-slate-600 hover:text-amber-300'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 1-5 Star Percentage Distribution Breakdown below Overall Average Rating */}
        {showDistribution && renderStarDistribution(store, compact)}
      </div>
    );
  };

  return (
    <section id="tashaleeh" className="py-16 bg-slate-900 border-t border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <div className={`flex items-center gap-2 text-xs font-semibold text-amber-500 mb-1 ${lang === 'en' ? 'uppercase tracking-wider' : ''}`}>
              <Building2 className="w-4 h-4 text-amber-500" />
              <span>{lang === 'ar' ? 'الشبكة المعتمدة والمفحوصة' : 'Certified Salvage Hubs'}</span>
            </div>
            <h2 className={`text-2xl sm:text-3xl font-extrabold text-white ${lang === 'en' ? 'tracking-tight' : ''}`}>
              {lang === 'ar' ? 'مجمعات التشاليح الشريكة بالمملكة' : 'Kingdom-Wide Dismantling Hubs'}
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-slate-400 max-w-md">
            {lang === 'ar' ? (
              'نربطك مباشرة بـ 350+ ورشة ومحل تفكيك في الحائر وبريمان والدمام، تخضع جميع القطع للفحص الفني الدقيق قبل الشحن.'
            ) : (
              'Connected to 350+ certified yards in Al-Ha\'ir, Briman, and Dammam. Every mechanical component undergoes pre-dispatch lab testing.'
            )}
          </p>
        </div>

        {/* Visual Feature Card & Yard Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">

          {/* Big Featured Warehouse Inspection Card (5 Cols) */}
          <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 flex flex-col justify-between group">
            <div className="relative aspect-[4/3] lg:aspect-auto lg:h-72 overflow-hidden">
              <img
                src={WAREHOUSE_IMAGE}
                alt="Organized Auto Dismantling Warehouse"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </div>

            <div className="p-5 space-y-3 bg-slate-950 flex-1 flex flex-col justify-between">
              <div className="pb-3 border-b border-slate-800/80">
                <span className="text-xs font-bold text-amber-400 block mb-1.5">
                  {lang === 'ar' ? 'معايير الفحص الرقمي الصارمة' : 'Digital Inspection Standard'}
                </span>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {lang === 'ar' ? (
                    'لا يتم إدراج أي قطعة مستعملة في المنصة قبل قياس سماكتها واختبار ضغط السلندرات وقراءة كمبيوتر السيارة المانحة.'
                  ) : (
                    'Zero unchecked parts. Every dismantled long-block and transmission is dyno-tested and VIN-logged before dispatch.'
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{lang === 'ar' ? 'فحص خلوص التروس وقياس الميكروميتر' : 'Micrometer & gear backlash measurement'}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{lang === 'ar' ? 'اختبار ضغط السلندرات (Compression Test)' : 'Cylinder compression dyno benchmarking'}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{lang === 'ar' ? 'فحص التآكل والتهريب المجهري' : 'Fluid seal pneumatic leak detection'}</span>
              </div>

              <div className="pt-2">
                <button
                  onClick={onOpenDispatch}
                  className="w-full py-2.5 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? 'طلب قطعة مفحوصة خصيصاً لسيارتك' : 'Request Inspected Part'}
                </button>
              </div>
            </div>
          </div>

          {/* Hub Directory Cards (7 Cols) */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
            {YARD_DIRECTORIES.map((yard) => (
              <div
                key={yard.id}
                className="bg-slate-950 border border-slate-800 hover:border-amber-500/50 rounded-xl p-5 transition-all duration-200 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <span>{lang === 'ar' ? yard.nameAr : yard.nameEn}</span>
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {lang === 'ar' ? 'معتمد رسمياً' : 'Certified'}
                      </span>
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-amber-500" />
                      <span>{lang === 'ar' ? yard.cityAr : yard.cityEn}</span>
                    </div>
                  </div>

                  {/* Quick Filter Button */}
                  <button
                    onClick={() => onFilterByCity(yard.cityAr)}
                    className="px-3.5 py-1.5 text-xs font-bold text-amber-400 bg-slate-900 hover:bg-amber-500 hover:text-slate-950 border border-amber-500/30 rounded-lg transition-colors cursor-pointer self-start sm:self-center flex items-center gap-1"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'تصفح مخزون المجمع' : 'Browse Inventory'}</span>
                  </button>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  {yard.descriptionAr}
                </p>

                {/* Yard Quick Stats */}
                <div className="pt-2 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 block">{lang === 'ar' ? 'المتاجر والورش:' : 'Active Shops:'}</span>
                    <span className="font-mono font-bold text-white tabular-nums">{yard.activeShops}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">{lang === 'ar' ? 'القطع المفهرسة:' : 'Cataloged Parts:'}</span>
                    <span className="font-mono font-bold text-amber-400 tabular-nums">{yard.inventoryCount.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">{lang === 'ar' ? 'متوسط سرعة الشحن:' : 'Avg Dispatch:'}</span>
                    <span className="font-mono font-bold text-emerald-400 tabular-nums">{yard.avgDispatchHours} {lang === 'ar' ? 'ساعات' : 'Hours'}</span>
                  </div>
                </div>

              </div>
            ))}
          </div>

        </div>

        {/* Certified Yard Stores with 1-5 Star Rating System & Live Open/Closed Status */}
        <div className="mt-14 pt-10 border-t border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <div className={`flex items-center gap-2 text-xs font-semibold text-amber-500 mb-1 ${lang === 'en' ? 'uppercase tracking-wider' : ''}`}>
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span>{lang === 'ar' ? 'تقييمات المتاجر وحالة العمل المباشرة' : 'Verified Yard Store Ratings & Live Open Status'}</span>
              </div>
              <h3 className={`text-xl sm:text-2xl font-extrabold text-white ${lang === 'en' ? 'tracking-tight' : ''}`}>
                {lang === 'ar' ? 'متاجر التشاليح المعتمدة في المنصة' : 'Certified Partner Yard Stores'}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* All / Open Now Filter */}
              <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                    statusFilter === 'all' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lang === 'ar' ? `الكل (${stores.length})` : `All (${stores.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('open')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    statusFilter === 'open' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-emerald-400'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'ar'
                      ? `مفتوح الآن (${stores.filter((s) => evaluateStoreOpenStatus(s, now).isOpen).length})`
                      : `Open Now (${stores.filter((s) => evaluateStoreOpenStatus(s, now).isOpen).length})`}
                  </span>
                </button>
              </div>

              {onOpenCreateStore && (
                <button
                  type="button"
                  onClick={onOpenCreateStore}
                  className="px-4 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl transition-colors cursor-pointer self-start sm:self-auto"
                >
                  {lang === 'ar' ? '+ افتح متجرك مجاناً' : '+ Open Your Store Free'}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {stores
              .filter((store) => (statusFilter === 'open' ? evaluateStoreOpenStatus(store, now).isOpen : true))
              .map((store) => {
              const storeStatus = evaluateStoreOpenStatus(store, now);
              const whatsappLink = `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(
                `السلام عليكم، أتواصل معك عبر متجرك في منصة قطعة بخصوص قطع الغيار المتوفرة لديكم في ${store.nameAr}`
              )}`;

              return (
                <div
                  key={store.id}
                  className="bg-slate-950 border border-slate-800 hover:border-amber-500/40 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-200"
                >
                  <div className="space-y-3">
                    {/* Store Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => setSelectedStoreIdForDetail(store.id)}
                            className="text-start hover:text-amber-400 transition-colors cursor-pointer"
                          >
                            {lang === 'ar' ? store.nameAr : (store.nameEn || store.nameAr)}
                          </button>
                          {store.verified && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          )}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-400">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            {store.city} · {store.district}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500" dir="ltr">
                            {store.licenseNumber}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded-lg border ${
                            storeStatus.isOpen
                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                              : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                          }`}
                        >
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>{lang === 'ar' ? storeStatus.statusLabelAr : storeStatus.statusLabelEn}</span>
                        </span>
                        <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/30">
                          {store.categoryLabelAr}
                        </span>
                      </div>
                    </div>

                    {/* Working Hours Schedule Row */}
                    <div className="flex items-center justify-between gap-2 text-[11px] px-3 py-1.5 rounded-lg bg-slate-900/60 border border-slate-800/80 text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span>{lang === 'ar' ? storeStatus.scheduleSummaryAr : storeStatus.scheduleSummaryEn}</span>
                      </span>
                      <span className="text-[10px] text-slate-500 shrink-0">
                        {lang === 'ar' ? `بتوقيت السعودية (${storeStatus.currentRiyadhTimeStr})` : `KSA (${storeStatus.currentRiyadhTimeStr})`}
                      </span>
                    </div>

                    {/* Interactive Star Rating Bar */}
                    {renderStarRatingControl(store, true)}

                    {/* Description */}
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {store.descriptionAr}
                    </p>

                    {/* Specialties */}
                    <div className="flex flex-wrap gap-1.5">
                      {store.specialties.slice(0, 4).map((spec, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] text-slate-400 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-md"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedStoreIdForDetail(store.id)}
                        className="px-3 py-1.5 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'تفاصيل المتجر' : 'Store Details'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onFilterByStore(store.id)}
                        className="px-3 py-1.5 text-xs font-bold text-amber-400 bg-slate-900 hover:bg-slate-800 border border-amber-500/30 rounded-lg transition-colors cursor-pointer"
                      >
                        {lang === 'ar' ? 'إعلانات المتجر' : 'Store Ads'}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {onToggleFavoriteStore && (
                        <button
                          type="button"
                          onClick={() => onToggleFavoriteStore(store)}
                          aria-label={
                            favoriteIds?.has(`store__${store.id}`)
                              ? lang === 'ar'
                                ? 'إزالة المتجر من المفضلة'
                                : 'Remove store from favorites'
                              : lang === 'ar'
                              ? 'حفظ المتجر في المفضلة'
                              : 'Save store to favorites'
                          }
                          className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                            favoriteIds?.has(`store__${store.id}`)
                              ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                              : 'bg-slate-900 border-slate-800 hover:border-rose-500/40 text-slate-300 hover:text-rose-400'
                          }`}
                          title={lang === 'ar' ? 'حفظ المتجر بالمفضلة' : 'Save Store'}
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              favoriteIds?.has(`store__${store.id}`) ? 'fill-rose-500 text-rose-500' : ''
                            }`}
                          />
                        </button>
                      )}
                      <a
                        href={whatsappLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 transition-colors"
                        title="WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                      <a
                        href={`tel:${store.phone}`}
                        className="p-2 rounded-lg bg-amber-500/10 hover:bg-amber-500 text-amber-400 hover:text-slate-950 transition-colors"
                        title="Call"
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Interactive Google Maps & Maps Grounding Yard Explorer */}
        <TashaleehMapExplorer
          lang={lang}
          stores={stores}
          onFilterByCity={onFilterByCity}
          onFilterByStore={onFilterByStore}
        />

      </div>

      {/* Store Details Modal (Shows full details + average rating & rater count + interactive 1-5 stars) */}
      {selectedStore && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto"
          onClick={() => setSelectedStoreIdForDetail(null)}
        >
          <div
            className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            {(() => {
              const modalStatus = evaluateStoreOpenStatus(selectedStore, now);
              return (
                <div className="flex items-start justify-between gap-3 p-5 border-b border-slate-800 bg-slate-950">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base sm:text-lg font-extrabold text-white">
                        {lang === 'ar' ? selectedStore.nameAr : (selectedStore.nameEn || selectedStore.nameAr)}
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-bold rounded-lg border ${
                          modalStatus.isOpen
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                        }`}
                      >
                        <Clock className="w-3 h-3" />
                        {lang === 'ar' ? modalStatus.statusLabelAr : modalStatus.statusLabelEn}
                      </span>
                      {selectedStore.verified && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          <CheckCircle2 className="w-3 h-3" />
                          {lang === 'ar' ? 'متجر موثق' : 'Verified Store'}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-amber-500" />
                        {selectedStore.city} · {selectedStore.district}
                      </span>
                      <span className="flex items-center gap-1 text-slate-300">
                        <Clock className="w-3.5 h-3.5 text-amber-500" />
                        {lang === 'ar' ? modalStatus.scheduleSummaryAr : modalStatus.scheduleSummaryEn}
                      </span>
                      <span className="font-mono text-slate-500" dir="ltr">
                        {selectedStore.licenseNumber}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {onToggleFavoriteStore && (
                      <button
                        type="button"
                        onClick={() => onToggleFavoriteStore(selectedStore)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                          favoriteIds?.has(`store__${selectedStore.id}`)
                            ? 'bg-rose-500/15 text-rose-400 border-rose-500/40'
                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-rose-400'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            favoriteIds?.has(`store__${selectedStore.id}`) ? 'fill-rose-500 text-rose-500' : ''
                          }`}
                        />
                        <span>
                          {favoriteIds?.has(`store__${selectedStore.id}`)
                            ? lang === 'ar'
                              ? 'في المفضلة'
                              : 'Saved'
                            : lang === 'ar'
                            ? 'حفظ بالمفضلة'
                            : 'Save'}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedStoreIdForDetail(null)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer"
                      aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {/* Highlighted Store Rating Summary & Interactive 1-5 Stars */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-amber-500/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-amber-400 block">
                      {lang === 'ar' ? 'تقييم العملاء للمتجر' : 'Customer Store Rating'}
                    </span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-2xl sm:text-3xl font-black text-white font-mono tabular-nums" dir="ltr">
                        {(typeof selectedStore.averageRating === 'number'
                          ? selectedStore.averageRating
                          : selectedStore.rating
                        ).toFixed(1)}
                      </span>
                      <span className="text-xs text-slate-400 font-mono" dir="ltr">/ 5.0</span>
                      <span className="text-xs text-slate-300 font-medium tabular-nums">
                        · {typeof selectedStore.ratingCount === 'number' ? selectedStore.ratingCount : selectedStore.reviewsCount}{' '}
                        {lang === 'ar' ? 'مقيّم' : 'ratings'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1" dir="ltr">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const avg =
                        typeof selectedStore.averageRating === 'number'
                          ? selectedStore.averageRating
                          : selectedStore.rating;
                      return (
                        <Star
                          key={star}
                          className={`w-5 h-5 ${
                            star <= Math.round(avg)
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-700'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* 1-5 Star Percentage Breakdown directly below Overall Average Rating */}
                {renderStarDistribution(selectedStore, false)}

                {renderStarRatingControl(selectedStore, false, false)}
              </div>

              {/* Quick Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[11px] text-slate-500 flex items-center gap-1 mb-1">
                    <User className="w-3.5 h-3.5 text-amber-500" />
                    {lang === 'ar' ? 'المالك / المسؤول' : 'Store Owner'}
                  </span>
                  <span className="font-bold text-white">{selectedStore.ownerName}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[11px] text-slate-500 flex items-center gap-1 mb-1">
                    <Package className="w-3.5 h-3.5 text-amber-500" />
                    {lang === 'ar' ? 'القطع والإعلانات' : 'Total Listings'}
                  </span>
                  <span className="font-mono font-bold text-amber-400 tabular-nums" dir="ltr">
                    {selectedStore.totalListings}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[11px] text-slate-500 flex items-center gap-1 mb-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    {lang === 'ar' ? 'النظام والعمولة' : 'Platform Policy'}
                  </span>
                  <span className="font-bold text-emerald-400">
                    {lang === 'ar' ? 'اشتراك مجاني · 3% عند البيع' : 'Free · 3% upon sale'}
                  </span>
                </div>
              </div>

              {/* Description */}
              <div>
                <h4 className="text-xs font-bold text-slate-300 mb-1.5">
                  {lang === 'ar' ? 'نبذة عن المتجر والضمان' : 'About Store & Warranty'}
                </h4>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed bg-slate-950 border border-slate-800 rounded-xl p-3.5">
                  {selectedStore.descriptionAr}
                </p>
              </div>

              {/* Specialties */}
              <div>
                <h4 className="text-xs font-bold text-slate-300 mb-2">
                  {lang === 'ar' ? 'التخصصات المتوفرة' : 'Specialties'}
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedStore.specialties.map((spec, idx) => (
                    <span
                      key={idx}
                      className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
              </div>

              {/* Available Donor Cars */}
              {selectedStore.availableCarsForParts && selectedStore.availableCarsForParts.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-1.5">
                    <Car className="w-4 h-4 text-amber-500" />
                    <span>{lang === 'ar' ? 'السيارات والمعدات المتوفرة للتفكيك' : 'Available Vehicles for Dismantling'}</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedStore.availableCarsForParts.map((car, idx) => (
                      <div
                        key={idx}
                        className="text-xs text-slate-200 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2"
                      >
                        {car}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  onFilterByStore(selectedStore.id);
                  setSelectedStoreIdForDetail(null);
                }}
                className="px-4 py-2 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl transition-colors cursor-pointer"
              >
                {lang === 'ar' ? 'تصفح إعلانات هذا المتجر' : 'Browse Store Ads'}
              </button>

              <div className="flex items-center gap-2">
                <a
                  href={`https://wa.me/${selectedStore.whatsapp}?text=${encodeURIComponent(
                    `السلام عليكم، أتواصل معك عبر متجرك في منصة قطعة بخصوص قطع الغيار المتوفرة لديكم في ${selectedStore.nameAr}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 text-xs font-bold rounded-xl bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 border border-emerald-500/30 transition-colors flex items-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'واتساب' : 'WhatsApp'}</span>
                </a>
                <a
                  href={`tel:${selectedStore.phone}`}
                  className="px-3.5 py-2 text-xs font-bold rounded-xl bg-amber-500/15 hover:bg-amber-500 text-amber-400 hover:text-slate-950 border border-amber-500/30 transition-colors flex items-center gap-1.5"
                >
                  <Phone className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'اتصال مباشر' : 'Call'}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
