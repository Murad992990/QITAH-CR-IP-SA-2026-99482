import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { HeroCompass } from './components/HeroCompass';
import { AppGuideSection } from './components/AppGuideSection';
import { ClassifiedsFeed } from './components/ClassifiedsFeed';
import { CatalogGrid } from './components/CatalogGrid';
import { PartDetailModal } from './components/PartDetailModal';
import { DispatchQuoteModal } from './components/DispatchQuoteModal';
import { OrderTrackerModal } from './components/OrderTrackerModal';
import { CartDrawer } from './components/CartDrawer';
import { TashaleehDirectory } from './components/TashaleehDirectory';
import { VinMatcherSection } from './components/VinMatcherSection';
import { SmartVoiceSearchModal } from './components/SmartVoiceSearchModal';
import { PostAdModal } from './components/PostAdModal';
import { CreateStoreModal } from './components/CreateStoreModal';
import { StoresDirectoryModal } from './components/StoresDirectoryModal';
import { ClassifiedDetailModal } from './components/ClassifiedDetailModal';
import { CommissionCalculatorModal } from './components/CommissionCalculatorModal';
import { OathPledgeModal } from './components/OathPledgeModal';
import { GooglePlayDownloadModal } from './components/GooglePlayDownloadModal';
import { LegalAndCopyrightModal } from './components/LegalAndCopyrightModal';
import { GoogleSearchConsoleModal } from './components/GoogleSearchConsoleModal';
import { StaffDirectorySection } from './components/StaffDirectorySection';
import { StaffDirectoryModal } from './components/StaffDirectoryModal';
import { AppGuideModal } from './components/AppGuideModal';
import { Footer } from './components/Footer';
import { GeminiChatbotModal } from './components/GeminiChatbotModal';
import { MediaStudioModal } from './components/MediaStudioModal';
import { Parts3DStudio, PartAssemblyId } from './components/Parts3DStudio';
import { RescueAndCompassSection } from './components/RescueAndCompassSection';
import { FavoritesModal } from './components/FavoritesModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PushNotificationToasts, PushNotificationsModal } from './components/PushNotificationsCenter';
import { OnboardingModal } from './components/OnboardingModal';
import { GoogleFormsModal } from './components/GoogleFormsModal';
import { GmailModal } from './components/GmailModal';
import { WorkstationLeftSidebar, WorkstationRightPane } from './components/WorkstationSidebars';
import { OwnershipBadgeStrip } from './components/OwnershipBadgeStrip';
import { useFirebase } from './contexts/FirebaseContext';
import { MessageSquare } from 'lucide-react';
import { INITIAL_PARTS, INITIAL_CLASSIFIEDS, INITIAL_STORES } from './data/partsData';
import { INITIAL_RESCUE_PROVIDERS } from './data/rescueData';
import { AutoPart, CartItem, ClassifiedAd, DiagnosticResult, FavoriteItem, MainCategory, OrderDetails, PushNotificationItem, RescueProvider, RescueRequest, SellerType, VinDecodedData, YardStore } from './types';
import { evaluateStoreOpenStatus } from './lib/storeHours';
import { applyUserRatingToDistribution } from './lib/storeRatings';

function loadStoredState<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [lang, setLang] = useState<'ar' | 'en'>(() => loadStoredState<'ar' | 'en'>('qitah_lang', 'ar'));
  const [themePreference, setThemePreference] = useState<'system' | 'dark' | 'light'>(() => {
    const stored = loadStoredState<'system' | 'dark' | 'light'>('qitah_theme_preference', 'system');
    return stored === 'dark' || stored === 'light' || stored === 'system' ? stored : 'system';
  });
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const resolvedTheme: 'dark' | 'light' =
    themePreference === 'system' ? (systemPrefersDark ? 'dark' : 'light') : themePreference;
  const [parts, setParts] = useState<AutoPart[]>(INITIAL_PARTS);
  const [classifiedAds, setClassifiedAds] = useState<ClassifiedAd[]>(() =>
    loadStoredState<ClassifiedAd[]>('qitah_classifieds', INITIAL_CLASSIFIEDS)
  );
  const [stores, setStores] = useState<YardStore[]>(() => {
    const loaded = loadStoredState<YardStore[]>('qitah_stores', INITIAL_STORES);
    const initialById = new Map(INITIAL_STORES.map((s) => [s.id, s]));
    const now = new Date();
    return loaded.map((store) => {
      const fallbackStore = initialById.get(store.id);
      const workingHours = store.workingHours || fallbackStore?.workingHours;
      const ratingDistribution = store.ratingDistribution || fallbackStore?.ratingDistribution;
      const hydrated: YardStore = {
        ...store,
        workingHours,
        ratingDistribution,
        averageRating: typeof store.averageRating === 'number' ? store.averageRating : (store.rating ?? 5.0),
        ratingCount: typeof store.ratingCount === 'number' ? store.ratingCount : (store.reviewsCount ?? 1),
      };
      const status = evaluateStoreOpenStatus(hydrated, now);
      return {
        ...hydrated,
        isOpen: typeof store.isOpen === 'boolean' && !workingHours ? store.isOpen : status.isOpen,
      };
    });
  });
  const [userStoreRatings, setUserStoreRatings] = useState<Record<string, number>>(() =>
    loadStoredState<Record<string, number>>('qitah_store_ratings', {})
  );
  const [cart, setCart] = useState<CartItem[]>(() =>
    loadStoredState<CartItem[]>('qitah_cart', [])
  );
  const [rescueProviders, setRescueProviders] = useState<RescueProvider[]>(() =>
    loadStoredState<RescueProvider[]>('qitah_rescue_providers', INITIAL_RESCUE_PROVIDERS)
  );
  const [rescueRequests, setRescueRequests] = useState<RescueRequest[]>(() =>
    loadStoredState<RescueRequest[]>('qitah_rescue_requests', [])
  );
  const [localFavorites, setLocalFavorites] = useState<FavoriteItem[]>(() =>
    loadStoredState<FavoriteItem[]>('qitah_favorites', [])
  );
  const syncedFavoritesUidRef = React.useRef<string | null>(null);
  
  // Catalog filter state
  const [selectedMake, setSelectedMake] = useState<string>('all');
  const [selectedModel, setSelectedModel] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCatalogCity, setSelectedCatalogCity] = useState<string>('all');

  // Classifieds cross-component filter state
  const [classifiedCategory, setClassifiedCategory] = useState<'all' | MainCategory>('all');
  const [classifiedCity, setClassifiedCity] = useState<string>('all');
  const [classifiedSearchQuery, setClassifiedSearchQuery] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = params.get('q') || params.get('title') || '';
      return raw.replace(/^web\+qitah:\/?\/?/i, '').trim();
    } catch {
      return '';
    }
  });
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(null);

  // Modals state
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isFavoritesOpen, setIsFavoritesOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isDispatchOpen, setIsDispatchOpen] = useState(false);
  const [isTrackerOpen, setIsTrackerOpen] = useState(false);
  const [isVoiceSearchOpen, setIsVoiceSearchOpen] = useState(false);
  const [isPostAdOpen, setIsPostAdOpen] = useState(false);
  const [isCreateStoreOpen, setIsCreateStoreOpen] = useState(false);
  const [isStoresDirectoryOpen, setIsStoresDirectoryOpen] = useState(false);
  const [isCommissionCalcOpen, setIsCommissionCalcOpen] = useState(false);
  const [isOathModalOpen, setIsOathModalOpen] = useState(false);
  const [isGooglePlayOpen, setIsGooglePlayOpen] = useState(false);
  const [isLegalCopyrightOpen, setIsLegalCopyrightOpen] = useState(false);
  const [isGoogleSearchOpen, setIsGoogleSearchOpen] = useState(false);
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isMediaStudioOpen, setIsMediaStudioOpen] = useState(false);
  const [is3DStudioOpen, setIs3DStudioOpen] = useState(false);
  const [selected3DAssembly, setSelected3DAssembly] = useState<PartAssemblyId>('turbocharger');
  const [selected3DPartTitle, setSelected3DPartTitle] = useState<string | null>(null);
  const [isGoogleFormsOpen, setIsGoogleFormsOpen] = useState(false);
  const [isGmailOpen, setIsGmailOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(false);
  const [oathSellerType, setOathSellerType] = useState<SellerType>('yard_store');
  const [lastIndividualPostTimestamp, setLastIndividualPostTimestamp] = useState<number | undefined>(() =>
    loadStoredState<number | undefined>('qitah_last_individual_post', undefined)
  );
  
  const [selectedPartForDetail, setSelectedPartForDetail] = useState<AutoPart | null>(null);
  const [selectedAdForDetail, setSelectedAdForDetail] = useState<ClassifiedAd | null>(null);
  const [latestOrder, setLatestOrder] = useState<OrderDetails | null>(() =>
    loadStoredState<OrderDetails | null>('qitah_latest_order', null)
  );
  const [notificationToast, setNotificationToast] = useState<string | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [notifications, setNotifications] = useState<PushNotificationItem[]>(() =>
    loadStoredState<PushNotificationItem[]>('qitah_push_notifications', [])
  );
  const [activePushToasts, setActivePushToasts] = useState<PushNotificationItem[]>([]);
  const orderTimersRef = React.useRef<number[]>([]);
  const rescueTimersRef = React.useRef<number[]>([]);
  const prevOrderStatusRef = React.useRef<string | null>(
    latestOrder ? `${latestOrder.orderNumber}:${latestOrder.status}` : null
  );
  const prevRescueStatusMapRef = React.useRef<Record<string, RescueRequest['status']>>({});
  const rescueBaselineInitializedRef = React.useRef(false);
  const notifiedPriceDropsRef = React.useRef<Record<string, number>>(
    loadStoredState<Record<string, number>>('qitah_notified_price_drops', {})
  );

  const {
    user,
    authError,
    clearAuthError,
    remoteStores,
    remoteAds,
    remoteUserRatings,
    remoteRescueProviders,
    remoteRescueRequests,
    remoteFavorites,
    remoteFavoritesLoaded,
    saveStoreToFirestore,
    rateStoreInFirestore,
    saveAdToFirestore,
    deleteAdFromFirestore,
    saveRescueProviderToFirestore,
    saveRescueRequestToFirestore,
    updateRescueRequestStatusInFirestore,
    toggleFavoriteInFirestore,
    syncLocalFavoritesToFirestore,
  } = useFirebase();

  // Merge local + Firestore stores/ads (Firestore takes precedence by ID)
  const mergedStores = React.useMemo(() => {
    const byId: Record<string, YardStore> = {};
    stores.forEach((s) => {
      byId[s.id] = s;
    });
    remoteStores.forEach((rs) => {
      const existing = byId[rs.id];
      byId[rs.id] = {
        ...existing,
        ...rs,
        workingHours: rs.workingHours || existing?.workingHours,
        ratingDistribution: rs.ratingDistribution || existing?.ratingDistribution,
      };
    });
    return Object.values(byId);
  }, [stores, remoteStores]);

  const mergedAds = React.useMemo(() => {
    const byId: Record<string, ClassifiedAd> = {};
    classifiedAds.forEach((a) => {
      byId[a.id] = a;
    });
    remoteAds.forEach((ra) => {
      byId[ra.id] = { ...byId[ra.id], ...ra };
    });
    return Object.values(byId);
  }, [classifiedAds, remoteAds]);

  const mergedUserStoreRatings = React.useMemo(
    () => ({ ...userStoreRatings, ...remoteUserRatings }),
    [userStoreRatings, remoteUserRatings]
  );

  const mergedRescueProviders = React.useMemo(() => {
    const byId: Record<string, RescueProvider> = {};
    rescueProviders.forEach((p) => {
      byId[p.id] = p;
    });
    remoteRescueProviders.forEach((rp) => {
      byId[rp.id] = { ...byId[rp.id], ...rp };
    });
    return Object.values(byId);
  }, [rescueProviders, remoteRescueProviders]);

  const mergedRescueRequests = React.useMemo(() => {
    const byId: Record<string, RescueRequest> = {};
    rescueRequests.forEach((r) => {
      byId[r.id] = r;
    });
    remoteRescueRequests.forEach((rr) => {
      byId[rr.id] = { ...byId[rr.id], ...rr };
    });
    return Object.values(byId);
  }, [rescueRequests, remoteRescueRequests]);

  // Sync document direction and lang
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem('qitah_lang', JSON.stringify(lang));
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  // Listen to OS system Dark/Light mode changes automatically
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemPrefersDark(mediaQuery.matches);

    const handleSystemChange = (event: MediaQueryListEvent) => {
      setSystemPrefersDark(event.matches);
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleSystemChange);
      return () => mediaQuery.removeEventListener('change', handleSystemChange);
    }
    mediaQuery.addListener(handleSystemChange);
    return () => mediaQuery.removeListener(handleSystemChange);
  }, []);

  // Apply resolved Dark/Light theme to <html>, theme-color meta, and persist preference
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(resolvedTheme);
    root.dataset.theme = resolvedTheme;
    root.style.colorScheme = resolvedTheme;

    const bgHex = resolvedTheme === 'dark' ? '#020617' : '#f8fafc';
    root.style.backgroundColor = bgHex;

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', bgHex);
    }
    const metaNav = document.querySelector('meta[name="msapplication-navbutton-color"]');
    if (metaNav) {
      metaNav.setAttribute('content', bgHex);
    }

    try {
      window.localStorage.setItem('qitah_theme_preference', JSON.stringify(themePreference));
    } catch {
      // ignore storage errors
    }
  }, [resolvedTheme, themePreference]);

  // Enforce direct fixed oversized typography scale across all pages and devices
  useEffect(() => {
    document.documentElement.style.fontSize = '26px';
  }, []);

  // Listen for Google Maps Platform quota exhaustion events (Tier 1 & Tier 2)
  useEffect(() => {
    const handleMapsQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleMapsQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleMapsQuotaExceeded);
  }, []);

  // Show user-friendly toast when Google Sign-In encounters a browser/network notice
  useEffect(() => {
    if (!authError) return;
    setNotificationToast(authError);
    const timer = window.setTimeout(() => {
      setNotificationToast(null);
      clearAuthError();
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [authError, clearAuthError]);

  // Persist user data safely
  useEffect(() => {
    try {
      window.localStorage.setItem('qitah_classifieds', JSON.stringify(classifiedAds));
    } catch {
      // ignore quota errors (e.g. large base64 images)
    }
  }, [classifiedAds]);

  useEffect(() => {
    try {
      window.localStorage.setItem('qitah_stores', JSON.stringify(stores));
    } catch {
      // ignore
    }
  }, [stores]);

  useEffect(() => {
    try {
      window.localStorage.setItem('qitah_store_ratings', JSON.stringify(userStoreRatings));
    } catch {
      // ignore
    }
  }, [userStoreRatings]);

  useEffect(() => {
    try {
      window.localStorage.setItem('qitah_cart', JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem('qitah_rescue_providers', JSON.stringify(rescueProviders));
    } catch {
      // ignore
    }
  }, [rescueProviders]);

  useEffect(() => {
    try {
      window.localStorage.setItem('qitah_rescue_requests', JSON.stringify(rescueRequests));
    } catch {
      // ignore
    }
  }, [rescueRequests]);

  useEffect(() => {
    try {
      window.localStorage.setItem('qitah_favorites', JSON.stringify(localFavorites));
    } catch {
      // ignore
    }
  }, [localFavorites]);

  // Sync guest favorites into Firebase Firestore once per authenticated session after snapshot loads
  useEffect(() => {
    if (!user) {
      syncedFavoritesUidRef.current = null;
      return;
    }
    if (!remoteFavoritesLoaded) return;
    if (syncedFavoritesUidRef.current === user.uid) return;
    syncedFavoritesUidRef.current = user.uid;

    const remoteIdSet = new Set(remoteFavorites.map((f) => f.id));
    const missingFromRemote = localFavorites.filter((f) => !remoteIdSet.has(f.id));
    if (missingFromRemote.length > 0) {
      void syncLocalFavoritesToFirestore(missingFromRemote);
    }
  }, [user, remoteFavorites, remoteFavoritesLoaded, localFavorites, syncLocalFavoritesToFirestore]);

  useEffect(() => {
    try {
      if (latestOrder) {
        window.localStorage.setItem('qitah_latest_order', JSON.stringify(latestOrder));
      }
    } catch {
      // ignore
    }
  }, [latestOrder]);

  useEffect(() => {
    try {
      if (lastIndividualPostTimestamp !== undefined) {
        window.localStorage.setItem('qitah_last_individual_post', JSON.stringify(lastIndividualPostTimestamp));
      }
    } catch {
      // ignore
    }
  }, [lastIndividualPostTimestamp]);

  useEffect(() => {
    try {
      window.localStorage.setItem('qitah_push_notifications', JSON.stringify(notifications.slice(0, 30)));
    } catch {
      // ignore
    }
  }, [notifications]);

  // Cleanup scheduled simulation timers on unmount
  useEffect(() => {
    return () => {
      orderTimersRef.current.forEach((t) => window.clearTimeout(t));
      rescueTimersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const pushLiveNotification = React.useCallback(
    (payload: Omit<PushNotificationItem, 'id' | 'createdAt' | 'read'>) => {
      const item: PushNotificationItem = {
        ...payload,
        id: `push-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => [item, ...prev].slice(0, 30));
      setActivePushToasts((prev) => [item, ...prev].slice(0, 3));
      window.setTimeout(() => {
        setActivePushToasts((prev) => prev.filter((t) => t.id !== item.id));
      }, 7500);

      // Forward to native OS/Android notification shade when permission is granted
      try {
        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          window.Notification.permission === 'granted'
        ) {
          const title = lang === 'ar' ? item.titleAr : item.titleEn;
          const body = lang === 'ar' ? item.bodyAr : item.bodyEn;
          new window.Notification(title, {
            body,
            icon: '/pwa-192x192.png',
            badge: '/pwa-192x192.png',
            tag: item.kind,
          });
        }
      } catch {
        // ignore notification errors on unsupported contexts
      }
    },
    [lang]
  );

  // Watch order status transitions and fire simulated Push Notification toast
  useEffect(() => {
    if (!latestOrder) return;
    const key = `${latestOrder.orderNumber}:${latestOrder.status}`;
    if (prevOrderStatusRef.current === key) return;
    prevOrderStatusRef.current = key;

    if (latestOrder.status === 'inspected') {
      pushLiveNotification({
        kind: 'order',
        titleAr: `تم اعتماد وفحص الطلب ${latestOrder.orderNumber}`,
        titleEn: `Order ${latestOrder.orderNumber} Inspected`,
        bodyAr: 'تمت مطابقة القطعة وفحصها بنجاح وجاري تجهيزها للشحن.',
        bodyEn: 'Part passed inspection and is being prepared for shipping.',
        statusLabelAr: 'تم الفحص',
        statusLabelEn: 'Inspected',
        tone: 'amber',
        actionTarget: 'tracker',
        referenceCode: latestOrder.trackingCode,
      });
    } else if (latestOrder.status === 'dispatched') {
      pushLiveNotification({
        kind: 'order',
        titleAr: `تم شحن الطلب ${latestOrder.orderNumber} 📦`,
        titleEn: `Order ${latestOrder.orderNumber} Shipped`,
        bodyAr: `انطلقت شحنتك عبر ${latestOrder.trackingCompany} باتجاه ${latestOrder.city}.`,
        bodyEn: `Your parcel was dispatched via ${latestOrder.trackingCompany} to ${latestOrder.city}.`,
        statusLabelAr: 'تم الشحن',
        statusLabelEn: 'Shipped',
        tone: 'amber',
        actionTarget: 'tracker',
        referenceCode: latestOrder.trackingCode,
      });
    } else if (latestOrder.status === 'in_transit') {
      pushLiveNotification({
        kind: 'order',
        titleAr: `شحنتك في الطريق إليك الآن 🚚`,
        titleEn: `Order ${latestOrder.orderNumber} In Transit`,
        bodyAr: `المندوب متجه حالياً لتوصيل طلبك في ${latestOrder.city}.`,
        bodyEn: `Courier is currently en route in ${latestOrder.city}.`,
        statusLabelAr: 'في الطريق',
        statusLabelEn: 'In Transit',
        tone: 'sky',
        actionTarget: 'tracker',
        referenceCode: latestOrder.trackingCode,
      });
    } else if (latestOrder.status === 'delivered') {
      pushLiveNotification({
        kind: 'order',
        titleAr: `تم تسليم الطلب ${latestOrder.orderNumber} بنجاح ✅`,
        titleEn: `Order ${latestOrder.orderNumber} Delivered`,
        bodyAr: 'بدأ ضمان التجربة لمدة 30 يوماً من لحظة الاستلام. بالبركة!',
        bodyEn: 'Your 30-day testing warranty is now active.',
        statusLabelAr: 'تم التسليم',
        statusLabelEn: 'Delivered',
        tone: 'emerald',
        actionTarget: 'tracker',
        referenceCode: latestOrder.trackingCode,
      });
    }
  }, [latestOrder, pushLiveNotification]);

  // Watch rescue/flatbed request status transitions (both local & Firestore)
  useEffect(() => {
    if (!rescueBaselineInitializedRef.current) {
      const initialMap: Record<string, RescueRequest['status']> = {};
      mergedRescueRequests.forEach((r) => {
        initialMap[r.id] = r.status;
      });
      prevRescueStatusMapRef.current = initialMap;
      rescueBaselineInitializedRef.current = true;
      return;
    }

    const nextMap: Record<string, RescueRequest['status']> = { ...prevRescueStatusMapRef.current };
    mergedRescueRequests.forEach((reqItem) => {
      const prevStatus = prevRescueStatusMapRef.current[reqItem.id];
      if (prevStatus === undefined) {
        nextMap[reqItem.id] = reqItem.status;
        if (reqItem.status === 'pending') {
          pushLiveNotification({
            kind: 'rescue',
            titleAr: 'تم استلام طلب السطحة والإنجاد 🚨',
            titleEn: 'Flatbed Rescue Request Received',
            bodyAr: `جاري توجيه أقرب سطحة لمركبتك (${reqItem.vehicleInfo}) — ${reqItem.streetDescription}`,
            bodyEn: `Dispatching nearest flatbed for ${reqItem.vehicleInfo}.`,
            statusLabelAr: 'طلب إنجاد',
            statusLabelEn: 'Pending',
            tone: 'rose',
            actionTarget: 'rescue',
          });
        }
        return;
      }

      if (prevStatus !== reqItem.status) {
        nextMap[reqItem.id] = reqItem.status;
        if (reqItem.status === 'dispatched') {
          pushLiveNotification({
            kind: 'rescue',
            titleAr: 'تحركت السطحة باتجاه موقعك الآن 🛻',
            titleEn: 'Flatbed En Route to You',
            bodyAr: `الكابتن في طريقه إلى (${reqItem.streetDescription}) لخدمة ${reqItem.vehicleInfo}.`,
            bodyEn: `Driver is heading to ${reqItem.streetDescription} for ${reqItem.vehicleInfo}.`,
            statusLabelAr: 'السطحة في الطريق',
            statusLabelEn: 'En Route',
            tone: 'amber',
            actionTarget: 'rescue',
          });
        } else if (reqItem.status === 'completed') {
          pushLiveNotification({
            kind: 'rescue',
            titleAr: 'تم وصول السطحة إلى موقعك بنجاح 📍',
            titleEn: 'Flatbed Has Arrived!',
            bodyAr: `وصلت السطحة الآن لمركبتك (${reqItem.vehicleInfo}) عند ${reqItem.nearestLandmark || reqItem.streetDescription}.`,
            bodyEn: `Your rescue flatbed arrived at ${reqItem.streetDescription}.`,
            statusLabelAr: 'تم وصول السطحة',
            statusLabelEn: 'Arrived',
            tone: 'emerald',
            actionTarget: 'rescue',
          });
        }
      }
    });
    prevRescueStatusMapRef.current = nextMap;
  }, [mergedRescueRequests, pushLiveNotification]);

  const markOnboardingSeen = React.useCallback(() => {
    try {
      window.localStorage.setItem('qitah_onboarding_completed', JSON.stringify(true));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleDismissOnboarding = React.useCallback(() => {
    markOnboardingSeen();
    setIsOnboardingOpen(false);
  }, [markOnboardingSeen]);

  const closeAllOverlays = React.useCallback(() => {
    setIsCartOpen(false);
    setIsFavoritesOpen(false);
    setIsNotificationsOpen(false);
    setIsDispatchOpen(false);
    setIsTrackerOpen(false);
    setIsVoiceSearchOpen(false);
    setIsPostAdOpen(false);
    setIsCreateStoreOpen(false);
    setIsStoresDirectoryOpen(false);
    setIsCommissionCalcOpen(false);
    setIsOathModalOpen(false);
    setIsGooglePlayOpen(false);
    setIsLegalCopyrightOpen(false);
    setIsGoogleSearchOpen(false);
    setIsStaffModalOpen(false);
    setIsGuideOpen(false);
    setIsChatbotOpen(false);
    setIsMediaStudioOpen(false);
    setIs3DStudioOpen(false);
    setIsGoogleFormsOpen(false);
    setIsGmailOpen(false);
    setIsOnboardingOpen((prev) => {
      if (prev) markOnboardingSeen();
      return false;
    });
    setSelectedPartForDetail(null);
    setSelectedAdForDetail(null);
  }, [markOnboardingSeen]);

  const hasAnyOverlayOpen =
    isCartOpen ||
    isFavoritesOpen ||
    isNotificationsOpen ||
    isDispatchOpen ||
    isTrackerOpen ||
    isVoiceSearchOpen ||
    isPostAdOpen ||
    isCreateStoreOpen ||
    isStoresDirectoryOpen ||
    isCommissionCalcOpen ||
    isOathModalOpen ||
    isGooglePlayOpen ||
    isLegalCopyrightOpen ||
    isGoogleSearchOpen ||
    isStaffModalOpen ||
    isGuideOpen ||
    isChatbotOpen ||
    isMediaStudioOpen ||
    is3DStudioOpen ||
    isGoogleFormsOpen ||
    isGmailOpen ||
    isOnboardingOpen ||
    Boolean(selectedPartForDetail) ||
    Boolean(selectedAdForDetail);

  const prevOverlayOpenRef = React.useRef(false);
  const closingViaPopstateRef = React.useRef(false);

  // Sync open modals/drawers with browser history so Android/iOS Back closes overlays without leaving the app
  useEffect(() => {
    const wasOpen = prevOverlayOpenRef.current;
    prevOverlayOpenRef.current = hasAnyOverlayOpen;

    if (!wasOpen && hasAnyOverlayOpen) {
      if (window.history.state?.qitahOverlay !== true) {
        window.history.pushState({ ...(window.history.state || {}), qitahOverlay: true }, '');
      }
    } else if (wasOpen && !hasAnyOverlayOpen) {
      if (closingViaPopstateRef.current) {
        closingViaPopstateRef.current = false;
      } else if (window.history.state?.qitahOverlay === true) {
        const nextState = { ...(window.history.state || {}) };
        delete nextState.qitahOverlay;
        window.history.replaceState(nextState, '');
      }
    }
  }, [hasAnyOverlayOpen]);

  useEffect(() => {
    const handlePopState = () => {
      if (prevOverlayOpenRef.current) {
        closingViaPopstateRef.current = true;
        closeAllOverlays();
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [closeAllOverlays]);

  // Escape key closes open modals/drawers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      closeAllOverlays();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeAllOverlays]);

  const showToast = (message: string) => {
    setNotificationToast(message);
    setTimeout(() => {
      setNotificationToast(null);
    }, 4000);
  };

  const toggleLang = () => {
    setLang(prev => prev === 'ar' ? 'en' : 'ar');
  };

  const toggleTheme = () => {
    const nextTheme: 'dark' | 'light' = resolvedTheme === 'dark' ? 'light' : 'dark';
    setThemePreference(nextTheme);
    showToast(
      nextTheme === 'light'
        ? lang === 'ar'
          ? 'تم التبديل إلى الوضع النهاري الفاتح ☀️'
          : 'Switched to Light Mode'
        : lang === 'ar'
        ? 'تم التبديل إلى الوضع الليلي الداكن 🌙'
        : 'Switched to Dark Mode'
    );
  };

  const handleFilterChange = (filters: { make?: string; model?: string; year?: string; category?: string; query?: string; city?: string }) => {
    if (filters.make !== undefined) setSelectedMake(filters.make);
    if (filters.model !== undefined) setSelectedModel(filters.model);
    if (filters.year !== undefined) setSelectedYear(filters.year);
    if (filters.category !== undefined) setSelectedCategory(filters.category);
    if (filters.city !== undefined) setSelectedCatalogCity(filters.city);
  };

  const handleVinMatched = (vinData: VinDecodedData) => {
    const normalizedMake = vinData.make.toLowerCase().includes('mercedes') ? 'mercedes' : vinData.make.toLowerCase();
    setSelectedMake(normalizedMake);
    setSelectedModel(vinData.model);
    setSelectedYear(vinData.year.toString());

    const catalogEl = document.getElementById('catalog');
    catalogEl?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAddToCart = (part: AutoPart, warrantyExtra: boolean = false) => {
    const extraPrice = warrantyExtra ? 120 : 0;
    const warrantyDays = warrantyExtra ? part.warrantyDays + 30 : part.warrantyDays;

    setCart(prev => {
      const existing = prev.find(item => item.part.id === part.id);
      if (existing) {
        return prev.map(item =>
          item.part.id === part.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          part,
          quantity: 1,
          selectedWarrantyDays: warrantyDays,
          warrantyExtraPrice: extraPrice
        }
      ];
    });

    showToast(lang === 'ar' ? `تمت إضافة ${part.nameAr} إلى السلة` : `Added ${part.nameEn} to cart`);
  };

  const handleUpdateQuantity = (partId: string, quantity: number) => {
    if (quantity <= 0) {
      handleRemoveItem(partId);
      return;
    }
    setCart(prev =>
      prev.map(item => item.part.id === partId ? { ...item, quantity } : item)
    );
  };

  const handleRemoveItem = (partId: string) => {
    setCart(prev => prev.filter(item => item.part.id !== partId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleAcceptBidAsPart = (bidPart: AutoPart) => {
    setParts(prev => [bidPart, ...prev]);
    handleAddToCart(bidPart, false);
    setIsCartOpen(true);
  };

  const handleUpdateOrderStatus = React.useCallback(
    (status: OrderDetails['status'], step: number) => {
      setLatestOrder((prev) => {
        if (prev) {
          return { ...prev, status, currentStep: step };
        }
        return {
          orderNumber: 'QC-88421',
          createdAt: new Date().toISOString().split('T')[0],
          customerName: 'عميل قطعة',
          phone: '+966 50 123 4567',
          city: 'الرياض',
          address: 'حي الياسمين',
          items: [
            {
              id: 'sample-1',
              partName: 'طقم هوبات رياضية مهواة مع كليبرات بريمبو',
              oemNumber: '04465-AZ201-BR',
              price: 1850,
              quantity: 1,
              grade: 'Grade A+',
              yardName: 'تشليح الوفاء الذهبي - الحائر',
            },
          ],
          subtotal: 1850,
          shipping: 65,
          total: 1915,
          paymentMethod: 'mada',
          status,
          currentStep: step,
          trackingCompany: 'Alma Express / ألما إكسبريس السريع',
          trackingCode: 'QC-88421',
        };
      });
    },
    []
  );

  const handleUpdateRescueStatus = React.useCallback(
    (requestId: string, status: RescueRequest['status']) => {
      setRescueRequests((prev) => {
        const exists = prev.some((r) => r.id === requestId);
        if (exists) {
          return prev.map((r) => (r.id === requestId ? { ...r, status } : r));
        }
        const remoteMatch = mergedRescueRequests.find((r) => r.id === requestId);
        return remoteMatch ? [{ ...remoteMatch, status }, ...prev] : prev;
      });
      if (user) {
        void updateRescueRequestStatusInFirestore(requestId, status);
      }
    },
    [mergedRescueRequests, user, updateRescueRequestStatusInFirestore]
  );

  const handleSimulateLatestRescueStatus = React.useCallback(
    (status: RescueRequest['status']) => {
      const target = mergedRescueRequests[0];
      if (target) {
        handleUpdateRescueStatus(target.id, status);
        return;
      }
      const demoReq: RescueRequest = {
        id: `rescue-demo-${Date.now()}`,
        requesterName: 'سائق قطعة',
        phone: '0500000000',
        vehicleInfo: 'تويوتا كامري 2022',
        issueType: 'flatbed',
        issueDetails: 'طلب سطحة فوري',
        lat: 24.7136,
        lng: 46.6753,
        streetDescription: 'طريق الملك فهد - الرياض',
        nearestLandmark: 'بالقرب من مخرج 5',
        status,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setRescueRequests((prev) => [demoReq, ...prev]);
      pushLiveNotification({
        kind: 'rescue',
        titleAr:
          status === 'completed'
            ? 'تم وصول السطحة إلى موقعك بنجاح 📍'
            : 'تحركت السطحة باتجاه موقعك الآن 🛻',
        titleEn: status === 'completed' ? 'Flatbed Has Arrived!' : 'Flatbed En Route',
        bodyAr: `الكابتن الآن عند ${demoReq.nearestLandmark} (${demoReq.streetDescription}).`,
        bodyEn: `Captain is at ${demoReq.streetDescription}.`,
        statusLabelAr: status === 'completed' ? 'تم وصول السطحة' : 'السطحة في الطريق',
        statusLabelEn: status === 'completed' ? 'Arrived' : 'En Route',
        tone: status === 'completed' ? 'emerald' : 'amber',
        actionTarget: 'rescue',
      });
    },
    [mergedRescueRequests, handleUpdateRescueStatus, pushLiveNotification]
  );

  const handleOrderCompleted = (order: OrderDetails) => {
    orderTimersRef.current.forEach((t) => window.clearTimeout(t));
    setLatestOrder(order);
    showToast(lang === 'ar' ? `تم تأكيد طلبك بنجاح! رقم الشحنة ${order.orderNumber}` : `Order confirmed! #${order.orderNumber}`);

    // Automatic real-time simulated status updates via Push Notifications
    const t1 = window.setTimeout(() => {
      setLatestOrder((prev) =>
        prev && prev.orderNumber === order.orderNumber ? { ...prev, status: 'dispatched', currentStep: 2 } : prev
      );
    }, 8000);
    const t2 = window.setTimeout(() => {
      setLatestOrder((prev) =>
        prev && prev.orderNumber === order.orderNumber ? { ...prev, status: 'in_transit', currentStep: 3 } : prev
      );
    }, 16000);
    const t3 = window.setTimeout(() => {
      setLatestOrder((prev) =>
        prev && prev.orderNumber === order.orderNumber ? { ...prev, status: 'delivered', currentStep: 4 } : prev
      );
    }, 26000);
    orderTimersRef.current = [t1, t2, t3];
  };

  const handleAdCreated = (newAd: ClassifiedAd) => {
    setClassifiedAds(prev => [newAd, ...prev]);
    if (user) {
      void saveAdToFirestore(newAd);
    }
    if (newAd.sellerType === 'individual') {
      setLastIndividualPostTimestamp(newAd.postedTimestamp);
    }
    showToast(lang === 'ar' ? 'تم نشر إعلانك بنجاح ومجاناً في السوق!' : 'Ad published free successfully!');
    
    const el = document.getElementById('classifieds');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleDeleteAd = (adId: string) => {
    setClassifiedAds(prev => prev.filter(ad => ad.id !== adId));
    if (user) {
      void deleteAdFromFirestore(adId);
    }
    showToast(lang === 'ar' ? 'تم حذف الإعلان بنجاح' : 'Ad deleted successfully');
  };

  const handleStoreCreated = (newStore: YardStore) => {
    setStores(prev => [newStore, ...prev]);
    if (user) {
      void saveStoreToFirestore(newStore);
    }
    showToast(lang === 'ar' ? `مبروك! تم افتتاح متجر "${newStore.nameAr}" بنجاح` : `Store "${newStore.nameAr}" created!`);
  };

  const handleRateStore = (storeId: string, newRating: number) => {
    const clampedRating = Math.max(1, Math.min(5, Math.round(newRating)));
    const prevUserRating = mergedUserStoreRatings[storeId];
    const targetStore = mergedStores.find(s => s.id === storeId);

    setStores(prev =>
      prev.map(store => {
        if (store.id !== storeId) return store;
        const currentAvg = typeof store.averageRating === 'number' ? store.averageRating : store.rating;
        const currentCount = typeof store.ratingCount === 'number' ? store.ratingCount : store.reviewsCount;

        let nextCount = currentCount;
        let nextTotal = currentAvg * currentCount;

        if (typeof prevUserRating === 'number') {
          nextTotal = nextTotal - prevUserRating + clampedRating;
        } else {
          nextCount = currentCount + 1;
          nextTotal = nextTotal + clampedRating;
        }

        const nextAvg = Math.max(1, Math.min(5, Math.round((nextTotal / Math.max(1, nextCount)) * 100) / 100));
        const nextDistribution = applyUserRatingToDistribution(store, clampedRating, prevUserRating);

        return {
          ...store,
          rating: nextAvg,
          reviewsCount: nextCount,
          averageRating: nextAvg,
          ratingCount: nextCount,
          ratingDistribution: nextDistribution,
        };
      })
    );

    setUserStoreRatings(prev => ({ ...prev, [storeId]: clampedRating }));
    if (user && targetStore) {
      void rateStoreInFirestore(targetStore, clampedRating);
    }
    showToast(
      lang === 'ar'
        ? `شكراً لك! تم تسجيل تقييمك (${clampedRating} من 5 نجوم)`
        : `Thank you! Rated ${clampedRating} out of 5 stars`
    );
  };

  const handleApplyDiagnosticFilter = (diag: DiagnosticResult) => {
    setSelectedStoreId(null);
    setClassifiedCategory(diag.category);
    setClassifiedCity('all');
    const keyword = diag.suggestedKeywords?.[0] || '';
    setClassifiedSearchQuery(keyword);
    showToast(lang === 'ar' ? `تم التعرف على: ${diag.identifiedPartNameAr}` : `Identified: ${diag.identifiedPartNameAr}`);
    const el = document.getElementById('classifieds');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleNavigateSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleFilterByCity = (city: string) => {
    const normalizedCity = city.includes('الشرقية') ? 'الدمام' : city;
    setSelectedCatalogCity(normalizedCity);
    setClassifiedCity(normalizedCity);
    showToast(lang === 'ar' ? `عرض القطع والإعلانات المتوفرة في: ${normalizedCity}` : `Filtering inventory in ${normalizedCity}`);
    const catalogEl = document.getElementById('catalog');
    catalogEl?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleFilterByStore = (storeId: string) => {
    const targetStore = mergedStores.find(s => s.id === storeId);
    if (targetStore) {
      setSelectedStoreId(storeId);
      setClassifiedCategory('all');
      setClassifiedCity('all');
      setClassifiedSearchQuery('');
      showToast(lang === 'ar' ? `عرض إعلانات ${targetStore.nameAr}` : `Showing ads from ${targetStore.nameAr}`);
      const el = document.getElementById('classifieds');
      el?.scrollIntoView({ behavior: 'smooth' });
    } else {
      handleNavigateSection('yards');
    }
  };

  const activeFavorites = React.useMemo(() => {
    if (!user || !remoteFavoritesLoaded) return localFavorites;
    const byId = new Map<string, FavoriteItem>();
    remoteFavorites.forEach((f) => byId.set(f.id, f));
    return Array.from(byId.values()).sort(
      (a, b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0)
    );
  }, [user, remoteFavorites, remoteFavoritesLoaded, localFavorites]);

  const favoriteIds = React.useMemo(
    () => new Set(activeFavorites.map((f) => f.id)),
    [activeFavorites]
  );

  const handleToggleFavoriteItem = (item: FavoriteItem) => {
    const isCurrentlyFavorited = favoriteIds.has(item.id);
    if (isCurrentlyFavorited) {
      delete notifiedPriceDropsRef.current[item.id];
      try {
        window.localStorage.setItem(
          'qitah_notified_price_drops',
          JSON.stringify(notifiedPriceDropsRef.current)
        );
      } catch {
        // ignore storage errors
      }
    }
    setLocalFavorites((prev) =>
      isCurrentlyFavorited ? prev.filter((f) => f.id !== item.id) : [item, ...prev.filter((f) => f.id !== item.id)]
    );
    if (user) {
      void toggleFavoriteInFirestore(item, isCurrentlyFavorited);
    }
    showToast(
      isCurrentlyFavorited
        ? lang === 'ar'
          ? `تمت إزالة "${item.titleAr}" من المفضلة`
          : `Removed "${item.titleEn || item.titleAr}" from favorites`
        : lang === 'ar'
        ? `تم حفظ "${item.titleAr}" في المفضلة`
        : `Saved "${item.titleEn || item.titleAr}" to favorites`
    );
  };

  const handleToggleFavoritePart = (part: AutoPart) => {
    handleToggleFavoriteItem({
      id: `part__${part.id}`,
      itemId: part.id,
      itemType: 'part',
      titleAr: part.nameAr,
      titleEn: part.nameEn,
      subtitleAr: `${part.make} ${part.model} · ${part.oemNumber}`,
      price: part.price,
      priceUnitAr: lang === 'ar' ? 'ر.س' : 'SAR',
      city: part.yardCityAr,
      image: part.image,
      createdAt: new Date().toISOString(),
    });
  };

  const handleToggleFavoriteStore = (store: YardStore) => {
    handleToggleFavoriteItem({
      id: `store__${store.id}`,
      itemId: store.id,
      itemType: 'store',
      titleAr: store.nameAr,
      titleEn: store.nameEn || store.nameAr,
      subtitleAr: `${store.categoryLabelAr} · ${store.district}`,
      city: store.city,
      createdAt: new Date().toISOString(),
    });
  };

  const handleToggleFavoriteAd = (ad: ClassifiedAd) => {
    handleToggleFavoriteItem({
      id: `ad__${ad.id}`,
      itemId: ad.id,
      itemType: 'ad',
      titleAr: ad.titleAr,
      titleEn: ad.titleEn,
      subtitleAr: ad.vehicleCompatible,
      price: ad.price,
      priceUnitAr: ad.priceUnitAr || 'ر.س',
      city: ad.city,
      image: ad.images?.[0],
      createdAt: new Date().toISOString(),
    });
  };

  const handleOpenFavoritePart = (partId: string) => {
    const found = parts.find((p) => p.id === partId);
    if (found) {
      setSelectedPartForDetail(found);
    } else {
      handleNavigateSection('catalog');
    }
  };

  const handleOpenFavoriteAd = (adId: string) => {
    const found = mergedAds.find((a) => a.id === adId);
    if (found) {
      setSelectedAdForDetail(found);
    } else {
      handleNavigateSection('classifieds');
    }
  };

  // Real-time price-drop watcher for favorited parts and classified ads
  useEffect(() => {
    if (user && !remoteFavoritesLoaded) return;

    const partPriceMap = new Map<string, number>();
    parts.forEach((p) => partPriceMap.set(p.id, p.price));

    const adPriceMap = new Map<string, number>();
    mergedAds.forEach((a) => adPriceMap.set(a.id, a.price));

    let mapChanged = false;
    const activeFavIds = new Set(activeFavorites.map((f) => f.id));

    // Prune tracking entries for items removed from favorites
    Object.keys(notifiedPriceDropsRef.current).forEach((favId) => {
      if (!activeFavIds.has(favId)) {
        delete notifiedPriceDropsRef.current[favId];
        mapChanged = true;
      }
    });

    activeFavorites.forEach((fav) => {
      if (fav.itemType === 'store' || typeof fav.price !== 'number' || fav.price <= 0) return;

      const livePrice =
        fav.itemType === 'part' ? partPriceMap.get(fav.itemId) : adPriceMap.get(fav.itemId);

      if (typeof livePrice !== 'number' || livePrice <= 0) return;

      if (livePrice < fav.price) {
        const lastAlertedPrice = notifiedPriceDropsRef.current[fav.id];
        if (lastAlertedPrice === undefined || livePrice < lastAlertedPrice) {
          notifiedPriceDropsRef.current[fav.id] = livePrice;
          mapChanged = true;

          const dropAmount = fav.price - livePrice;
          const dropPct = Math.max(1, Math.round((dropAmount / fav.price) * 100));
          const unitAr = fav.priceUnitAr || 'ر.س';
          const unitEn = fav.priceUnitAr && fav.priceUnitAr !== 'ر.س' ? fav.priceUnitAr : 'SAR';

          pushLiveNotification({
            kind: 'price_drop',
            titleAr:
              fav.itemType === 'part'
                ? 'انخفاض سعر قطعة في مفضلتك! 📉'
                : 'انخفاض سعر إعلان في مفضلتك! 📉',
            titleEn:
              fav.itemType === 'part'
                ? 'Favorited Part Price Dropped! 📉'
                : 'Favorited Ad Price Dropped! 📉',
            bodyAr: `"${fav.titleAr}" نزل سعرها من ${fav.price.toLocaleString()} إلى ${livePrice.toLocaleString()} ${unitAr} (وفّر ${dropAmount.toLocaleString()} ${unitAr}).`,
            bodyEn: `"${fav.titleEn || fav.titleAr}" dropped from ${fav.price.toLocaleString()} to ${livePrice.toLocaleString()} ${unitEn} (Save ${dropAmount.toLocaleString()} ${unitEn}).`,
            statusLabelAr: `انخفاض ${dropPct}%`,
            statusLabelEn: `-${dropPct}% Drop`,
            tone: 'emerald',
            actionTarget: fav.itemType === 'part' ? 'part' : 'ad',
            targetItemId: fav.itemId,
            referenceCode: `-${dropPct}%`,
          });
        }
      } else if (notifiedPriceDropsRef.current[fav.id] !== undefined) {
        delete notifiedPriceDropsRef.current[fav.id];
        mapChanged = true;
      }
    });

    if (mapChanged) {
      try {
        window.localStorage.setItem(
          'qitah_notified_price_drops',
          JSON.stringify(notifiedPriceDropsRef.current)
        );
      } catch {
        // ignore storage errors
      }
    }
  }, [activeFavorites, parts, mergedAds, user, remoteFavoritesLoaded, pushLiveNotification]);

  const handleSimulateFavoritePriceDrop = React.useCallback(() => {
    const partMap = new Map(parts.map((p) => [p.id, p]));
    const favPartEntry = activeFavorites.find(
      (f) => f.itemType === 'part' && partMap.has(f.itemId)
    );

    if (favPartEntry) {
      const targetPart = partMap.get(favPartEntry.itemId)!;
      const nextPrice = Math.max(50, Math.round(targetPart.price * 0.85));
      setParts((prev) =>
        prev.map((p) =>
          p.id === targetPart.id
            ? { ...p, originalPrice: p.originalPrice ?? p.price, price: nextPrice }
            : p
        )
      );
      return;
    }

    const adMap = new Map(classifiedAds.map((a) => [a.id, a]));
    const favAdEntry = activeFavorites.find(
      (f) => f.itemType === 'ad' && adMap.has(f.itemId)
    );

    if (favAdEntry) {
      const targetAd = adMap.get(favAdEntry.itemId)!;
      const nextPrice = Math.max(50, Math.round(targetAd.price * 0.85));
      setClassifiedAds((prev) =>
        prev.map((a) => (a.id === targetAd.id ? { ...a, price: nextPrice } : a))
      );
      return;
    }

    // No local part/ad favorited yet: bookmark the first part at its current price & drop its live price by 15%
    const firstPart = parts[0];
    if (!firstPart) return;

    const bookmarkItem: FavoriteItem = {
      id: `part__${firstPart.id}`,
      itemId: firstPart.id,
      itemType: 'part',
      titleAr: firstPart.nameAr,
      titleEn: firstPart.nameEn,
      subtitleAr: `${firstPart.make} ${firstPart.model} · ${firstPart.oemNumber}`,
      price: firstPart.price,
      priceUnitAr: lang === 'ar' ? 'ر.س' : 'SAR',
      city: firstPart.yardCityAr,
      image: firstPart.image,
      createdAt: new Date().toISOString(),
    };

    setLocalFavorites((prev) => [
      bookmarkItem,
      ...prev.filter((f) => f.id !== bookmarkItem.id),
    ]);
    if (user) {
      void toggleFavoriteInFirestore(bookmarkItem, false);
    }

    const nextPrice = Math.max(50, Math.round(firstPart.price * 0.85));
    setParts((prev) =>
      prev.map((p) =>
        p.id === firstPart.id
          ? { ...p, originalPrice: p.originalPrice ?? p.price, price: nextPrice }
          : p
      )
    );
  }, [activeFavorites, parts, classifiedAds, lang, user, toggleFavoriteInFirestore]);

  const handlePushAction = (item: PushNotificationItem) => {
    setActivePushToasts((prev) => prev.filter((t) => t.id !== item.id));
    setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
    if (item.actionTarget === 'tracker') {
      setIsTrackerOpen(true);
    } else if (item.actionTarget === 'rescue') {
      handleNavigateSection('rescue-compass');
    } else if (item.actionTarget === 'part' && item.targetItemId) {
      handleOpenFavoritePart(item.targetItemId);
    } else if (item.actionTarget === 'ad' && item.targetItemId) {
      handleOpenFavoriteAd(item.targetItemId);
    } else if (item.actionTarget === 'favorites') {
      setIsFavoritesOpen(true);
    }
  };

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;
  const selectedStoreName = selectedStoreId ? mergedStores.find(s => s.id === selectedStoreId)?.nameAr : undefined;
  const cartTotalCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#0c0d12] text-slate-100 flex flex-col font-sans selection:bg-[#ffb800] selection:text-slate-950 transition-colors duration-200">
      {mapsQuotaExceeded && (
        <div
          dir="ltr"
          className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
        >
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      
      {/* Simulated Real-Time Push Notification Toast Stack */}
      <PushNotificationToasts
        toasts={activePushToasts}
        lang={lang}
        onDismiss={(id) => setActivePushToasts((prev) => prev.filter((t) => t.id !== id))}
        onAction={handlePushAction}
      />

      {/* Toast Notification */}
      {notificationToast && (
        <div className="fixed bottom-6 left-6 rtl:left-6 rtl:right-auto z-50 bg-amber-500 text-slate-950 px-4 py-3 rounded-xl font-bold text-xs shadow-2xl animate-in slide-in-from-bottom duration-300 flex items-center gap-2">
          <span>✓</span>
          <span>{notificationToast}</span>
        </div>
      )}

      {/* Top Bar Navigation */}
      <Navbar
        cartCount={cartTotalCount}
        favoritesCount={activeFavorites.length}
        unreadNotificationsCount={unreadNotificationsCount}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenFavorites={() => setIsFavoritesOpen(true)}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenDispatch={() => setIsDispatchOpen(true)}
        onOpenTracker={() => setIsTrackerOpen(true)}
        onOpenPostAd={() => setIsPostAdOpen(true)}
        onOpenVoiceSearch={() => setIsVoiceSearchOpen(true)}
        onOpenStoresDirectory={() => setIsStoresDirectoryOpen(true)}
        onOpenCommissionCalc={() => setIsCommissionCalcOpen(true)}
        onOpenGooglePlay={() => setIsGooglePlayOpen(true)}
        onOpenLegalCopyright={() => setIsLegalCopyrightOpen(true)}
        onOpenStaffDirectory={() => setIsStaffModalOpen(true)}
        onOpenGuide={() => setIsGuideOpen(true)}
        onOpenChatbot={() => setIsChatbotOpen(true)}
        onOpenMediaStudio={() => setIsMediaStudioOpen(true)}
        onOpen3DStudio={() => {
          setSelected3DAssembly('turbocharger');
          setSelected3DPartTitle(null);
          setIs3DStudioOpen(true);
        }}
        onOpenGoogleForms={() => setIsGoogleFormsOpen(true)}
        onOpenGmail={() => setIsGmailOpen(true)}
        lang={lang}
        onToggleLang={toggleLang}
        theme={resolvedTheme}
        themePreference={themePreference}
        onToggleTheme={toggleTheme}
        onNavigateSection={handleNavigateSection}
      />

      <div className="w-full max-w-[1920px] mx-auto flex-1 flex flex-col 2xl:flex-row">
        <WorkstationLeftSidebar
          lang={lang}
          onNavigateSection={handleNavigateSection}
          onOpenStoresDirectory={() => setIsStoresDirectoryOpen(true)}
          onOpenCommissionCalc={() => setIsCommissionCalcOpen(true)}
          onOpenVoiceSearch={() => setIsVoiceSearchOpen(true)}
          onOpenChatbot={() => setIsChatbotOpen(true)}
          onOpen3DStudio={() => {
            setSelected3DAssembly('turbocharger');
            setSelected3DPartTitle(null);
            setIs3DStudioOpen(true);
          }}
          onOpenMediaStudio={() => setIsMediaStudioOpen(true)}
          onOpenTracker={() => setIsTrackerOpen(true)}
          onOpenGuide={() => setIsGuideOpen(true)}
          onOpenGoogleForms={() => setIsGoogleFormsOpen(true)}
          onOpenGmail={() => setIsGmailOpen(true)}
        />

        <main className="flex-1 min-w-0 bg-[#0c0d12]">
        
        {/* Hero Automotive & Heavy Equipment Compass Section */}
        <HeroCompass
          lang={lang}
          selectedMake={selectedMake}
          selectedModel={selectedModel}
          selectedYear={selectedYear}
          selectedCategory={selectedCategory}
          onFilterChange={handleFilterChange}
          onVinSelect={handleVinMatched}
          onOpenDispatch={() => setIsDispatchOpen(true)}
          onOpen3DStudio={(assemblyId) => {
            setSelected3DAssembly(assemblyId || 'turbocharger');
            setSelected3DPartTitle(null);
            setIs3DStudioOpen(true);
          }}
        />

        {/* Quick Platform Instructions & Onboarding Steps */}
        <AppGuideSection
          lang={lang}
          onOpenGuide={() => setIsGuideOpen(true)}
          onOpenOnboarding={() => setIsOnboardingOpen(true)}
          onOpenGoogleForms={() => setIsGoogleFormsOpen(true)}
          onOpenGmail={() => setIsGmailOpen(true)}
          onOpenVoiceSearch={() => setIsVoiceSearchOpen(true)}
          onOpenDispatch={() => setIsDispatchOpen(true)}
          onOpenPostAd={() => setIsPostAdOpen(true)}
          onOpenCreateStore={() => setIsCreateStoreOpen(true)}
        />

        {/* User-Generated Classifieds Marketplace Feed (Cars, Diesel Trucks, Heavy Machinery, Scrap Metals) */}
        <ClassifiedsFeed
          ads={mergedAds}
          stores={mergedStores}
          lang={lang}
          externalCategory={classifiedCategory}
          externalCity={classifiedCity}
          externalSearchQuery={classifiedSearchQuery}
          selectedStoreId={selectedStoreId}
          selectedStoreName={selectedStoreName}
          onClearStoreFilter={() => setSelectedStoreId(null)}
          onOpenPostAd={() => setIsPostAdOpen(true)}
          onOpenCreateStore={() => setIsCreateStoreOpen(true)}
          onOpenVoiceSearch={() => setIsVoiceSearchOpen(true)}
          onOpenCommissionCalc={() => setIsCommissionCalcOpen(true)}
          onOpenOathModal={(sellerType) => {
            setOathSellerType(sellerType);
            setIsOathModalOpen(true);
          }}
          onOpenStaffDirectory={() => setIsStaffModalOpen(true)}
          onSelectAdForDetail={(ad) => setSelectedAdForDetail(ad)}
          favoriteIds={favoriteIds}
          onToggleFavoriteAd={handleToggleFavoriteAd}
        />

        {/* 6 Employee Staff Desks & Direct Inquiries (Mobile / Tablet / Standard Desktop — Wide Screens use Right Contacts Pane) */}
        <div className="2xl:hidden">
          <StaffDirectorySection lang={lang} />
        </div>

        {/* Central Verified Parts Catalog */}
        <CatalogGrid
          parts={parts}
          lang={lang}
          selectedMake={selectedMake}
          selectedModel={selectedModel}
          selectedYear={selectedYear}
          selectedCategory={selectedCategory}
          selectedCity={selectedCatalogCity}
          onFilterChange={handleFilterChange}
          onSelectPart={(part) => setSelectedPartForDetail(part)}
          onAddToCart={(part) => handleAddToCart(part, false)}
          onOpenDispatch={() => setIsDispatchOpen(true)}
          onOpen3DStudio={() => {
            setSelected3DAssembly('turbocharger');
            setSelected3DPartTitle(null);
            setIs3DStudioOpen(true);
          }}
          onOpenPart3D={(part) => {
            const text = `${part.nameAr} ${part.nameEn} ${part.category}`.toLowerCase();
            let asm: PartAssemblyId = 'turbocharger';
            if (part.category === 'brakes' || /هوب|فرامل|كليبر|brake|rotor|caliper/.test(text)) {
              asm = 'brake_assembly';
            } else if (
              part.category === 'heavy_equipment' ||
              part.mainCategory === 'heavy_machinery' ||
              /هيدروليك|شيول|طرمبة|hydraulic|pump|komatsu|cat/.test(text)
            ) {
              asm = 'hydraulic_pump';
            } else if (
              part.category === 'transmission' ||
              /قير|دفرنس|كارونة|differential|gearbox|transmission/.test(text)
            ) {
              asm = 'differential_gearbox';
            }
            setSelected3DAssembly(asm);
            setSelected3DPartTitle(lang === 'ar' ? part.nameAr : part.nameEn);
            setIs3DStudioOpen(true);
          }}
          favoriteIds={favoriteIds}
          onToggleFavoritePart={handleToggleFavoritePart}
        />

        {/* Factory VIN Matcher Section */}
        <VinMatcherSection
          lang={lang}
          onVinMatched={handleVinMatched}
        />

        {/* Verified Salvage Yards & Regional Hubs Directory */}
        <TashaleehDirectory
          lang={lang}
          stores={mergedStores}
          userStoreRatings={mergedUserStoreRatings}
          onRateStore={handleRateStore}
          onFilterByCity={handleFilterByCity}
          onFilterByStore={handleFilterByStore}
          onOpenDispatch={() => setIsDispatchOpen(true)}
          onOpenCreateStore={() => setIsCreateStoreOpen(true)}
          favoriteIds={favoriteIds}
          onToggleFavoriteStore={handleToggleFavoriteStore}
        />

        {/* Roadside Rescue ("As'efni") & Live Compass Service */}
        <RescueAndCompassSection
          lang={lang}
          providers={mergedRescueProviders}
          rescueRequests={mergedRescueRequests}
          onRegisterProvider={(provider) => {
            setRescueProviders((prev) => [provider, ...prev]);
            if (user) {
              void saveRescueProviderToFirestore(provider);
            }
            showToast(
              lang === 'ar'
                ? 'تم تسجيل الورشة / البنشر / السطحة مجاناً في خدمة أسعفني!'
                : 'Rescue provider registered free!'
            );
          }}
          onCreateRescueRequest={(reqItem) => {
            setRescueRequests((prev) => [reqItem, ...prev]);
            if (user) {
              void saveRescueRequestToFirestore(reqItem);
            }
            showToast(
              lang === 'ar'
                ? 'تم إرسال طلب السطحة / الإنجاد مع وصف الشارع والموقع!'
                : 'Flatbed/rescue request submitted!'
            );

            // Schedule live flatbed dispatch & arrival push notifications
            const rt1 = window.setTimeout(() => {
              handleUpdateRescueStatus(reqItem.id, 'dispatched');
            }, 7000);
            const rt2 = window.setTimeout(() => {
              handleUpdateRescueStatus(reqItem.id, 'completed');
            }, 15000);
            rescueTimersRef.current.push(rt1, rt2);
          }}
          onUpdateRescueStatus={handleUpdateRescueStatus}
        />
        <div className="px-4 sm:px-6 pb-6 bg-[#0c0d12]">
          <div className="max-w-6xl mx-auto">
            <OwnershipBadgeStrip
              lang={lang}
              onOpenLegal={() => setIsLegalCopyrightOpen(true)}
            />
          </div>
        </div>
        </main>

        <WorkstationRightPane
          lang={lang}
          onOpenStaffDirectory={() => setIsStaffModalOpen(true)}
          onOpenDispatch={() => setIsDispatchOpen(true)}
          onFilterByCity={handleFilterByCity}
          onNavigateSection={handleNavigateSection}
        />
      </div>

      {/* Footer */}
      <Footer
        lang={lang}
        onNavigateSection={handleNavigateSection}
        onOpenDispatch={() => setIsDispatchOpen(true)}
        onOpenTracker={() => setIsTrackerOpen(true)}
        onOpenLegalCopyright={() => setIsLegalCopyrightOpen(true)}
        onOpenGooglePlay={() => setIsGooglePlayOpen(true)}
        onOpenGoogleSearch={() => setIsGoogleSearchOpen(true)}
        onOpenGoogleForms={() => setIsGoogleFormsOpen(true)}
        onOpenGmail={() => setIsGmailOpen(true)}
        onOpenGuide={() => setIsGuideOpen(true)}
      />

      {/* Modals & Interactive Drawers */}
      
      {/* 1. Multimodal Voice & Image Search Modal */}
      <SmartVoiceSearchModal
        isOpen={isVoiceSearchOpen}
        onClose={() => setIsVoiceSearchOpen(false)}
        lang={lang}
        onApplyDiagnosticFilter={handleApplyDiagnosticFilter}
      />

      {/* 2. Free Ad Creation Modal with 1.5%/3% Fee Notice & OTP */}
      <PostAdModal
        isOpen={isPostAdOpen}
        onClose={() => setIsPostAdOpen(false)}
        lang={lang}
        stores={mergedStores}
        lastIndividualPostTimestamp={lastIndividualPostTimestamp}
        onAdCreated={handleAdCreated}
        onOpenCreateStore={() => {
          setIsPostAdOpen(false);
          setIsCreateStoreOpen(true);
        }}
      />

      {/* 3. Open Yard Store Modal */}
      <CreateStoreModal
        isOpen={isCreateStoreOpen}
        onClose={() => setIsCreateStoreOpen(false)}
        lang={lang}
        onStoreCreated={handleStoreCreated}
      />

      {/* 4. Yard Stores Directory Modal */}
      <StoresDirectoryModal
        isOpen={isStoresDirectoryOpen}
        onClose={() => setIsStoresDirectoryOpen(false)}
        lang={lang}
        stores={mergedStores}
        userStoreRatings={mergedUserStoreRatings}
        onRateStore={handleRateStore}
        onOpenCreateStore={() => {
          setIsStoresDirectoryOpen(false);
          setIsCreateStoreOpen(true);
        }}
        onFilterByStore={handleFilterByStore}
        favoriteIds={favoriteIds}
        onToggleFavoriteStore={handleToggleFavoriteStore}
      />

      {/* 5. Commission Policy & Calculator */}
      <CommissionCalculatorModal
        isOpen={isCommissionCalcOpen}
        onClose={() => setIsCommissionCalcOpen(false)}
        lang={lang}
      />

      {/* 6. Classified Ad Detail Modal */}
      <ClassifiedDetailModal
        ad={selectedAdForDetail}
        isOpen={Boolean(selectedAdForDetail)}
        onClose={() => setSelectedAdForDetail(null)}
        lang={lang}
        onDeleteAd={handleDeleteAd}
        isFavorited={selectedAdForDetail ? favoriteIds.has(`ad__${selectedAdForDetail.id}`) : false}
        onToggleFavoriteAd={handleToggleFavoriteAd}
      />

      {/* 7. Solemn Oath Pledge & Rules Modal */}
      <OathPledgeModal
        isOpen={isOathModalOpen}
        onClose={() => setIsOathModalOpen(false)}
        lang={lang}
        sellerType={oathSellerType}
        onConfirmOath={() => {
          setIsOathModalOpen(false);
          if (oathSellerType === 'yard_store') {
            setIsCreateStoreOpen(true);
          } else {
            setIsPostAdOpen(true);
          }
        }}
      />

      {/* 8. Catalog Part Detail Modal */}
      <PartDetailModal
        part={selectedPartForDetail}
        isOpen={Boolean(selectedPartForDetail)}
        onClose={() => setSelectedPartForDetail(null)}
        lang={lang}
        onAddToCart={(part, extendedWarranty) => handleAddToCart(part, extendedWarranty)}
        onOpenPart3D={(part) => {
          const text = `${part.nameAr} ${part.nameEn} ${part.category}`.toLowerCase();
          let asm: PartAssemblyId = 'turbocharger';
          if (part.category === 'brakes' || /هوب|فرامل|كليبر|brake|rotor|caliper/.test(text)) {
            asm = 'brake_assembly';
          } else if (
            part.category === 'heavy_equipment' ||
            part.mainCategory === 'heavy_machinery' ||
            /هيدروليك|شيول|طرمبة|hydraulic|pump|komatsu|cat/.test(text)
          ) {
            asm = 'hydraulic_pump';
          } else if (
            part.category === 'transmission' ||
            /قير|دفرنس|كارونة|differential|gearbox|transmission/.test(text)
          ) {
            asm = 'differential_gearbox';
          }
          setSelected3DAssembly(asm);
          setSelected3DPartTitle(lang === 'ar' ? part.nameAr : part.nameEn);
          setIs3DStudioOpen(true);
        }}
        isFavorited={selectedPartForDetail ? favoriteIds.has(`part__${selectedPartForDetail.id}`) : false}
        onToggleFavoritePart={handleToggleFavoritePart}
      />

      {/* 9. Dispatch Request Modal */}
      <DispatchQuoteModal
        isOpen={isDispatchOpen}
        onClose={() => setIsDispatchOpen(false)}
        lang={lang}
        onAcceptBidAsPart={handleAcceptBidAsPart}
      />

      {/* 10. Live Logistics Order Tracker */}
      <OrderTrackerModal
        isOpen={isTrackerOpen}
        onClose={() => setIsTrackerOpen(false)}
        lang={lang}
        latestOrder={latestOrder}
        onSimulateStatusUpdate={handleUpdateOrderStatus}
      />

      {/* 11. Shopping Cart & Checkout Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onOrderCompleted={handleOrderCompleted}
        onOpenTracker={() => setIsTrackerOpen(true)}
        lang={lang}
      />

      {/* 12. Google Play Store & PWA Download Modal */}
      <GooglePlayDownloadModal
        isOpen={isGooglePlayOpen}
        onClose={() => setIsGooglePlayOpen(false)}
        lang={lang}
      />

      {/* 13. Legal Intellectual Property & Copyright Center Modal */}
      <LegalAndCopyrightModal
        isOpen={isLegalCopyrightOpen}
        onClose={() => setIsLegalCopyrightOpen(false)}
        lang={lang}
      />

      {/* 14. Google Search Console & SEO Preview Modal */}
      <GoogleSearchConsoleModal
        isOpen={isGoogleSearchOpen}
        onClose={() => setIsGoogleSearchOpen(false)}
        lang={lang}
      />

      {/* 15. 6 Staff Members & Inquiry Desks Modal */}
      <StaffDirectoryModal
        isOpen={isStaffModalOpen}
        onClose={() => setIsStaffModalOpen(false)}
        lang={lang}
      />

      {/* 16. App Instructions & User Guide Modal */}
      <AppGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        lang={lang}
        onOpenVoiceSearch={() => setIsVoiceSearchOpen(true)}
        onOpenDispatch={() => setIsDispatchOpen(true)}
        onOpenPostAd={() => setIsPostAdOpen(true)}
        onOpenCreateStore={() => setIsCreateStoreOpen(true)}
        onOpenGooglePlay={() => setIsGooglePlayOpen(true)}
        onOpenCommissionCalc={() => setIsCommissionCalcOpen(true)}
      />

      {/* 17. Official Qitah Multi-Turn Gemini Chatbot Modal */}
      <GeminiChatbotModal
        isOpen={isChatbotOpen}
        onClose={() => setIsChatbotOpen(false)}
        lang={lang}
        onOpenDispatch={() => setIsDispatchOpen(true)}
        onOpenPostAd={() => setIsPostAdOpen(true)}
        onOpenCreateStore={() => setIsCreateStoreOpen(true)}
      />

      {/* 18. AI Image & Video Media Studio Modal */}
      <MediaStudioModal
        isOpen={isMediaStudioOpen}
        onClose={() => setIsMediaStudioOpen(false)}
        lang={lang}
      />

      {/* 19. Interactive 3D Spare Parts Studio (Three.js) */}
      <Parts3DStudio
        isOpen={is3DStudioOpen}
        onClose={() => setIs3DStudioOpen(false)}
        lang={lang}
        initialAssembly={selected3DAssembly}
        contextPartTitle={selected3DPartTitle}
      />

      {/* 20. Cross-Device Saved Favorites Modal */}
      <FavoritesModal
        isOpen={isFavoritesOpen}
        onClose={() => setIsFavoritesOpen(false)}
        lang={lang}
        favorites={activeFavorites}
        parts={parts}
        ads={mergedAds}
        onRemoveFavorite={handleToggleFavoriteItem}
        onOpenPart={handleOpenFavoritePart}
        onOpenStore={handleFilterByStore}
        onOpenAd={handleOpenFavoriteAd}
        onSimulateFavoritePriceDrop={handleSimulateFavoritePriceDrop}
      />

      {/* 21. Simulated Push Notifications History & Simulator Modal */}
      <PushNotificationsModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        lang={lang}
        notifications={notifications}
        latestOrder={latestOrder}
        latestRescueRequest={mergedRescueRequests[0] || null}
        onMarkAllRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
        }
        onClearAll={() => {
          setNotifications([]);
          setActivePushToasts([]);
        }}
        onOpenNotificationAction={handlePushAction}
        onSimulateOrderStatus={handleUpdateOrderStatus}
        onSimulateRescueStatus={handleSimulateLatestRescueStatus}
        watchedFavoritesCount={activeFavorites.filter((f) => f.itemType !== 'store').length}
        onSimulateFavoritePriceDrop={handleSimulateFavoritePriceDrop}
      />

      {/* 22. Interactive First-Visit Onboarding Welcome Flow */}
      <OnboardingModal
        isOpen={isOnboardingOpen}
        lang={lang}
        onToggleLang={toggleLang}
        onSkip={handleDismissOnboarding}
        onComplete={handleDismissOnboarding}
        onTryVoiceSearch={() => {
          handleDismissOnboarding();
          setIsVoiceSearchOpen(true);
        }}
        onOpenRescue={() => {
          handleDismissOnboarding();
          handleNavigateSection('rescue-compass');
        }}
        onBrowseCatalog={() => {
          handleDismissOnboarding();
          handleNavigateSection('catalog');
        }}
      />

      {/* 23. Google Forms & Drive Forms Center */}
      <GoogleFormsModal
        isOpen={isGoogleFormsOpen}
        onClose={() => setIsGoogleFormsOpen(false)}
        lang={lang}
      />

      {/* 24. Gmail Inbox & Dispatch Mail Center */}
      <GmailModal
        isOpen={isGmailOpen}
        onClose={() => setIsGmailOpen(false)}
        lang={lang}
      />

      <OfflineIndicator lang={lang} />

      {/* Floating Official Qitah Assistant Launcher */}
      <button
        type="button"
        onClick={() => setIsChatbotOpen(true)}
        className="fixed bottom-5 right-5 rtl:right-5 rtl:left-auto z-40 px-4 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs shadow-2xl border border-amber-300/60 flex items-center gap-2 transition-transform hover:scale-105 cursor-pointer"
        aria-label={lang === 'ar' ? 'تحدث مع مستشار قطعة' : 'Ask Qitah Advisor'}
      >
        <MessageSquare className="w-4 h-4 shrink-0" />
        <span>{lang === 'ar' ? 'تحدث مع مستشار قِطْعَة' : 'Ask Qitah Advisor'}</span>
      </button>

    </div>
  );
}
