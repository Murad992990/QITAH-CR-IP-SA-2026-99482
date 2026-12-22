import React, { useEffect, useMemo, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  MapPin,
  Star,
  Navigation,
  Search,
  ExternalLink,
  Compass,
  Loader2,
  Building2,
  Clock,
} from 'lucide-react';
import { YARD_DIRECTORIES } from '../data/partsData';
import { evaluateStoreOpenStatus } from '../lib/storeHours';
import { YardStore } from '../types';

interface MapLocationItem {
  id: string;
  kind: 'hub' | 'store';
  title: string;
  subtitle: string;
  city: string;
  position: { lat: number; lng: number };
  rating?: number;
  ratingCount?: number;
  verified?: boolean;
  storeId?: string;
  isOpen?: boolean;
  statusLabel?: string;
  scheduleSummary?: string;
}

interface TashaleehMapExplorerProps {
  lang: 'ar' | 'en';
  stores: YardStore[];
  onFilterByCity: (city: string) => void;
  onFilterByStore: (storeId: string) => void;
}

const CITY_BASE_COORDS: Array<{ keywords: string[]; lat: number; lng: number }> = [
  { keywords: ['الحائر', 'الرياض', 'riyadh'], lat: 24.427, lng: 46.842 },
  { keywords: ['بريمان', 'جدة', 'jeddah'], lat: 21.623, lng: 39.248 },
  { keywords: ['الدمام', 'الشرقية', 'dammam'], lat: 26.392, lng: 49.977 },
  { keywords: ['القصيم', 'بريدة', 'qassim'], lat: 26.326, lng: 43.975 },
  { keywords: ['خميس', 'أبها', 'khamis'], lat: 18.306, lng: 42.729 },
];

function resolveStoreCoords(city: string, district: string, index: number): { lat: number; lng: number } {
  const combined = `${city} ${district}`.toLowerCase();
  const matched = CITY_BASE_COORDS.find((c) => c.keywords.some((k) => combined.includes(k))) || CITY_BASE_COORDS[0];
  // Deterministic small offset so nearby stores don't overlap on the map
  const angle = (index + 1) * 1.35;
  const radius = 0.018 + (index % 3) * 0.012;
  return {
    lat: Number((matched.lat + Math.sin(angle) * radius).toFixed(5)),
    lng: Number((matched.lng + Math.cos(angle) * radius).toFixed(5)),
  };
}

const MapStatusBanner: React.FC<{ lang: 'ar' | 'en' }> = ({ lang }) => {
  const status = useApiLoadingStatus();
  if (status !== APILoadingStatus.FAILED && status !== APILoadingStatus.AUTH_FAILURE) {
    return null;
  }
  return (
    <div className="absolute inset-x-3 top-3 z-20 rounded-xl bg-rose-950/90 border border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-100 shadow-lg">
      {lang === 'ar'
        ? 'تعذر تحميل خرائط قوقل التفاعلية. يرجى التحقق من الشبكة أو صلاحيات مفتاح الخرائط.'
        : 'Unable to load Google Maps. Please check your network connection or API key configuration.'}
    </div>
  );
};

export const TashaleehMapExplorer: React.FC<TashaleehMapExplorerProps> = ({
  lang,
  stores,
  onFilterByCity,
  onFilterByStore,
}) => {
  const [mapsApiKey, setMapsApiKey] = useState<string>(() => {
    const envKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    if (envKey && envKey !== 'MY_GOOGLE_MAPS_API_KEY') return envKey;
    return '';
  });
  const [selectedLoc, setSelectedLoc] = useState<MapLocationItem | null>(null);

  // Maps Grounding AI search state
  const [groundingQuery, setGroundingQuery] = useState('أقرب تشاليح سيارات وورش فحص في الرياض');
  const [groundingLoading, setGroundingLoading] = useState(false);
  const [groundingResult, setGroundingResult] = useState<{
    text: string;
    mapSources: Array<{ title: string; uri: string }>;
    reviewSnippets: Array<{ placeTitle: string; snippet: string; uri?: string }>;
  } | null>(null);
  const [groundingError, setGroundingError] = useState<string | null>(null);

  useEffect(() => {
    if (mapsApiKey) return;
    let cancelled = false;
    fetch('/api/maps-config')
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data?.apiKey && data.apiKey !== 'MY_GOOGLE_MAPS_API_KEY') {
          setMapsApiKey(data.apiKey);
        }
      })
      .catch(() => {
        // silent fallback if offline
      });
    return () => {
      cancelled = true;
    };
  }, [mapsApiKey]);

  const mapLocations = useMemo<MapLocationItem[]>(() => {
    const hubMarkers: MapLocationItem[] = YARD_DIRECTORIES.map((yard, idx) => ({
      id: `hub-${yard.id}`,
      kind: 'hub',
      title: lang === 'ar' ? yard.nameAr : yard.nameEn,
      subtitle: `${yard.activeShops} ${lang === 'ar' ? 'ورشة ومتجر' : 'Active Shops'}`,
      city: yard.cityAr,
      position: resolveStoreCoords(yard.cityAr, yard.nameAr, idx * 2),
      verified: true,
    }));

    const storeMarkers: MapLocationItem[] = stores.map((store, idx) => {
      const status = evaluateStoreOpenStatus(store);
      return {
        id: `store-${store.id}`,
        kind: 'store',
        title: lang === 'ar' ? store.nameAr : store.nameEn || store.nameAr,
        subtitle: store.district || store.categoryLabelAr,
        city: store.city,
        position: resolveStoreCoords(store.city, store.district || '', idx + 3),
        rating: typeof store.averageRating === 'number' ? store.averageRating : store.rating,
        ratingCount: typeof store.ratingCount === 'number' ? store.ratingCount : store.reviewsCount,
        verified: store.verified,
        storeId: store.id,
        isOpen: status.isOpen,
        statusLabel: lang === 'ar' ? status.statusLabelAr : status.statusLabelEn,
        scheduleSummary: lang === 'ar' ? status.scheduleSummaryAr : status.scheduleSummaryEn,
      };
    });

    return [...hubMarkers, ...storeMarkers];
  }, [stores, lang]);

  const runMapsGroundingSearch = async (customQuery?: string) => {
    const q = (customQuery ?? groundingQuery).trim();
    if (!q || groundingLoading) return;

    setGroundingLoading(true);
    setGroundingError(null);

    let latLng: { latitude: number; longitude: number } | undefined;
    if (navigator.geolocation) {
      latLng = await new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
          () => resolve(undefined),
          { timeout: 4000 }
        );
      });
    }

    try {
      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', text: q }],
          model: 'gemini-4-hydrogen',
          groundingMode: 'maps',
          latLng,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Maps search failed');
      setGroundingResult({
        text: data.text || '',
        mapSources: data.mapSources || [],
        reviewSnippets: data.reviewSnippets || [],
      });
    } catch (err: any) {
      setGroundingError(err?.message || 'تعذر البحث في خرائط قوقل حالياً');
    } finally {
      setGroundingLoading(false);
    }
  };

  return (
    <div className="mt-12 pt-10 border-t border-slate-800 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-500 mb-1">
            <Compass className="w-4 h-4 text-amber-500" />
            <span>
              {lang === 'ar'
                ? 'خريطة التشاليح التفاعلية ونتائج خرائط قوقل'
                : 'Interactive Google Maps Yards & Maps Grounding'}
            </span>
          </div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-white">
            {lang === 'ar'
              ? 'استكشف مواقع التشاليح والمجمعات في المملكة'
              : 'Explore Kingdom Salvage Yards on Google Maps'}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
            <span>{lang === 'ar' ? 'مجمع تشاليح رئيسي' : 'Regional Hub'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
            <span>{lang === 'ar' ? 'متجر تشليح شريك' : 'Partner Yard Store'}</span>
          </span>
        </div>
      </div>

      {/* Interactive Google Map Container */}
      <div className="relative h-[430px] sm:h-[490px] w-full rounded-2xl overflow-hidden border border-slate-800 bg-slate-950">
        {mapsApiKey ? (
          <APIProvider apiKey={mapsApiKey} libraries={['marker']} language={lang} region="SA">
            <MapStatusBanner lang={lang} />
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={{ lat: 24.55, lng: 46.72 }}
              defaultZoom={5}
              gestureHandling="greedy"
              colorScheme="DARK"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              className="w-full h-full"
            >
              {mapLocations.map((loc) => (
                <AdvancedMarker
                  key={loc.id}
                  position={loc.position}
                  title={loc.title}
                  onClick={() => setSelectedLoc(loc)}
                >
                  <Pin
                    background={loc.kind === 'hub' ? '#f59e0b' : '#10b981'}
                    borderColor="#0f172a"
                    glyphColor="#020617"
                  />
                </AdvancedMarker>
              ))}

              {selectedLoc && (
                <InfoWindow
                  position={selectedLoc.position}
                  onCloseClick={() => setSelectedLoc(null)}
                >
                  <div className="p-1.5 min-w-[210px] text-slate-900 space-y-2" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                    <div className="font-extrabold text-sm flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>{selectedLoc.title}</span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {selectedLoc.city} · {selectedLoc.subtitle}
                    </p>
                    {selectedLoc.kind === 'store' && selectedLoc.statusLabel && (
                      <div className="space-y-0.5">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              selectedLoc.isOpen ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          />
                          <span className={selectedLoc.isOpen ? 'text-emerald-700' : 'text-rose-700'}>
                            {selectedLoc.statusLabel}
                          </span>
                        </div>
                        {selectedLoc.scheduleSummary && (
                          <div className="flex items-center gap-1 text-[10px] text-slate-500">
                            <Clock className="w-3 h-3 shrink-0" />
                            <span>{selectedLoc.scheduleSummary}</span>
                          </div>
                        )}
                      </div>
                    )}
                    {typeof selectedLoc.rating === 'number' && (
                      <div className="flex items-center gap-1 text-xs font-bold text-amber-700">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        <span dir="ltr">{selectedLoc.rating.toFixed(1)}</span>
                        <span className="text-slate-500 font-normal">
                          ({selectedLoc.ratingCount || 1} {lang === 'ar' ? 'مقيّم' : 'ratings'})
                        </span>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selectedLoc.storeId ? (
                        <button
                          type="button"
                          onClick={() => onFilterByStore(selectedLoc.storeId!)}
                          className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
                        >
                          {lang === 'ar' ? 'إعلانات المتجر' : 'Store Ads'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onFilterByCity(selectedLoc.city)}
                          className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
                        >
                          {lang === 'ar' ? 'تصفح مخزون المدينة' : 'Browse City'}
                        </button>
                      )}
                    </div>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          </APIProvider>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-2">
            <MapPin className="w-10 h-10 text-amber-500/60" />
            <p className="text-sm font-bold text-slate-300">
              {lang === 'ar' ? 'جاري تهيئة خرائط قوقل التفاعلية...' : 'Loading Interactive Google Map...'}
            </p>
          </div>
        )}
      </div>

      {/* Live Google Maps Grounding Lookup Panel */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Navigation className="w-4 h-4 text-emerald-400" />
              <span>
                {lang === 'ar'
                  ? 'البحث المكاني الفوري عبر Google Maps Grounding'
                  : 'Live Local Search with Google Maps Grounding'}
              </span>
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {lang === 'ar'
                ? 'ابحث عن أقرب تشاليح أو ورش فحص ديزل وهيدروليك حول موقعك مع روابط خرائط قوقل وتقييمات الزوار.'
                : 'Find nearby yards, workshops, and verified Google Maps links with visitor reviews.'}
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runMapsGroundingSearch();
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={groundingQuery}
            onChange={(e) => setGroundingQuery(e.target.value)}
            placeholder={lang === 'ar' ? 'ابحث عن أقرب تشليح أو ورشة...' : 'Search nearby yards or workshops...'}
            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={groundingLoading || !groundingQuery.trim()}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            {groundingLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>{lang === 'ar' ? 'بحث على الخرائط' : 'Search Maps'}</span>
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {[
            'أقرب تشاليح سيارات في الرياض الحائر',
            'تشاليح شاحنات ديزل مرسيدس أكتروس جدة بريمان',
            'ورش ومعدات ثقيلة كوماتسو في الدمام',
          ].map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setGroundingQuery(preset);
                void runMapsGroundingSearch(preset);
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-[11px] text-slate-300 hover:text-white cursor-pointer"
            >
              📍 {preset}
            </button>
          ))}
        </div>

        {groundingError && (
          <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl p-2.5">
            {groundingError}
          </p>
        )}

        {groundingResult && (
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
            <p className="text-xs sm:text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
              {groundingResult.text}
            </p>

            {groundingResult.mapSources.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-slate-800">
                <span className="text-[11px] font-bold text-emerald-400 block">
                  {lang === 'ar' ? 'روابط خرائط قوقل المباشرة:' : 'Google Maps Place Links:'}
                </span>
                <div className="flex flex-wrap gap-2">
                  {groundingResult.mapSources.map((src, i) => (
                    <a
                      key={i}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-300 hover:text-white hover:bg-emerald-500/20"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{src.title}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {groundingResult.reviewSnippets.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                {groundingResult.reviewSnippets.map((rev, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-amber-400">{rev.placeTitle}</span>
                      {rev.uri && (
                        <a
                          href={rev.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-emerald-400 hover:underline flex items-center gap-0.5"
                        >
                          <span>عرض</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <p className="text-slate-400 italic">"{rev.snippet}"</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
