import React, { useState } from 'react';
import { 
  X, 
  Building2, 
  MapPin, 
  ShieldCheck, 
  Phone, 
  MessageCircle, 
  Car, 
  Truck, 
  Wrench, 
  Recycle, 
  Plus, 
  Search,
  CheckCircle2,
  Star,
  Clock,
  Heart
} from 'lucide-react';
import { MainCategory, YardStore } from '../types';
import { evaluateStoreOpenStatus } from '../lib/storeHours';
import { OwnershipBadgeStrip } from './OwnershipBadgeStrip';

interface StoresDirectoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
  stores: YardStore[];
  userStoreRatings?: Record<string, number>;
  onRateStore?: (storeId: string, rating: number) => void;
  onOpenCreateStore: () => void;
  onFilterByStore: (storeId: string) => void;
  favoriteIds?: Set<string>;
  onToggleFavoriteStore?: (store: YardStore) => void;
}

export const StoresDirectoryModal: React.FC<StoresDirectoryModalProps> = ({
  isOpen,
  onClose,
  lang,
  stores,
  userStoreRatings = {},
  onRateStore,
  onOpenCreateStore,
  onFilterByStore,
  favoriteIds,
  onToggleFavoriteStore
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | MainCategory>('all');
  const [search, setSearch] = useState('');
  const [hoveredRatings, setHoveredRatings] = useState<Record<string, number>>({});

  if (!isOpen) return null;

  const filteredStores = stores.filter(store => {
    if (selectedCategory !== 'all' && store.category !== selectedCategory) {
      return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchName = store.nameAr.toLowerCase().includes(q);
      const matchCity = store.city.toLowerCase().includes(q);
      const matchDistrict = store.district.toLowerCase().includes(q);
      if (!matchName && !matchCity && !matchDistrict) return false;
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div 
        className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-950">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-amber-500" />
              <span>{lang === 'ar' ? 'دليل متاجر التشاليح والسكراب المعتمدة' : 'Certified Yard Stores Directory'}</span>
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {lang === 'ar' ? 'متاجر متخصصة في سيارات الركاب، تريلات الديزل، الشيولات، وسكراب النحاس والحديد' : 'Dismantler shops for cars, diesel trucks, loaders & scrap metals'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenCreateStore}
              className="px-3.5 py-1.5 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer flex items-center gap-1 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'افتتاح متجر جديد' : 'New Store'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="p-4 sm:p-5 bg-slate-950/60 border-b border-slate-800 space-y-3">
          
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 rtl:right-3 rtl:left-auto ltr:left-3 ltr:right-auto top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={lang === 'ar' ? 'ابحث باسم المتجر، المدينة، أو نوع التشليح...' : 'Search by store name, city, or specialty...'}
                className="w-full h-10 bg-slate-900 border border-slate-700 rounded-lg pr-9 pl-4 rtl:pr-9 rtl:pl-4 ltr:pl-9 ltr:pr-4 text-xs sm:text-sm text-white leading-normal placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800 overflow-x-auto text-xs">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap font-medium ${
                  selectedCategory === 'all' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                الكل
              </button>
              <button
                onClick={() => setSelectedCategory('cars')}
                className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap font-medium ${
                  selectedCategory === 'cars' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                سيارات
              </button>
              <button
                onClick={() => setSelectedCategory('trucks')}
                className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap font-medium ${
                  selectedCategory === 'trucks' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                تريلات ديزل
              </button>
              <button
                onClick={() => setSelectedCategory('heavy_machinery')}
                className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap font-medium ${
                  selectedCategory === 'heavy_machinery' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                شيولات ومعدات
              </button>
              <button
                onClick={() => setSelectedCategory('scrap_metals')}
                className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap font-medium ${
                  selectedCategory === 'scrap_metals' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                سكراب ومعادن
              </button>
            </div>
          </div>

        </div>

        {/* Stores Grid */}
        <div className="p-6 max-h-[65vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredStores.map((store) => {
            const storeStatus = evaluateStoreOpenStatus(store);
            const whatsappLink = `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(
              `السلام عليكم، أتواصل معك عبر متجرك في منصة قطعة بخصوص قطع الغيار المتوفرة لديكم في ${store.nameAr}`
            )}`;

            return (
              <div
                key={store.id}
                className="bg-slate-950 border border-slate-800 hover:border-amber-500/40 rounded-xl p-5 flex flex-col justify-between space-y-3 transition-all duration-200"
              >
                
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-1.5">
                        <span>{store.nameAr}</span>
                        {store.verified && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        )}
                      </h3>
                      <span className="text-[11px] font-mono text-slate-500">{store.licenseNumber}</span>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded border ${
                          storeStatus.isOpen
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                        }`}
                      >
                        <Clock className="w-3 h-3" />
                        {lang === 'ar' ? storeStatus.statusLabelAr : storeStatus.statusLabelEn}
                      </span>
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                        {store.categoryLabelAr}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 my-1.5">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>{store.city} · {store.district}</span>
                    </span>
                    <span className="flex items-center gap-1 text-[11px] text-slate-300">
                      <Clock className="w-3 h-3 text-amber-500 shrink-0" />
                      <span>{lang === 'ar' ? storeStatus.scheduleSummaryAr : storeStatus.scheduleSummaryEn}</span>
                    </span>
                  </div>

                  {/* Store Rating & Interactive 1-5 Stars */}
                  {(() => {
                    const avg = typeof store.averageRating === 'number' ? store.averageRating : store.rating;
                    const count = typeof store.ratingCount === 'number' ? store.ratingCount : store.reviewsCount;
                    const userRating = userStoreRatings[store.id];
                    const hovered = hoveredRatings[store.id] || 0;
                    const activePreview = hovered > 0 ? hovered : (userRating || 0);

                    return (
                      <div className="flex flex-wrap items-center justify-between gap-2 my-2 px-3 py-2 rounded-lg bg-slate-900/70 border border-slate-800/80">
                        <div className="flex items-center gap-1.5">
                          <div className="flex items-center gap-0.5" dir="ltr">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`w-3.5 h-3.5 ${
                                  star <= Math.round(avg)
                                    ? 'text-amber-400 fill-amber-400'
                                    : 'text-slate-600'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="font-mono font-bold text-amber-400 text-xs tabular-nums" dir="ltr">
                            {avg.toFixed(1)}
                          </span>
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            {lang === 'ar' ? `(${count} مقيّم)` : `(${count})`}
                          </span>
                        </div>

                        {onRateStore && (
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
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => onRateStore(store.id, star)}
                                onMouseEnter={() => setHoveredRatings((prev) => ({ ...prev, [store.id]: star }))}
                                aria-label={lang === 'ar' ? `تقييم ${star} من 5` : `Rate ${star} of 5`}
                                className="p-0.5 cursor-pointer hover:scale-110 transition-transform"
                              >
                                <Star
                                  className={`w-3.5 h-3.5 ${
                                    star <= activePreview
                                      ? 'text-amber-400 fill-amber-400'
                                      : 'text-slate-600 hover:text-amber-300'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <p className="text-xs text-slate-300 leading-relaxed line-clamp-2 my-2">
                    {store.descriptionAr}
                  </p>

                  {/* Specialties tags */}
                  <div className="flex flex-wrap gap-1 mt-2">
                    {store.specialties.map((spec, i) => (
                      <span key={i} className="text-[10px] text-slate-400 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <button
                    onClick={() => {
                      onFilterByStore(store.id);
                      onClose();
                    }}
                    className="px-3 py-1.5 text-xs font-bold text-amber-400 bg-slate-900 hover:bg-amber-400 hover:text-slate-950 rounded-lg transition-colors cursor-pointer"
                  >
                    {lang === 'ar' ? 'عرض إعلانات المتجر' : 'View Store Ads'}
                  </button>

                  <div className="flex items-center gap-1.5">
                    {onToggleFavoriteStore && (
                      <button
                        type="button"
                        onClick={() => onToggleFavoriteStore(store)}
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

        <div className="px-5 pb-5">
          <OwnershipBadgeStrip lang={lang} />
        </div>
      </div>
    </div>
  );
};
