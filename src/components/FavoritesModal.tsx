import React, { useState, useMemo } from 'react';
import {
  X,
  Heart,
  Trash2,
  Package,
  Building2,
  Tag,
  Cloud,
  CloudOff,
  LogIn,
  MapPin,
  ArrowUpLeft,
  ArrowUpRight,
  TrendingDown,
} from 'lucide-react';
import { AutoPart, ClassifiedAd, FavoriteItem, FavoriteItemType } from '../types';
import { useFirebase } from '../contexts/FirebaseContext';

interface FavoritesModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
  favorites: FavoriteItem[];
  parts?: AutoPart[];
  ads?: ClassifiedAd[];
  onRemoveFavorite: (item: FavoriteItem) => void;
  onOpenPart: (partId: string) => void;
  onOpenStore: (storeId: string) => void;
  onOpenAd: (adId: string) => void;
  onSimulateFavoritePriceDrop?: () => void;
}

export const FavoritesModal: React.FC<FavoritesModalProps> = ({
  isOpen,
  onClose,
  lang,
  favorites,
  parts = [],
  ads = [],
  onRemoveFavorite,
  onOpenPart,
  onOpenStore,
  onOpenAd,
  onSimulateFavoritePriceDrop,
}) => {
  const { user, authError, isSigningIn, signInWithGoogle } = useFirebase();
  const [activeTab, setActiveTab] = useState<'all' | FavoriteItemType>('all');

  const livePriceMap = useMemo(() => {
    const map = new Map<string, number>();
    parts.forEach((p) => map.set(`part__${p.id}`, p.price));
    ads.forEach((a) => map.set(`ad__${a.id}`, a.price));
    return map;
  }, [parts, ads]);

  const priceDropByFavId = useMemo(() => {
    const drops = new Map<
      string,
      { oldPrice: number; newPrice: number; savings: number; pct: number }
    >();
    favorites.forEach((fav) => {
      if (fav.itemType === 'store' || typeof fav.price !== 'number' || fav.price <= 0) return;
      const livePrice = livePriceMap.get(fav.id);
      if (typeof livePrice === 'number' && livePrice > 0 && livePrice < fav.price) {
        const savings = fav.price - livePrice;
        const pct = Math.max(1, Math.round((savings / fav.price) * 100));
        drops.set(fav.id, { oldPrice: fav.price, newPrice: livePrice, savings, pct });
      }
    });
    return drops;
  }, [favorites, livePriceMap]);

  const counts = useMemo(
    () => ({
      all: favorites.length,
      part: favorites.filter((f) => f.itemType === 'part').length,
      store: favorites.filter((f) => f.itemType === 'store').length,
      ad: favorites.filter((f) => f.itemType === 'ad').length,
    }),
    [favorites]
  );

  const filteredFavorites = useMemo(() => {
    if (activeTab === 'all') return favorites;
    return favorites.filter((f) => f.itemType === activeTab);
  }, [favorites, activeTab]);

  if (!isOpen) return null;

  const handleOpenItem = (item: FavoriteItem) => {
    onClose();
    if (item.itemType === 'part') {
      onOpenPart(item.itemId);
    } else if (item.itemType === 'store') {
      onOpenStore(item.itemId);
    } else {
      onOpenAd(item.itemId);
    }
  };

  const getTypeBadge = (type: FavoriteItemType) => {
    if (type === 'part') {
      return {
        label: lang === 'ar' ? 'قطعة غيار' : 'Spare Part',
        icon: Package,
        cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
      };
    }
    if (type === 'store') {
      return {
        label: lang === 'ar' ? 'متجر تشليح' : 'Yard Store',
        icon: Building2,
        cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      };
    }
    return {
      label: lang === 'ar' ? 'إعلان' : 'Classified Ad',
      icon: Tag,
      cls: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
    };
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <Heart className="w-5 h-5 fill-rose-500 text-rose-500" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                <span>{lang === 'ar' ? 'قائمة المفضلة المحفوظة' : 'Saved Favorites'}</span>
                <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-slate-800 text-amber-400 tabular-nums">
                  {favorites.length}
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                {lang === 'ar'
                  ? 'احفظ قطع الغيار ومتاجر التشاليح والإعلانات للرجوع إليها في أي وقت'
                  : 'Save spare parts, certified yard stores, and classifieds for quick access'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cross-Device Firebase Sync Banner */}
        <div
          className={`px-4 sm:px-6 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs ${
            user ? 'bg-emerald-500/10 text-emerald-300' : 'bg-amber-500/10 text-amber-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {user ? (
              <Cloud className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <CloudOff className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span>
              {user
                ? lang === 'ar'
                  ? `المزامنة السحابية مفعلة لحسابك (${user.displayName || user.email}) — مفضلتك محفوظة عبر جميع أجهزتك`
                  : `Cloud sync active for ${user.displayName || user.email} across all devices`
                : lang === 'ar'
                ? 'المفضلة محفوظة حالياً على هذا الجهاز فقط. سجّل دخولك عبر Google لمزامنتها تلقائياً عبر جميع أجهزتك.'
                : 'Saved locally on this device. Sign in with Google to sync across all your devices.'}
            </span>
          </div>

          {!user && (
            <button
              type="button"
              disabled={isSigningIn}
              onClick={() => void signInWithGoogle()}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'مزامنة عبر Google' : 'Sync with Google'}</span>
            </button>
          )}
        </div>

        {authError && !user && (
          <div className="px-4 sm:px-6 py-2.5 bg-amber-500/15 border-b border-amber-500/30 text-amber-300 text-xs font-semibold">
            {authError}
          </div>
        )}

        {/* Category Filter Tabs & Real-Time Price Watch Strip */}
        <div className="px-4 sm:px-6 pt-4 pb-3 bg-slate-950/60 border-b border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-900 rounded-xl border border-slate-800 text-xs">
              {(
                [
                  { id: 'all', labelAr: `الكل (${counts.all})`, labelEn: `All (${counts.all})` },
                  { id: 'part', labelAr: `قطع الغيار (${counts.part})`, labelEn: `Parts (${counts.part})` },
                  { id: 'store', labelAr: `متاجر التشاليح (${counts.store})`, labelEn: `Stores (${counts.store})` },
                  { id: 'ad', labelAr: `الإعلانات (${counts.ad})`, labelEn: `Ads (${counts.ad})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lang === 'ar' ? tab.labelAr : tab.labelEn}
                </button>
              ))}
            </div>

            {onSimulateFavoritePriceDrop && (counts.part > 0 || counts.ad > 0) && (
              <button
                type="button"
                onClick={onSimulateFavoritePriceDrop}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/30 font-bold text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <TrendingDown className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar' ? 'اختبار تنبيه انخفاض السعر' : 'Test Price-Drop Alert'}
                </span>
              </button>
            )}
          </div>

          {priceDropByFavId.size > 0 && (
            <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2 text-xs text-emerald-300 font-semibold">
              <TrendingDown className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {lang === 'ar'
                  ? `تنبيه فوري: انخفض سعر ${priceDropByFavId.size} من القطع/الإعلانات المحفوظة في مفضلتك!`
                  : `Live Price Alert: ${priceDropByFavId.size} saved item${priceDropByFavId.size === 1 ? '' : 's'} dropped in price!`}
              </span>
            </div>
          )}
        </div>

        {/* Saved Items List */}
        <div className="p-4 sm:p-6 max-h-[60vh] overflow-y-auto space-y-3">
          {filteredFavorites.length > 0 ? (
            filteredFavorites.map((item) => {
              const badge = getTypeBadge(item.itemType);
              const BadgeIcon = badge.icon;
              const priceDrop = priceDropByFavId.get(item.id);
              const unitLabel = item.priceUnitAr || (lang === 'ar' ? 'ر.س' : 'SAR');

              return (
                <div
                  key={item.id}
                  className={`bg-slate-950 border rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                    priceDrop
                      ? 'border-emerald-500/50 hover:border-emerald-400'
                      : 'border-slate-800 hover:border-amber-500/40'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={lang === 'ar' ? item.titleAr : item.titleEn || item.titleAr}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-xl object-cover border border-slate-800 shrink-0 bg-slate-900"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-amber-400 shrink-0">
                        <BadgeIcon className="w-6 h-6" />
                      </div>
                    )}

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded border ${badge.cls}`}
                        >
                          <BadgeIcon className="w-3 h-3 shrink-0" />
                          <span>{badge.label}</span>
                        </span>
                        {priceDrop && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold rounded border bg-emerald-500/15 text-emerald-300 border-emerald-500/40 tabular-nums">
                            <TrendingDown className="w-3 h-3 shrink-0" />
                            <span>
                              {lang === 'ar'
                                ? `انخفاض السعر -${priceDrop.pct}%`
                                : `Price Drop -${priceDrop.pct}%`}
                            </span>
                          </span>
                        )}
                        {item.city && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                            <MapPin className="w-3 h-3 text-amber-500 shrink-0" />
                            <span>{item.city}</span>
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-bold text-white truncate">
                        {lang === 'ar' ? item.titleAr : item.titleEn || item.titleAr}
                      </h3>

                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        {item.subtitleAr && (
                          <span className="text-slate-400 truncate max-w-xs">{item.subtitleAr}</span>
                        )}
                        {priceDrop ? (
                          <div className="flex flex-wrap items-center gap-2 tabular-nums">
                            <span className="font-mono font-extrabold text-emerald-400">
                              {priceDrop.newPrice.toLocaleString()} {unitLabel}
                            </span>
                            <span className="font-mono text-[11px] text-slate-500 line-through">
                              {priceDrop.oldPrice.toLocaleString()} {unitLabel}
                            </span>
                            <span className="text-[11px] font-bold text-emerald-300">
                              {lang === 'ar'
                                ? `(وفّر ${priceDrop.savings.toLocaleString()} ${unitLabel})`
                                : `(Save ${priceDrop.savings.toLocaleString()} ${unitLabel})`}
                            </span>
                          </div>
                        ) : (
                          typeof item.price === 'number' && (
                            <span className="font-mono font-extrabold text-amber-400 tabular-nums">
                              {item.price.toLocaleString()} {unitLabel}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => handleOpenItem(item)}
                      className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>
                        {item.itemType === 'store'
                          ? lang === 'ar'
                            ? 'عرض إعلانات المتجر'
                            : 'View Store Ads'
                          : lang === 'ar'
                          ? 'عرض التفاصيل'
                          : 'View Details'}
                      </span>
                      {lang === 'ar' ? (
                        <ArrowUpLeft className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveFavorite(item)}
                      className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/30 transition-colors cursor-pointer"
                      aria-label={lang === 'ar' ? 'إزالة من المفضلة' : 'Remove from favorites'}
                      title={lang === 'ar' ? 'إزالة من المفضلة' : 'Remove from favorites'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-12 px-4 bg-slate-950/60 border border-dashed border-slate-800 rounded-2xl space-y-3">
              <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mx-auto">
                <Heart className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-white">
                {lang === 'ar' ? 'قائمة المفضلة فارغة حالياً' : 'Your favorites list is empty'}
              </h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                {lang === 'ar'
                  ? 'اضغط على أيقونة القلب ❤️ بجانب أي قطعة غيار أو متجر تشليح أو إعلان لحفظه هنا والوصول إليه من أي جهاز.'
                  : 'Tap the heart icon ❤️ on any spare part, yard store, or classified ad to save it here.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
