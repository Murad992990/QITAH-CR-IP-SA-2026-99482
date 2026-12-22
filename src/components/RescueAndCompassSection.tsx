import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  Compass,
  Navigation,
  Wrench,
  Truck,
  PhoneCall,
  MapPin,
  LocateFixed,
  PlusCircle,
  ShieldAlert,
  Copy,
  Check,
  Clock,
  Star,
  ExternalLink,
  Loader2,
  Search,
  Send,
  LifeBuoy,
} from 'lucide-react';
import { RescueProvider, RescueRequest, RescueServiceType } from '../types';
import { SAUDI_EMERGENCY_NUMBERS } from '../data/rescueData';

const RescueMapController: React.FC<{
  userCoords: { lat: number; lng: number };
  lang: 'ar' | 'en';
}> = ({ userCoords, lang }) => {
  const map = useMap();
  const status = useApiLoadingStatus();

  useEffect(() => {
    if (map) {
      map.panTo(userCoords);
    }
  }, [map, userCoords]);

  if (status !== APILoadingStatus.FAILED && status !== APILoadingStatus.AUTH_FAILURE) {
    return null;
  }

  return (
    <div className="absolute inset-x-3 top-3 z-20 rounded-xl bg-rose-950/90 border border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-100 shadow-lg">
      {lang === 'ar'
        ? 'تعذر تحميل خريطة أسعفني التفاعلية. يرجى التحقق من الاتصال أو إعدادات مفتاح الخرائط.'
        : 'Unable to load the rescue map. Please check your network or API key settings.'}
    </div>
  );
};
import {
  calculateBearingDegrees,
  calculateDistanceKm,
  formatDistanceLabel,
  getArabicCardinalDirection,
} from '../lib/geoCompass';

interface RescueAndCompassSectionProps {
  lang: 'ar' | 'en';
  providers: RescueProvider[];
  rescueRequests: RescueRequest[];
  onRegisterProvider: (provider: RescueProvider) => void;
  onCreateRescueRequest: (reqItem: RescueRequest) => void;
  onUpdateRescueStatus?: (requestId: string, status: RescueRequest['status']) => void;
}

type ActiveWorkspaceTab = 'nearby' | 'flatbed' | 'register' | 'emergency';
type ServiceFilter = 'all' | RescueServiceType | 'open24';

const CITY_ANCHORS: Array<{ nameAr: string; lat: number; lng: number }> = [
  { nameAr: 'الرياض', lat: 24.7136, lng: 46.6753 },
  { nameAr: 'جدة', lat: 21.5433, lng: 39.1728 },
  { nameAr: 'الدمام', lat: 26.4207, lng: 50.0888 },
  { nameAr: 'القصيم', lat: 26.326, lng: 43.975 },
  { nameAr: 'خميس مشيط', lat: 18.306, lng: 42.729 },
  { nameAr: 'مكة المكرمة', lat: 21.4225, lng: 39.8262 },
  { nameAr: 'المدينة المنورة', lat: 24.4672, lng: 39.6112 },
];

function getServiceTypeLabel(type: RescueServiceType, lang: 'ar' | 'en'): string {
  switch (type) {
    case 'bansher':
      return lang === 'ar' ? 'بنشر وكفرات' : 'Tire Shop';
    case 'workshop':
      return lang === 'ar' ? 'ورشة صيانة' : 'Auto Workshop';
    case 'flatbed':
      return lang === 'ar' ? 'سطحة وونش (إنجاد)' : 'Flatbed & Winch';
    case 'mobile_mechanic':
      return lang === 'ar' ? 'ورشة متنقلة' : 'Mobile Mechanic';
  }
}

export const RescueAndCompassSection: React.FC<RescueAndCompassSectionProps> = ({
  lang,
  providers,
  rescueRequests,
  onRegisterProvider,
  onCreateRescueRequest,
  onUpdateRescueStatus,
}) => {
  const [activeTab, setActiveTab] = useState<ActiveWorkspaceTab>('nearby');
  const [serviceFilter, setServiceFilter] = useState<ServiceFilter>('all');

  // Geolocation & Street/Landmark State (default: Riyadh center)
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number }>({
    lat: 24.7136,
    lng: 46.6753,
  });
  const [hasLiveGps, setHasLiveGps] = useState(false);
  const [gpsAccuracyM, setGpsAccuracyM] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Street & Landmark Description
  const [streetDescription, setStreetDescription] = useState<string>(
    'طريق الملك فهد - وسط الرياض (اضغط تحديث الموقع للتعرف التلقائي على الشارع)'
  );
  const [nearestLandmark, setNearestLandmark] = useState<string>(
    'بالقرب من تقاطعات الطرق الرئيسية — استخدم زر تحديد الموقع لتوصيف أقرب معلم فعلي'
  );
  const [plusCode, setPlusCode] = useState<string>('');
  const [landmarkSources, setLandmarkSources] = useState<Array<{ title: string; uri: string }>>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Live Compass State
  const [headingDeg, setHeadingDeg] = useState<number>(0);
  const [compassSensorActive, setCompassSensorActive] = useState(false);
  const [compassNotice, setCompassNotice] = useState<string | null>(null);
  const [targetProviderId, setTargetProviderId] = useState<string | null>(null);

  // Google Maps API Key & Grounding Quick Search
  const [mapsApiKey, setMapsApiKey] = useState<string>(() => {
    const envKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    if (envKey && envKey !== 'MY_GOOGLE_MAPS_API_KEY') return envKey;
    return '';
  });
  const [selectedMapProviderId, setSelectedMapProviderId] = useState<string | null>(null);
  const [groundingLoading, setGroundingLoading] = useState(false);
  const [groundingResult, setGroundingResult] = useState<{
    text: string;
    mapSources: Array<{ title: string; uri: string }>;
  } | null>(null);

  // Flatbed / Winch Request Form
  const [reqName, setReqName] = useState('');
  const [reqPhone, setReqPhone] = useState('');
  const [reqVehicle, setReqVehicle] = useState('');
  const [reqIssueType, setReqIssueType] = useState<RescueRequest['issueType']>('flatbed');
  const [reqDetails, setReqDetails] = useState('');
  const [reqDestination, setReqDestination] = useState('');
  const [reqSuccess, setReqSuccess] = useState<RescueRequest | null>(null);

  // Free Provider Registration Form
  const [regName, setRegName] = useState('');
  const [regType, setRegType] = useState<RescueServiceType>('workshop');
  const [regCity, setRegCity] = useState('الرياض');
  const [regDistrict, setRegDistrict] = useState('');
  const [regStreet, setRegStreet] = useState('');
  const [regLandmark, setRegLandmark] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regServices, setRegServices] = useState('');
  const [regIs24h, setRegIs24h] = useState(true);
  const [regCoords, setRegCoords] = useState<{ lat: number; lng: number }>({
    lat: 24.7136,
    lng: 46.6753,
  });
  const [regSubmitted, setRegSubmitted] = useState(false);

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
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [mapsApiKey]);

  // Listen to DeviceOrientation when activated
  useEffect(() => {
    if (!compassSensorActive) return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      const webkitHeading = (event as any).webkitCompassHeading;
      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        setHeadingDeg(Math.round(webkitHeading));
      } else if (typeof event.alpha === 'number' && !Number.isNaN(event.alpha)) {
        // Convert alpha counter-clockwise to clockwise compass bearing
        const cw = (360 - event.alpha) % 360;
        setHeadingDeg(Math.round(cw));
      }
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, [compassSensorActive]);

  const activateCompassSensor = async () => {
    setCompassNotice(null);
    try {
      const DeviceOrientationEvt = window.DeviceOrientationEvent as any;
      if (DeviceOrientationEvt && typeof DeviceOrientationEvt.requestPermission === 'function') {
        const perm = await DeviceOrientationEvt.requestPermission();
        if (perm !== 'granted') {
          setCompassNotice(
            lang === 'ar'
              ? 'يرجى السماح بصلاحية مستشعر الحركة لتشغيل البوصلة الحية، أو استخدام المؤشر اليدوي بالأسفل.'
              : 'Please allow motion sensor permission or use the manual bearing control.'
          );
          return;
        }
      }
      setCompassSensorActive(true);
      setCompassNotice(
        lang === 'ar'
          ? 'تم تفعيل مستشعر البوصلة. وجّه جهازك لمعرفة الشمال واتجاه أقرب خدمة.'
          : 'Compass sensor active. Rotate device to align North and target bearing.'
      );
    } catch {
      setCompassSensorActive(true);
      setCompassNotice(
        lang === 'ar'
          ? 'تعمل البوصلة الآن (يمكنك أيضاً تحريك شريط المعايرة على أجهزة الكمبيوتر).'
          : 'Compass active (use calibration slider on desktop).'
      );
    }
  };

  const describeCoordinates = useCallback(async (lat: number, lng: number) => {
    try {
      const res = await fetch('/api/rescue/describe-location', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latitude: lat, longitude: lng }),
      });
      if (res.status === 429) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      if (data?.mapsQuotaExceeded || data?.error?.status === 'RESOURCE_EXHAUSTED') {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      const fullStreet = [data.streetName, data.district, data.city].filter(Boolean).join(' · ');
      if (fullStreet) setStreetDescription(fullStreet);
      if (data.landmarkDescription) setNearestLandmark(data.landmarkDescription);
      if (data.plusCode) setPlusCode(data.plusCode);
      if (Array.isArray(data.mapSources)) setLandmarkSources(data.mapSources);
    } catch {
      // silent fallback keeps coordinates visible
    }
  }, []);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setLocationError(
        lang === 'ar' ? 'المتصفح لا يدعم تحديد الموقع الجغرافي.' : 'Geolocation is not supported.'
      );
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextCoords = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        };
        setUserCoords(nextCoords);
        setRegCoords(nextCoords);
        setHasLiveGps(true);
        setGpsAccuracyM(Math.round(pos.coords.accuracy));
        if (typeof pos.coords.heading === 'number' && !Number.isNaN(pos.coords.heading)) {
          setHeadingDeg(Math.round(pos.coords.heading));
        }
        await describeCoordinates(nextCoords.lat, nextCoords.lng);
        setLocating(false);
      },
      () => {
        setLocating(false);
        setLocationError(
          lang === 'ar'
            ? 'تعذر الوصول لموقعك التلقائي. يمكنك اختيار مدينتك مباشرة أو السماح بالموقع من المتصفح.'
            : 'Unable to read GPS location. Select your city below or grant permission.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSelectCityAnchor = async (anchor: { nameAr: string; lat: number; lng: number }) => {
    setUserCoords({ lat: anchor.lat, lng: anchor.lng });
    setHasLiveGps(false);
    setLocating(true);
    setStreetDescription(`${anchor.nameAr} · النطاق المركزي`);
    await describeCoordinates(anchor.lat, anchor.lng);
    setLocating(false);
  };

  // Enrich providers with distance & bearing from userCoords
  const enrichedProviders = useMemo(() => {
    return providers
      .map((p) => {
        const distanceKm = calculateDistanceKm(userCoords.lat, userCoords.lng, p.lat, p.lng);
        const bearingDeg = calculateBearingDegrees(userCoords.lat, userCoords.lng, p.lat, p.lng);
        const cardinal = getArabicCardinalDirection(bearingDeg);
        return {
          ...p,
          distanceKm,
          bearingDeg,
          cardinal,
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [providers, userCoords]);

  const filteredProviders = useMemo(() => {
    return enrichedProviders.filter((p) => {
      if (serviceFilter === 'all') return true;
      if (serviceFilter === 'open24') return p.is24Hours;
      return p.serviceType === serviceFilter;
    });
  }, [enrichedProviders, serviceFilter]);

  const activeTargetProvider = useMemo(() => {
    if (targetProviderId) {
      const found = enrichedProviders.find((p) => p.id === targetProviderId);
      if (found) return found;
    }
    return filteredProviders[0] || enrichedProviders[0] || null;
  }, [targetProviderId, enrichedProviders, filteredProviders]);

  const selectedMapProvider = useMemo(() => {
    if (!selectedMapProviderId) return null;
    return enrichedProviders.find((p) => p.id === selectedMapProviderId) || null;
  }, [selectedMapProviderId, enrichedProviders]);

  const currentHeadingInfo = useMemo(() => getArabicCardinalDirection(headingDeg), [headingDeg]);

  // Relative angle of the selected target relative to the user's current heading
  const targetRelativeAngle = useMemo(() => {
    if (!activeTargetProvider) return 0;
    return (activeTargetProvider.bearingDeg - headingDeg + 360) % 360;
  }, [activeTargetProvider, headingDeg]);

  const handleCopyText = (key: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const shareableLocationText = useMemo(() => {
    return `موقعي الحالي على منصة قطعة (أسعفني):\n📍 الشارع: ${streetDescription}\n🏛️ أقرب معلم: ${nearestLandmark}\n🧭 الإحداثيات: ${userCoords.lat}, ${userCoords.lng}\n🗺️ رابط الخريطة: https://maps.google.com/?q=${userCoords.lat},${userCoords.lng}`;
  }, [streetDescription, nearestLandmark, userCoords]);

  const runLiveMapsGroundSearch = async (queryText: string) => {
    setGroundingLoading(true);
    try {
      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', text: queryText }],
          model: 'gemini-4-hydrogen',
          groundingMode: 'maps',
          latLng: { latitude: userCoords.lat, longitude: userCoords.lng },
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setGroundingResult({
          text: data.text || '',
          mapSources: data.mapSources || [],
        });
      }
    } catch {
      // ignore offline
    } finally {
      setGroundingLoading(false);
    }
  };

  const handleSubmitFlatbedRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqName.trim() || !reqPhone.trim() || !reqVehicle.trim()) return;

    const newReq: RescueRequest = {
      id: `req-${Date.now()}`,
      requesterName: reqName.trim(),
      phone: reqPhone.trim(),
      vehicleInfo: reqVehicle.trim(),
      issueType: reqIssueType,
      issueDetails: reqDetails.trim() || 'طلب سطحة / إنقاذ طريق عاجل',
      lat: userCoords.lat,
      lng: userCoords.lng,
      streetDescription,
      nearestLandmark,
      destinationText: reqDestination.trim() || undefined,
      compassHeading: headingDeg,
      status: 'pending',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    onCreateRescueRequest(newReq);
    setReqSuccess(newReq);
  };

  const handleSubmitFreeProvider = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regPhone.trim() || !regCity.trim()) return;

    const servicesList = regServices
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const cleanPhone = regPhone.replace(/\D/g, '');
    const waPhone = cleanPhone.startsWith('05')
      ? `966${cleanPhone.slice(1)}`
      : cleanPhone.startsWith('966')
      ? cleanPhone
      : `966${cleanPhone}`;

    const newProvider: RescueProvider = {
      id: `rescue-${Date.now()}`,
      nameAr: regName.trim(),
      serviceType: regType,
      city: regCity.trim(),
      district: regDistrict.trim() || 'الحي الرئيسي',
      streetDescription: regStreet.trim() || 'على الطريق العام',
      nearestLandmark: regLandmark.trim() || 'قريب من الخدمات الرئيسية',
      phone: regPhone.trim(),
      whatsapp: waPhone,
      lat: regCoords.lat,
      lng: regCoords.lng,
      is24Hours: regIs24h,
      servicesOffered: servicesList.length > 0 ? servicesList : [getServiceTypeLabel(regType, 'ar')],
      freeRegistered: true,
      verified: false,
      rating: 5.0,
      ratingCount: 1,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    onRegisterProvider(newProvider);
    setRegSubmitted(true);
    setRegName('');
    setRegDistrict('');
    setRegStreet('');
    setRegLandmark('');
    setRegPhone('');
    setRegServices('');
    setTargetProviderId(newProvider.id);
    setTimeout(() => {
      setRegSubmitted(false);
      setActiveTab('nearby');
    }, 1800);
  };

  const nearestFlatbed = useMemo(
    () => enrichedProviders.find((p) => p.serviceType === 'flatbed') || enrichedProviders[0],
    [enrichedProviders]
  );

  return (
    <section
      id="rescue-compass"
      className="py-14 bg-slate-950 border-t border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-400">
              <LifeBuoy className="w-4 h-4 shrink-0" />
              <span>{lang === 'ar' ? 'الطوارئ والمساندة الميدانية' : 'ROADSIDE RESCUE & COMPASS'}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-emerald-400">
                {lang === 'ar' ? 'تسجيل مجاني للورش والبنشر والسطحات' : 'Free Workshop & Flatbed Listing'}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white text-balance">
              {lang === 'ar'
                ? 'خدمة «أسعفني» والبوصلة الذكية على الطريق'
                : 'As’efni Roadside Rescue & Live Compass'}
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              {lang === 'ar'
                ? 'حدّد اتجاهك بالبوصلة، تعرّف على اسم الشارع وأقرب معلم لك فوراً، اعثر على أقرب بنشر أو ورشة، اطلب سطحة أو ونش إنقاذ (إنجاد)، أو اتصل بأرقام الطرق والطوارئ بضغطة زر.'
                : 'Get your live compass bearing, street & nearest landmark description, locate the closest tire shop or workshop, request a flatbed/winch, or dial Saudi road emergency numbers.'}
            </p>
          </div>

          {/* Interactive Mode Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-900 border border-slate-800 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('nearby')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 transition-colors ${
                activeTab === 'nearby'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Navigation className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'ar' ? 'أقرب بنشر وورشة' : 'Nearby Help'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('flatbed')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 transition-colors ${
                activeTab === 'flatbed'
                  ? 'bg-rose-500 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Truck className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'ar' ? 'اطلب سطحة / إنجاد' : 'Request Flatbed'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('register')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 transition-colors ${
                activeTab === 'register'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'ar' ? 'سجّل ورشتك مجاناً' : 'Free Register'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('emergency')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 transition-colors ${
                activeTab === 'emergency'
                  ? 'bg-slate-100 text-slate-950'
                  : 'text-rose-400 hover:text-rose-300'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'ar' ? 'أرقام الطوارئ والطرق' : 'Emergency #'}</span>
            </button>
          </div>
        </div>

        {/* Top Live Compass + Street & Landmark Bar (Always Accessible) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left 5 Cols: Interactive Compass Rose */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-amber-400 shrink-0" />
                <h3 className="text-sm font-extrabold text-white">
                  {lang === 'ar' ? 'البوصلة وتحديد الاتجاه' : 'Live Road Compass'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => void activateCompassSensor()}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  compassSensorActive
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700'
                }`}
              >
                {compassSensorActive
                  ? lang === 'ar'
                    ? 'مستشعر البوصلة يعمل'
                    : 'Sensor Active'
                  : lang === 'ar'
                  ? 'تفعيل مستشعر الجوال'
                  : 'Enable Sensor'}
              </button>
            </div>

            {/* Precision SVG Compass Dial */}
            <div className="flex flex-col sm:flex-row items-center gap-5 py-1">
              <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
                <svg
                  viewBox="0 0 200 200"
                  className="w-full h-full"
                  aria-label={lang === 'ar' ? 'بوصلة الاتجاهات' : 'Compass Dial'}
                >
                  {/* Outer bezel */}
                  <circle
                    cx="100"
                    cy="100"
                    r="92"
                    fill="#020617"
                    stroke="#334155"
                    strokeWidth="2"
                  />
                  <circle
                    cx="100"
                    cy="100"
                    r="76"
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth="1"
                    strokeDasharray="3 4"
                  />

                  {/* Rotating Rose based on -headingDeg */}
                  <g
                    style={{
                      transform: `rotate(${-headingDeg}deg)`,
                      transformOrigin: '100px 100px',
                      transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  >
                    {/* Degree ticks */}
                    {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                      <line
                        key={deg}
                        x1="100"
                        y1="10"
                        x2="100"
                        y2={deg % 90 === 0 ? '20' : '16'}
                        stroke={deg === 0 ? '#f43f5e' : '#64748b'}
                        strokeWidth={deg % 90 === 0 ? '2.5' : '1.5'}
                        transform={`rotate(${deg} 100 100)`}
                      />
                    ))}

                    {/* Cardinal Letters */}
                    <text x="100" y="34" textAnchor="middle" fill="#f43f5e" fontSize="13" fontWeight="800">
                      {lang === 'ar' ? 'ش' : 'N'}
                    </text>
                    <text x="172" y="105" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="700">
                      {lang === 'ar' ? 'ق' : 'E'}
                    </text>
                    <text x="100" y="177" textAnchor="middle" fill="#94a3b8" fontSize="12" fontWeight="700">
                      {lang === 'ar' ? 'ج' : 'S'}
                    </text>
                    <text x="28" y="105" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="700">
                      {lang === 'ar' ? 'غ' : 'W'}
                    </text>

                    {/* North Needle */}
                    <polygon points="100,42 93,100 107,100" fill="#f43f5e" />
                    <polygon points="100,158 93,100 107,100" fill="#475569" />
                  </g>

                  {/* Target Provider Bearing Arrow */}
                  {activeTargetProvider && (
                    <g
                      style={{
                        transform: `rotate(${targetRelativeAngle}deg)`,
                        transformOrigin: '100px 100px',
                        transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                    >
                      <polygon points="100,16 94,30 106,30" fill="#f59e0b" />
                      <line
                        x1="100"
                        y1="30"
                        x2="100"
                        y2="52"
                        stroke="#f59e0b"
                        strokeWidth="2.5"
                        strokeDasharray="3 2"
                      />
                    </g>
                  )}

                  {/* Center Pivot */}
                  <circle cx="100" cy="100" r="6" fill="#f59e0b" stroke="#020617" strokeWidth="2" />
                </svg>
              </div>

              {/* Compass Digital Readout */}
              <div className="flex-1 w-full space-y-3">
                <div className="flex items-baseline justify-between border-b border-slate-800 pb-2.5">
                  <div>
                    <div className="text-xs text-slate-400">
                      {lang === 'ar' ? 'اتجاه البوصلة الحالي' : 'Current Heading'}
                    </div>
                    <div className="text-xl font-extrabold text-white mt-0.5">
                      {lang === 'ar' ? currentHeadingInfo.ar : currentHeadingInfo.en}
                    </div>
                  </div>
                  <div className="text-2xl font-mono tabular-nums font-extrabold text-amber-400" dir="ltr">
                    {headingDeg}°
                  </div>
                </div>

                {activeTargetProvider && (
                  <div className="space-y-1 text-xs">
                    <div className="text-slate-400">
                      {lang === 'ar' ? 'السهم الذهبي يتجه إلى:' : 'Target Bearing:'}
                    </div>
                    <div className="font-bold text-amber-400 line-clamp-1">
                      {activeTargetProvider.nameAr}
                    </div>
                    <div className="flex items-center gap-2 text-slate-300 font-mono tabular-nums">
                      <span>{formatDistanceLabel(activeTargetProvider.distanceKm, lang)}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span>
                        {Math.round(activeTargetProvider.bearingDeg)}° ({activeTargetProvider.cardinal.ar})
                      </span>
                    </div>
                  </div>
                )}

                {/* Desktop / Calibration Slider */}
                <div className="space-y-1 pt-1">
                  <label className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>{lang === 'ar' ? 'معايرة يدوية للزاوية:' : 'Manual Heading:'}</span>
                    <span className="font-mono tabular-nums text-slate-300">{headingDeg}°</span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={359}
                    value={headingDeg}
                    onChange={(e) => setHeadingDeg(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {compassNotice && (
              <p className="text-xs text-slate-400 leading-relaxed">{compassNotice}</p>
            )}
          </div>

          {/* Right 7 Cols: Street Name, Nearest Landmark & GPS Locator */}
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span>
                    {hasLiveGps
                      ? lang === 'ar'
                        ? `GPS فعّال (دقة ${gpsAccuracyM || 15} م)`
                        : `GPS Active (~${gpsAccuracyM || 15}m)`
                      : lang === 'ar'
                      ? 'الموقع الافتراضي (اضغط تحديد موقعي للتحديث)'
                      : 'Default Location (Click Locate Me)'}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-white mt-0.5">
                  {lang === 'ar' ? 'وصف الشارع وأقرب معلم لموقعك' : 'Your Street & Nearest Landmark'}
                </h3>
              </div>

              <button
                type="button"
                onClick={handleLocateMe}
                disabled={locating}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-2"
              >
                {locating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LocateFixed className="w-4 h-4" />
                )}
                <span>
                  {locating
                    ? lang === 'ar'
                      ? 'جاري تحديد موقعك والشارع...'
                      : 'Locating street...'
                    : lang === 'ar'
                    ? 'حدد موقعي والشارع وأقرب معلم'
                    : 'Locate Street & Landmark'}
                </span>
              </button>
            </div>

            {locationError && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl p-2.5">
                {locationError}
              </p>
            )}

            {/* Quick City Anchors when not using live GPS */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-400 ml-1">
                {lang === 'ar' ? 'أو اختر مدينتك:' : 'Or pick city:'}
              </span>
              {CITY_ANCHORS.map((anchor) => (
                <button
                  key={anchor.nameAr}
                  type="button"
                  onClick={() => void handleSelectCityAnchor(anchor)}
                  className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 hover:border-amber-500/40 text-xs text-slate-300 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {anchor.nameAr}
                </button>
              ))}
            </div>

            {/* Street & Nearest Landmark Readout */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 font-mono tabular-nums">
                <span>
                  LAT/LNG: {userCoords.lat.toFixed(5)}, {userCoords.lng.toFixed(5)}
                </span>
                {plusCode && <span>Plus Code: {plusCode}</span>}
              </div>

              <div className="space-y-1">
                <div className="text-xs font-bold text-amber-400">
                  {lang === 'ar' ? 'وصف الشارع والطريق:' : 'Street / Road:'}
                </div>
                <p className="text-sm font-bold text-white leading-relaxed">{streetDescription}</p>
              </div>

              <div className="space-y-1 pt-2 border-t border-slate-800/80">
                <div className="text-xs font-bold text-emerald-400">
                  {lang === 'ar' ? 'أقرب معلم بارز لك:' : 'Nearest Landmark:'}
                </div>
                <p className="text-xs sm:text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {nearestLandmark}
                </p>
              </div>

              {landmarkSources.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800/80">
                  {landmarkSources.slice(0, 4).map((src, i) => (
                    <a
                      key={i}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400 hover:text-emerald-300 underline"
                    >
                      <span>{src.title}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Copy / Share Location Actions */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleCopyText('loc', shareableLocationText)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
              >
                {copiedKey === 'loc' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-amber-400" />
                )}
                <span>
                  {copiedKey === 'loc'
                    ? lang === 'ar'
                      ? 'تم نسخ وصف الموقع!'
                      : 'Copied!'
                    : lang === 'ar'
                    ? 'نسخ وصف الشارع والمعلم'
                    : 'Copy Street & Coordinates'}
                </span>
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareableLocationText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white whitespace-nowrap shrink-0 flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'أرسل موقعي عبر واتساب' : 'Share via WhatsApp'}</span>
              </a>

              <button
                type="button"
                onClick={() => setActiveTab('flatbed')}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
              >
                <Truck className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'اطلب سطحة لهذا الموقع' : 'Send Flatbed Here'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* TAB 1: NEARBY WORKSHOPS, TIRE SHOPS & FLATBEDS + GOOGLE MAP */}
        {activeTab === 'nearby' && (
          <div className="space-y-6">
            {/* Service Type Filters */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all' as ServiceFilter, label: lang === 'ar' ? `الكل (${enrichedProviders.length})` : 'All' },
                  { id: 'bansher' as ServiceFilter, label: lang === 'ar' ? 'أقرب بنشر وكفرات' : 'Tire Shops' },
                  { id: 'workshop' as ServiceFilter, label: lang === 'ar' ? 'أقرب ورشة صيانة' : 'Workshops' },
                  { id: 'flatbed' as ServiceFilter, label: lang === 'ar' ? 'سطحات وونشات (إنجاد)' : 'Flatbeds & Winches' },
                  { id: 'mobile_mechanic' as ServiceFilter, label: lang === 'ar' ? 'ورشة متنقلة' : 'Mobile Mechanic' },
                  { id: 'open24' as ServiceFilter, label: lang === 'ar' ? 'مفتوح 24 ساعة' : 'Open 24/7' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setServiceFilter(tab.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      serviceFilter === tab.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('register')}
                className="px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'سجّل ورشتك أو بنشرك مجاناً' : 'Register Free'}</span>
              </button>
            </div>

            {/* Split Grid: Provider Cards Left + Interactive Google Map Right */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Nearest Sorted Cards */}
              <div className="lg:col-span-6 space-y-3 max-h-[540px] overflow-y-auto pr-1">
                {filteredProviders.map((prov, index) => {
                  const isTargeted = activeTargetProvider?.id === prov.id;
                  return (
                    <div
                      key={prov.id}
                      className={`bg-slate-900 rounded-2xl p-4 border transition-colors space-y-3 ${
                        isTargeted ? 'border-amber-500' : 'border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                            <span className="font-bold text-amber-400">
                              {index === 0 ? (lang === 'ar' ? 'الأقرب لك · ' : 'Nearest · ') : ''}
                              {getServiceTypeLabel(prov.serviceType, lang)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{prov.city}</span>
                            <span aria-hidden="true">·</span>
                            <span className={prov.is24Hours ? 'text-emerald-400 font-semibold' : 'text-slate-400'}>
                              {prov.is24Hours
                                ? lang === 'ar'
                                  ? 'مفتوح 24 ساعة'
                                  : 'Open 24h'
                                : prov.workingHours?.labelAr || 'ساعات العمل'}
                            </span>
                          </div>
                          <h4 className="text-base font-extrabold text-white">{prov.nameAr}</h4>
                        </div>

                        <div className="text-left rtl:text-right shrink-0">
                          <div className="text-sm font-mono tabular-nums font-extrabold text-amber-400">
                            {formatDistanceLabel(prov.distanceKm, lang)}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                            {Math.round(prov.bearingDeg)}° {prov.cardinal.ar}
                          </div>
                        </div>
                      </div>

                      <div className="text-xs text-slate-300 space-y-1">
                        <div>
                          <span className="text-slate-500">{lang === 'ar' ? 'الشارع: ' : 'Street: '}</span>
                          {prov.streetDescription}
                        </div>
                        <div>
                          <span className="text-slate-500">{lang === 'ar' ? 'أقرب معلم: ' : 'Landmark: '}</span>
                          {prov.nearestLandmark}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-xs">
                        <div className="flex items-center gap-2 text-slate-400">
                          <span className="inline-flex items-center gap-1 text-amber-400 font-bold font-mono tabular-nums">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {prov.rating.toFixed(1)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{prov.servicesOffered.slice(0, 2).join(' / ')}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setTargetProviderId(prov.id);
                              setSelectedMapProviderId(prov.id);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1"
                          >
                            <Compass className="w-3.5 h-3.5" />
                            <span>{lang === 'ar' ? 'توجيه البوصلة' : 'Point Compass'}</span>
                          </button>

                          <a
                            href={`tel:${prov.phone}`}
                            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold whitespace-nowrap shrink-0 flex items-center gap-1"
                          >
                            <PhoneCall className="w-3.5 h-3.5" />
                            <span className="font-mono tabular-nums">{prov.phone}</span>
                          </a>

                          <a
                            href={`https://wa.me/${prov.whatsapp}?text=${encodeURIComponent(
                              `السلام عليكم، وجدتكم عبر خدمة أسعفني في منصة قطعة وأحتاج مساعدة عند:\n${shareableLocationText}`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold whitespace-nowrap shrink-0"
                          >
                            {lang === 'ar' ? 'واتساب' : 'WhatsApp'}
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Interactive Google Map + Live Maps Grounding Search */}
              <div className="lg:col-span-6 space-y-4">
                <div className="relative h-[380px] w-full rounded-2xl overflow-hidden border border-slate-800 bg-slate-900">
                  {mapsApiKey ? (
                    <APIProvider apiKey={mapsApiKey} libraries={['marker']} language={lang} region="SA">
                      <RescueMapController userCoords={userCoords} lang={lang} />
                      <GoogleMap
                        mapId="DEMO_MAP_ID"
                        defaultCenter={userCoords}
                        defaultZoom={11}
                        gestureHandling="greedy"
                        colorScheme="DARK"
                        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                        className="w-full h-full"
                      >
                        {/* User Location Pin */}
                        <AdvancedMarker
                          position={userCoords}
                          title={lang === 'ar' ? 'موقعك الحالي' : 'Your Location'}
                        >
                          <Pin background="#f43f5e" borderColor="#ffffff" glyphColor="#ffffff" />
                        </AdvancedMarker>

                        {/* Rescue Providers Pins */}
                        {filteredProviders.map((prov) => (
                          <AdvancedMarker
                            key={prov.id}
                            position={{ lat: prov.lat, lng: prov.lng }}
                            title={prov.nameAr}
                            onClick={() => {
                              setSelectedMapProviderId(prov.id);
                              setTargetProviderId(prov.id);
                            }}
                          >
                            <Pin
                              background={prov.serviceType === 'flatbed' ? '#f59e0b' : '#10b981'}
                              borderColor="#0f172a"
                              glyphColor="#020617"
                            />
                          </AdvancedMarker>
                        ))}

                        {selectedMapProvider && (
                          <InfoWindow
                            position={{ lat: selectedMapProvider.lat, lng: selectedMapProvider.lng }}
                            onCloseClick={() => setSelectedMapProviderId(null)}
                          >
                            <div
                              className="p-1.5 min-w-[200px] text-slate-900 space-y-1.5"
                              dir={lang === 'ar' ? 'rtl' : 'ltr'}
                            >
                              <div className="font-extrabold text-sm">{selectedMapProvider.nameAr}</div>
                              <div className="text-xs text-slate-600">
                                {getServiceTypeLabel(selectedMapProvider.serviceType, lang)} ·{' '}
                                {formatDistanceLabel(selectedMapProvider.distanceKm, lang)}
                              </div>
                              <div className="text-[11px] text-slate-600">
                                {selectedMapProvider.streetDescription}
                              </div>
                              <div className="flex gap-1.5 pt-1">
                                <a
                                  href={`tel:${selectedMapProvider.phone}`}
                                  className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 text-xs font-bold"
                                >
                                  {lang === 'ar' ? 'اتصال' : 'Call'}
                                </a>
                                <a
                                  href={`https://maps.google.com/?q=${selectedMapProvider.lat},${selectedMapProvider.lng}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1 rounded bg-slate-900 text-white text-xs font-bold"
                                >
                                  {lang === 'ar' ? 'فتح الاتجاهات' : 'Directions'}
                                </a>
                              </div>
                            </div>
                          </InfoWindow>
                        )}
                      </GoogleMap>
                    </APIProvider>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-2">
                      <MapPin className="w-8 h-8 text-amber-500" />
                      <p className="text-sm text-slate-300 font-bold">
                        {lang === 'ar' ? 'جاري تحميل خريطة أسعفني التفاعلية...' : 'Loading Rescue Map...'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Live Google Maps Grounding Lookup */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-extrabold text-white flex items-center gap-1.5">
                      <Search className="w-3.5 h-3.5 text-emerald-400" />
                      <span>
                        {lang === 'ar'
                          ? 'بحث فوري في خرائط قوقل حول موقعك الحالي'
                          : 'Live Google Maps Search Around You'}
                      </span>
                    </h4>
                    {groundingLoading && <Loader2 className="w-4 h-4 animate-spin text-amber-400" />}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'أقرب بنشر كفرات مفتوح الآن حول موقعي',
                      'أقرب ورشة ميكانيكا وكهرباء سيارات حول موقعي',
                      'أقرب خدمة سطحة ونش إنقاذ سيارات حول موقعي',
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => void runLiveMapsGroundSearch(preset)}
                        className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-emerald-500/40 text-xs text-slate-200 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  {groundingResult && (
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                      <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                        {groundingResult.text}
                      </p>
                      {groundingResult.mapSources.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
                          {groundingResult.mapSources.map((src, i) => (
                            <a
                              key={i}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-300 hover:text-white"
                            >
                              <MapPin className="w-3 h-3" />
                              <span>{src.title}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: REQUEST FLATBED / WINCH (سطحات وونشات - خدمة إنجاد) */}
        {activeTab === 'flatbed' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSubmitFlatbedRequest}
              className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <div className="space-y-1">
                <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                  <Truck className="w-5 h-5 text-rose-400" />
                  <span>{lang === 'ar' ? 'طلب سطحة أو ونش إنقاذ (خدمة إنجاد)' : 'Request Flatbed / Winch'}</span>
                </h3>
                <p className="text-xs text-slate-400">
                  {lang === 'ar'
                    ? 'يتم إرفاق إحداثياتك واتجاه البوصلة ووصف الشارع وأقرب معلم تلقائياً مع الطلب لسرعة وصول السطحة.'
                    : 'Automatically includes GPS, compass heading, street & nearest landmark.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">
                    {lang === 'ar' ? 'نوع خدمة الإنجاد المطلوبة' : 'Service Type'}
                  </label>
                  <select
                    value={reqIssueType}
                    onChange={(e) => setReqIssueType(e.target.value as RescueRequest['issueType'])}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="flatbed">سطحة هيدروليك كاملة (نقل آمن)</option>
                    <option value="winch">ونش سحب وإنقاذ (تغريز / حادث)</option>
                    <option value="bansher">بنشر متنقل وتبديل كفرات</option>
                    <option value="battery">اشتراك بطارية / نفاد وقود</option>
                    <option value="mechanical">عطل ميكانيكي مفاجئ على الطريق</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">
                    {lang === 'ar' ? 'اسم السائق / طالب الخدمة' : 'Your Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={reqName}
                    onChange={(e) => setReqName(e.target.value)}
                    placeholder="مثال: فهد العتيبي"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">
                    {lang === 'ar' ? 'رقم الجوال للتواصل' : 'Mobile Number'}
                  </label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={reqPhone}
                    onChange={(e) => setReqPhone(e.target.value)}
                    placeholder="05XXXXXXXX"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">
                    {lang === 'ar' ? 'السيارة والموديل' : 'Vehicle & Year'}
                  </label>
                  <input
                    type="text"
                    required
                    value={reqVehicle}
                    onChange={(e) => setReqVehicle(e.target.value)}
                    placeholder="مثال: تويوتا كامري 2022 أو جيب لكزس"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">
                    {lang === 'ar' ? 'الوجهة المطلوبة (اختياري)' : 'Destination (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={reqDestination}
                    onChange={(e) => setReqDestination(e.target.value)}
                    placeholder="مثال: الصناعية القديمة أو تشاليح الحائر"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">
                    {lang === 'ar' ? 'تفاصيل إضافية' : 'Details'}
                  </label>
                  <input
                    type="text"
                    value={reqDetails}
                    onChange={(e) => setReqDetails(e.target.value)}
                    placeholder="مثال: السيارة بالمسار الأيمن، قير عالق على P"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 space-y-1">
                <div className="font-bold text-amber-400">
                  {lang === 'ar' ? 'الموقع المرفق مع الطلب:' : 'Attached Location:'}
                </div>
                <div>{streetDescription}</div>
                <div className="text-slate-400">{nearestLandmark}</div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-sm cursor-pointer flex items-center justify-center gap-2"
              >
                <Truck className="w-4 h-4" />
                <span>{lang === 'ar' ? 'تأكيد طلب السطحة وإرسال الموقع' : 'Confirm Flatbed Request'}</span>
              </button>
            </form>

            {/* Right Col: Dispatch Confirmation & Nearest Flatbeds */}
            <div className="lg:col-span-5 space-y-4">
              {reqSuccess && (
                <div className="bg-emerald-950/40 border border-emerald-500/40 rounded-2xl p-5 space-y-3">
                  <div className="text-sm font-extrabold text-emerald-400">
                    {lang === 'ar' ? 'تم تسجيل طلب الإنجاد بنجاح!' : 'Rescue Request Created!'}
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {lang === 'ar'
                      ? `رقم الطلب: ${reqSuccess.id}. يمكنك الآن إرسال تفاصيل الموقع مباشرة عبر واتساب لأقرب سطحة أو غرفة طوارئ المنصة:`
                      : `Request ID: ${reqSuccess.id}. Send directly via WhatsApp:`}
                  </p>
                  {nearestFlatbed && (
                    <a
                      href={`https://wa.me/${nearestFlatbed.whatsapp}?text=${encodeURIComponent(
                        `🚨 طلب سطحة / إنجاد عاجل عبر منصة قطعة:\nالاسم: ${reqSuccess.requesterName}\nالجوال: ${reqSuccess.phone}\nالمركبة: ${reqSuccess.vehicleInfo}\nالخدمة: ${reqSuccess.issueType}\nالشارع: ${reqSuccess.streetDescription}\nأقرب معلم: ${reqSuccess.nearestLandmark}\nالموقع: https://maps.google.com/?q=${reqSuccess.lat},${reqSuccess.lng}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      <span>إرسال الموقع مباشرة إلى ({nearestFlatbed.nameAr})</span>
                    </a>
                  )}
                </div>
              )}

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                <h4 className="text-sm font-extrabold text-white">
                  {lang === 'ar' ? 'أقرب السطحات والونشات المتاحة الآن' : 'Nearest Flatbeds & Winches'}
                </h4>
                <div className="space-y-2.5">
                  {enrichedProviders
                    .filter((p) => p.serviceType === 'flatbed' || p.serviceType === 'mobile_mechanic')
                    .slice(0, 4)
                    .map((p) => (
                      <div
                        key={p.id}
                        className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5">
                          <div className="text-xs font-bold text-white">{p.nameAr}</div>
                          <div className="text-[11px] text-slate-400">
                            {p.city} · {formatDistanceLabel(p.distanceKm, lang)}
                          </div>
                        </div>
                        <a
                          href={`tel:${p.phone}`}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-extrabold text-xs whitespace-nowrap shrink-0"
                        >
                          {p.phone}
                        </a>
                      </div>
                    ))}
                </div>

                {rescueRequests.length > 0 && (
                  <div className="pt-3 border-t border-slate-800 space-y-2.5">
                    <div className="text-xs font-bold text-slate-300">
                      {lang === 'ar' ? `طلباتك الأخيرة (${rescueRequests.length})` : 'Recent Requests'}
                    </div>
                    {rescueRequests.slice(0, 3).map((r) => {
                      const statusLabel =
                        r.status === 'completed'
                          ? lang === 'ar'
                            ? 'تم وصول السطحة'
                            : 'Arrived'
                          : r.status === 'dispatched'
                          ? lang === 'ar'
                            ? 'السطحة في الطريق'
                            : 'En Route'
                          : lang === 'ar'
                          ? 'قيد التوجيه'
                          : 'Pending';
                      const statusCls =
                        r.status === 'completed'
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : r.status === 'dispatched'
                          ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                          : 'bg-slate-800 text-slate-300 border-slate-700';

                      return (
                        <div key={r.id} className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-semibold text-white">{r.vehicleInfo}</span>
                            <span className={`px-2 py-0.5 text-[10px] font-bold rounded border shrink-0 ${statusCls}`}>
                              {statusLabel}
                            </span>
                          </div>
                          {onUpdateRescueStatus && (
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                              <button
                                type="button"
                                onClick={() => onUpdateRescueStatus(r.id, 'dispatched')}
                                className="px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 font-bold transition-colors cursor-pointer"
                              >
                                {lang === 'ar' ? 'تحركت السطحة 🛻' : 'Dispatched'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdateRescueStatus(r.id, 'completed')}
                                className="px-2 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 font-bold transition-colors cursor-pointer"
                              >
                                {lang === 'ar' ? 'تم وصول السطحة 📍' : 'Arrived'}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: FREE REGISTRATION FOR WORKSHOPS, BANSHER & FLATBEDS */}
        {activeTab === 'register' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSubmitFreeProvider}
              className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <div className="space-y-1">
                <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-emerald-400" />
                  <span>
                    {lang === 'ar'
                      ? 'تسجيل الورش والبنشر والسطحات مجاناً 100%'
                      : 'Free Registration for Workshops, Tire Shops & Flatbeds'}
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  {lang === 'ar'
                    ? 'سجّل موقع ورشتك أو بنشرك أو سطحتك مجاناً ليظهر للسائقين القريبين منك في خدمة «أسعفني» والبوصلة.'
                    : 'Register free so nearby stranded drivers can find and call you instantly.'}
                </p>
              </div>

              {regSubmitted && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs font-bold text-emerald-300">
                  {lang === 'ar'
                    ? 'تم تسجيل ورشتك/خدمتك مجاناً بنجاح! أصبحت ظاهرة الآن في قائمة أسعفني والخريطة.'
                    : 'Registered successfully! Now live on the Rescue map.'}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">اسم الورشة / البنشر / السطحة</label>
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="مثال: بنشر الفهد السريع أو سطحات النخبة"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">نوع الخدمة</label>
                  <select
                    value={regType}
                    onChange={(e) => setRegType(e.target.value as RescueServiceType)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="workshop">ورشة ميكانيكا وكهرباء سيارات</option>
                    <option value="bansher">بنشر وإصلاح كفرات (ثابت / متنقل)</option>
                    <option value="flatbed">سطحة / ونش إنقاذ (خدمة إنجاد)</option>
                    <option value="mobile_mechanic">ميكانيكي وكهربائي متنقل للطوارئ</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">المدينة</label>
                  <input
                    type="text"
                    required
                    value={regCity}
                    onChange={(e) => setRegCity(e.target.value)}
                    placeholder="الرياض / جدة / الدمام..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">الحي / المنطقة</label>
                  <input
                    type="text"
                    value={regDistrict}
                    onChange={(e) => setRegDistrict(e.target.value)}
                    placeholder="مثال: الصناعية القديمة أو حي النرجس"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">وصف الشارع</label>
                  <input
                    type="text"
                    value={regStreet}
                    onChange={(e) => setRegStreet(e.target.value)}
                    placeholder="مثال: طريق الدائري الشرقي مخرج 14"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">أقرب معلم</label>
                  <input
                    type="text"
                    value={regLandmark}
                    onChange={(e) => setRegLandmark(e.target.value)}
                    placeholder="مثال: بجوار محطة الدريس ومقابل المسجد"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">رقم الجوال والواتساب</label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="05XXXXXXXX"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">الخدمات المتوفرة (افصل بفاصلة)</label>
                  <input
                    type="text"
                    value={regServices}
                    onChange={(e) => setRegServices(e.target.value)}
                    placeholder="ترقيع، فحص كمبيوتر، سحب، بطاريات"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={regIs24h}
                    onChange={(e) => setRegIs24h(e.target.checked)}
                    className="w-4 h-4 accent-emerald-500"
                  />
                  <span>متاح لخدمة الطوارئ 24 ساعة</span>
                </label>

                <button
                  type="button"
                  onClick={handleLocateMe}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-400 cursor-pointer flex items-center gap-1.5"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  <span className="font-mono tabular-nums">
                    إحداثيات التسجيل: {regCoords.lat.toFixed(4)}, {regCoords.lng.toFixed(4)}
                  </span>
                </button>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm cursor-pointer"
              >
                تسجيل الورشة / البنشر / السطحة مجاناً الآن
              </button>
            </form>

            <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 text-xs text-slate-300 leading-relaxed">
              <h4 className="text-sm font-extrabold text-white">لماذا التسجيل في أسعفني مجاني؟</h4>
              <p>
                في منصة «قطعة» نوفر للورش ومحلات البنشر وسائقي السطحات والونشات إدراجاً مجانياً بالكامل ليصل إليهم المتعطلون عبر البوصلة وأقرب مسافة مباشرة بدون وسطاء.
              </p>
              <div className="space-y-1.5 pt-2 border-t border-slate-800 text-slate-400">
                <div>1. ظهور فوري على خريطة أسعفني التفاعلية.</div>
                <div>2. توجيه السائقين عبر البوصلة وحساب المسافة بالكيلومتر.</div>
                <div>3. استقبال طلبات السطحات والواتساب مباشرة على جوالك.</div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SAUDI EMERGENCY & HIGHWAY PATROL NUMBERS */}
        {activeTab === 'emergency' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-extrabold text-white">
                  {lang === 'ar'
                    ? 'أرقام الطرق والطوارئ الرسمية في المملكة العربية السعودية'
                    : 'Official Saudi Road & Emergency Numbers'}
                </h3>
                <p className="text-xs text-slate-400">
                  {lang === 'ar'
                    ? 'اتصال مباشر عند الحوادث أو الأعطال الخطرة على الطرق السريعة (مع إمكانية نسخ وصف شارعك أعلاه لإبلاغ الجهة المختصة).'
                    : 'Direct official dial links for accidents or highway emergencies.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {SAUDI_EMERGENCY_NUMBERS.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <h4 className="text-sm font-extrabold text-white">
                        {lang === 'ar' ? item.titleAr : item.titleEn}
                      </h4>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {lang === 'ar' ? item.descAr : item.descEn}
                      </p>
                    </div>
                    <span
                      dir="ltr"
                      className={`text-xl font-mono tabular-nums font-extrabold shrink-0 ${
                        item.priority === 'critical'
                          ? 'text-rose-400'
                          : item.priority === 'roads'
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {item.number}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                    <a
                      href={`tel:${item.number}`}
                      className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs flex items-center justify-center gap-1.5"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? `اتصال بـ ${item.number}` : `Call ${item.number}`}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyText(item.id, item.number)}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer flex items-center gap-1"
                    >
                      {copiedKey === item.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedKey === item.id ? 'تم' : 'نسخ'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
