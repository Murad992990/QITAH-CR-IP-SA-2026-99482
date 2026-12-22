import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  GoogleAuthProvider,
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  googleWorkspaceProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { ClassifiedAd, FavoriteItem, RescueProvider, RescueRequest, YardStore } from '../types';

export interface FirestoreChatMessage {
  id: string;
  userId: string;
  role: 'user' | 'model';
  text: string;
  model: string;
  createdAt?: any;
}

interface FirebaseContextValue {
  user: User | null;
  authLoading: boolean;
  firestoreConnected: boolean;
  remoteStores: YardStore[];
  remoteAds: ClassifiedAd[];
  remoteUserRatings: Record<string, number>;
  remoteChatMessages: FirestoreChatMessage[];
  remoteRescueProviders: RescueProvider[];
  remoteRescueRequests: RescueRequest[];
  remoteFavorites: FavoriteItem[];
  remoteFavoritesLoaded: boolean;
  workspaceAccessToken: string | null;
  authError: string | null;
  isSigningIn: boolean;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<User | null>;
  connectGoogleWorkspace: () => Promise<string | null>;
  clearWorkspaceAccessToken: () => void;
  signOutUser: () => Promise<void>;
  saveStoreToFirestore: (store: YardStore) => Promise<void>;
  rateStoreInFirestore: (store: YardStore, rating: number) => Promise<void>;
  saveAdToFirestore: (ad: ClassifiedAd) => Promise<void>;
  deleteAdFromFirestore: (adId: string) => Promise<void>;
  saveChatMessageToFirestore: (msg: Omit<FirestoreChatMessage, 'userId' | 'createdAt'>) => Promise<void>;
  clearChatHistoryInFirestore: (messageIds: string[]) => Promise<void>;
  saveRescueProviderToFirestore: (provider: RescueProvider) => Promise<void>;
  saveRescueRequestToFirestore: (reqItem: RescueRequest) => Promise<void>;
  updateRescueRequestStatusInFirestore: (requestId: string, status: RescueRequest['status']) => Promise<void>;
  toggleFavoriteInFirestore: (item: FavoriteItem, isCurrentlyFavorited: boolean) => Promise<void>;
  syncLocalFavoritesToFirestore: (items: FavoriteItem[]) => Promise<void>;
  deleteOwnAccountData: (
    scope: 'full_account' | 'chats_and_favorites' | 'ads_and_requests',
    reason?: string
  ) => Promise<{ referenceId: string; deletedCount: number }>;
}

// Strict in-memory cache for Google Workspace OAuth access token (never stored in localStorage/sessionStorage)
let cachedWorkspaceToken: string | null = null;
let isWorkspaceSigningIn = false;

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function sanitizeFirestoreId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || `id-${Date.now()}`;
}

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [firestoreConnected, setFirestoreConnected] = useState(false);
  const [remoteStores, setRemoteStores] = useState<YardStore[]>([]);
  const [remoteAds, setRemoteAds] = useState<ClassifiedAd[]>([]);
  const [remoteUserRatings, setRemoteUserRatings] = useState<Record<string, number>>({});
  const [remoteChatMessages, setRemoteChatMessages] = useState<FirestoreChatMessage[]>([]);
  const [remoteRescueProviders, setRemoteRescueProviders] = useState<RescueProvider[]>([]);
  const [remoteRescueRequests, setRemoteRescueRequests] = useState<RescueRequest[]>([]);
  const [remoteFavorites, setRemoteFavorites] = useState<FavoriteItem[]>([]);
  const [remoteFavoritesLoaded, setRemoteFavoritesLoaded] = useState(false);
  const [workspaceAccessToken, setWorkspaceAccessToken] = useState<string | null>(() => cachedWorkspaceToken);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  // Sync user profile & private PII doc upon Google sign-in
  const syncUserDocs = useCallback(async (firebaseUser: User) => {
    const userRef = doc(db, 'users', firebaseUser.uid);
    const privateRef = doc(db, 'users', firebaseUser.uid, 'private', 'info');

    try {
      const existingSnap = await getDoc(userRef);
      const displayName = (firebaseUser.displayName || 'مستخدم قطعة').slice(0, 120);
      const photoURL = (firebaseUser.photoURL || '').slice(0, 512);

      if (!existingSnap.exists()) {
        await setDoc(userRef, {
          uid: firebaseUser.uid,
          displayName,
          ...(photoURL ? { photoURL } : {}),
          role: 'user',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(userRef, {
          displayName,
          ...(photoURL ? { photoURL } : {}),
          updatedAt: serverTimestamp(),
        });
      }

      if (firebaseUser.email) {
        const privSnap = await getDoc(privateRef);
        if (!privSnap.exists()) {
          await setDoc(privateRef, {
            uid: firebaseUser.uid,
            email: firebaseUser.email.slice(0, 256),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(privateRef, {
            email: firebaseUser.email.slice(0, 256),
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
      } catch (wrapped) {
        console.warn('User profile sync notice:', wrapped);
      }
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        if (!isWorkspaceSigningIn && !cachedWorkspaceToken) {
          setWorkspaceAccessToken(null);
        }
        await syncUserDocs(nextUser);
      } else {
        cachedWorkspaceToken = null;
        setWorkspaceAccessToken(null);
        setRemoteUserRatings({});
        setRemoteChatMessages([]);
        setRemoteRescueRequests([]);
        setRemoteFavorites([]);
        setRemoteFavoritesLoaded(false);
      }
    });
    return () => unsub();
  }, [syncUserDocs]);

  // Listen to public stores in Firestore
  useEffect(() => {
    if (authLoading) return;
    const storesQuery = query(
      collection(db, 'stores'),
      where('oathPledgeAccepted', '==', true),
      limit(100)
    );
    const unsub = onSnapshot(
      storesQuery,
      (snap) => {
        setFirestoreConnected(true);
        const list: YardStore[] = snap.docs.map((d) => {
          const data = d.data() as any;
          return {
            id: data.id || d.id,
            nameAr: data.nameAr || '',
            nameEn: data.nameEn || data.nameAr || '',
            category: data.category || 'cars',
            categoryLabelAr: data.categoryLabelAr || 'تشاليح سيارات',
            city: data.city || 'الرياض',
            district: data.district || '',
            licenseNumber: data.licenseNumber || 'QITAH-VERIFIED',
            ownerName: data.ownerName || 'شريك معتمد',
            phone: data.phone || '0500606601',
            whatsapp: data.whatsapp || '966500606601',
            verified: Boolean(data.verified ?? true),
            rating: Number(data.averageRating ?? data.rating ?? 5),
            reviewsCount: Number(data.ratingCount ?? data.reviewsCount ?? 1),
            averageRating: Number(data.averageRating ?? data.rating ?? 5),
            ratingCount: Number(data.ratingCount ?? data.reviewsCount ?? 1),
            totalListings: Number(data.totalListings ?? 0),
            specialties: Array.isArray(data.specialties) ? data.specialties : [],
            descriptionAr: data.descriptionAr || '',
            createdAt: typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString().slice(0, 10),
            freeSubscription: Boolean(data.freeSubscription ?? true),
            commissionRate: Number(data.commissionRate ?? 0.03),
            oathPledgeAccepted: Boolean(data.oathPledgeAccepted),
            availableCarsForParts: Array.isArray(data.availableCarsForParts) ? data.availableCarsForParts : [],
            ...(data.workingHours ? { workingHours: data.workingHours } : {}),
            ...(typeof data.isOpen === 'boolean' ? { isOpen: data.isOpen } : {}),
          };
        });
        setRemoteStores(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'stores');
        } catch (wrapped) {
          console.warn('Firestore stores listener warning:', wrapped);
        }
      }
    );
    return () => unsub();
  }, [authLoading]);

  // Listen to public classifieds in Firestore
  useEffect(() => {
    if (authLoading) return;
    const adsQuery = query(
      collection(db, 'classifieds'),
      where('status', 'in', ['active', 'sold']),
      limit(100)
    );
    const unsub = onSnapshot(
      adsQuery,
      (snap) => {
        const list: ClassifiedAd[] = snap.docs.map((d) => {
          const data = d.data() as any;
          return {
            id: data.id || d.id,
            titleAr: data.titleAr || '',
            titleEn: data.titleEn || data.titleAr || '',
            category: data.category || 'cars',
            sellerType: data.sellerType || 'individual',
            sellerName: data.sellerName || 'بائع منصة قطعة',
            sellerPhone: data.sellerPhone || '0500606601',
            phoneVerified: true,
            city: data.city || 'الرياض',
            district: data.district || '',
            price: Number(data.price ?? 0),
            priceUnitAr: data.priceUnitAr || 'ر.س',
            priceType: data.priceType || 'negotiable',
            cleanlinessPledgeAccepted: true,
            warrantyDays: Number(data.warrantyDays ?? 30),
            warrantyTermsAr: data.warrantyTermsAr || 'ضمان تشغيل وفحص',
            images: [],
            descriptionAr: data.descriptionAr || '',
            vehicleCompatible: data.vehicleCompatible || '',
            locationDetails: data.locationDetails,
            yardStoreId: data.yardStoreId,
            yardStoreName: data.yardStoreName,
            viewsCount: Number(data.viewsCount ?? 1),
            createdAt: typeof data.createdAt === 'string' ? data.createdAt : 'منذ قليل',
            postedTimestamp: Date.now(),
            canDeleteAfterTimestamp: Date.now() + 86400000,
            status: data.status === 'sold' ? 'sold' : 'active',
            commissionRate: data.sellerType === 'yard_store' ? 0.03 : 0.015,
            commissionDueSar: Number(data.price ?? 0) * (data.sellerType === 'yard_store' ? 0.03 : 0.015),
            oathPledgeAccepted: true,
            oathTextAr: 'أقسم بالله العظيم...',
          };
        });
        setRemoteAds(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'classifieds');
        } catch (wrapped) {
          console.warn('Firestore classifieds listener warning:', wrapped);
        }
      }
    );
    return () => unsub();
  }, [authLoading]);

  // Listen to signed-in user's chat messages
  useEffect(() => {
    if (!user) return;
    const chatsQuery = query(
      collection(db, 'users', user.uid, 'chats'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'asc'),
      limit(200)
    );
    const unsub = onSnapshot(
      chatsQuery,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as FirestoreChatMessage);
        setRemoteChatMessages(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/chats`);
        } catch (wrapped) {
          console.warn('Firestore chats listener warning:', wrapped);
        }
      }
    );
    return () => unsub();
  }, [user]);

  // Listen to free-registered roadside rescue providers (workshops, bansher, flatbeds)
  useEffect(() => {
    if (authLoading) return;
    const providersQuery = query(
      collection(db, 'rescue_providers'),
      where('freeRegistered', '==', true),
      limit(100)
    );
    const unsub = onSnapshot(
      providersQuery,
      (snap) => {
        const list: RescueProvider[] = snap.docs.map((d) => {
          const data = d.data() as any;
          return {
            id: data.id || d.id,
            ownerUid: data.ownerUid,
            nameAr: data.nameAr || '',
            serviceType: data.serviceType || 'workshop',
            city: data.city || 'الرياض',
            district: data.district || '',
            streetDescription: data.streetDescription || '',
            nearestLandmark: data.nearestLandmark || '',
            phone: data.phone || '',
            whatsapp: data.whatsapp || data.phone || '',
            lat: Number(data.lat ?? 24.7136),
            lng: Number(data.lng ?? 46.6753),
            is24Hours: Boolean(data.is24Hours ?? true),
            servicesOffered: Array.isArray(data.servicesOffered) ? data.servicesOffered : [],
            freeRegistered: Boolean(data.freeRegistered ?? true),
            verified: Boolean(data.verified ?? false),
            rating: Number(data.rating ?? 5),
            ratingCount: Number(data.ratingCount ?? 1),
            createdAt: typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString().slice(0, 10),
          };
        });
        setRemoteRescueProviders(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'rescue_providers');
        } catch (wrapped) {
          console.warn('Firestore rescue providers listener warning:', wrapped);
        }
      }
    );
    return () => unsub();
  }, [authLoading]);

  // Listen to signed-in user's own roadside rescue / flatbed dispatch requests
  useEffect(() => {
    if (!user) return;
    const reqQuery = query(
      collection(db, 'rescue_requests'),
      where('ownerUid', '==', user.uid),
      limit(50)
    );
    const unsub = onSnapshot(
      reqQuery,
      (snap) => {
        const list: RescueRequest[] = snap.docs.map((d) => {
          const data = d.data() as any;
          return {
            id: data.id || d.id,
            requesterName: data.requesterName || '',
            phone: data.phone || '',
            vehicleInfo: data.vehicleInfo || '',
            issueType: data.issueType || 'flatbed',
            issueDetails: data.issueDetails || '',
            lat: Number(data.lat ?? 24.7136),
            lng: Number(data.lng ?? 46.6753),
            streetDescription: data.streetDescription || '',
            nearestLandmark: data.nearestLandmark || '',
            destinationText: data.destinationText || '',
            compassHeading: typeof data.compassHeading === 'number' ? data.compassHeading : undefined,
            status: data.status || 'pending',
            createdAt: typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString().slice(0, 10),
          };
        });
        setRemoteRescueRequests(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'rescue_requests');
        } catch (wrapped) {
          console.warn('Firestore rescue requests listener warning:', wrapped);
        }
      }
    );
    return () => unsub();
  }, [user]);

  // Listen to signed-in user's cross-device favorites
  useEffect(() => {
    if (!user) {
      setRemoteFavoritesLoaded(false);
      return;
    }
    setRemoteFavoritesLoaded(false);
    const favQuery = query(
      collection(db, 'users', user.uid, 'favorites'),
      where('userId', '==', user.uid),
      limit(100)
    );
    const unsub = onSnapshot(
      favQuery,
      (snap) => {
        const list: FavoriteItem[] = snap.docs
          .map((d) => {
            const data = d.data() as any;
            const createdAtIso =
              typeof data.createdAt?.toDate === 'function'
                ? data.createdAt.toDate().toISOString()
                : typeof data.createdAt === 'string'
                ? data.createdAt
                : new Date().toISOString();
            return {
              id: data.id || d.id,
              itemId: data.itemId || '',
              itemType: data.itemType || 'part',
              titleAr: data.titleAr || '',
              titleEn: data.titleEn,
              subtitleAr: data.subtitleAr,
              price: typeof data.price === 'number' ? data.price : undefined,
              priceUnitAr: data.priceUnitAr,
              city: data.city,
              image: data.image,
              createdAt: createdAtIso,
            } as FavoriteItem;
          })
          .sort((a, b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0));
        setRemoteFavorites(list);
        setRemoteFavoritesLoaded(true);
      },
      (error) => {
        setRemoteFavoritesLoaded(true);
        try {
          handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/favorites`);
        } catch (wrapped) {
          console.warn('Firestore favorites listener warning:', wrapped);
        }
      }
    );
    return () => unsub();
  }, [user]);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    if (isWorkspaceSigningIn) return null;
    setAuthError(null);
    setIsSigningIn(true);
    try {
      isWorkspaceSigningIn = true;
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (error: any) {
      const code = String(error?.code || '');
      if (code === 'auth/popup-blocked') {
        console.warn('Google Sign-In popup was blocked by the browser.');
        setAuthError('المتصفح حظر نافذة تسجيل الدخول — يرجى السماح بالنوافذ المنبثقة ثم المحاولة مجدداً.');
      } else if (code === 'auth/network-request-failed') {
        console.warn('Google Sign-In network check:', error?.message || code);
        setAuthError('تعذر الاتصال بخدمة تسجيل دخول Google حالياً. تأكد من اتصال الإنترنت أو افتح الرابط العام مباشرة في المتصفح.');
      } else if (code === 'auth/unauthorized-domain') {
        console.warn('Google Sign-In unauthorized domain:', window.location.hostname);
        setAuthError('يرجى فتح الرابط العام للتطبيق مباشرة لإتمام تسجيل الدخول عبر Google.');
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        // Intentional cancellation by user; no error needed
      } else {
        console.warn('Google Sign-In notice:', code || error);
        setAuthError('تعذر إتمام تسجيل الدخول عبر Google، يمكنك متابعة تصفح المنصة أو المحاولة مجدداً.');
      }
      return null;
    } finally {
      isWorkspaceSigningIn = false;
      setIsSigningIn(false);
    }
  }, []);

  const connectGoogleWorkspace = useCallback(async () => {
    try {
      isWorkspaceSigningIn = true;
      const result = await signInWithPopup(auth, googleWorkspaceProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken || null;
      if (!token) {
        throw new Error('Failed to get access token from Google Sign-In');
      }
      cachedWorkspaceToken = token;
      setWorkspaceAccessToken(token);
      return token;
    } catch (error: any) {
      console.warn('Google Workspace connection notice:', error?.code || error);
      throw error;
    } finally {
      isWorkspaceSigningIn = false;
    }
  }, []);

  const clearWorkspaceAccessToken = useCallback(() => {
    cachedWorkspaceToken = null;
    setWorkspaceAccessToken(null);
  }, []);

  const signOutUser = useCallback(async () => {
    cachedWorkspaceToken = null;
    setWorkspaceAccessToken(null);
    await signOut(auth);
  }, []);

  const saveStoreToFirestore = useCallback(
    async (store: YardStore) => {
      if (!user) return;
      const safeId = sanitizeFirestoreId(store.id);
      const path = `stores/${safeId}`;
      try {
        await setDoc(doc(db, 'stores', safeId), {
          id: safeId,
          ownerUid: user.uid,
          nameAr: store.nameAr.slice(0, 160),
          nameEn: (store.nameEn || store.nameAr).slice(0, 160),
          category: store.category,
          categoryLabelAr: store.categoryLabelAr.slice(0, 100),
          city: store.city.slice(0, 64),
          district: (store.district || '').slice(0, 120),
          licenseNumber: (store.licenseNumber || '').slice(0, 64),
          ownerName: (store.ownerName || '').slice(0, 100),
          phone: (store.phone || '').slice(0, 32),
          whatsapp: (store.whatsapp || '').slice(0, 32),
          verified: Boolean(store.verified),
          rating: Number(store.averageRating || store.rating || 5),
          reviewsCount: Math.max(0, Math.round(store.ratingCount || store.reviewsCount || 1)),
          averageRating: Number(store.averageRating || store.rating || 5),
          ratingCount: Math.max(0, Math.round(store.ratingCount || store.reviewsCount || 1)),
          totalListings: Math.max(0, Math.round(store.totalListings || 0)),
          specialties: (store.specialties || []).slice(0, 15).map((s) => String(s).slice(0, 80)),
          descriptionAr: (store.descriptionAr || '').slice(0, 1000),
          availableCarsForParts: (store.availableCarsForParts || []).slice(0, 30).map((s) => String(s).slice(0, 100)),
          freeSubscription: Boolean(store.freeSubscription),
          commissionRate: 0.03,
          oathPledgeAccepted: true,
          ...(typeof store.isOpen === 'boolean' ? { isOpen: store.isOpen } : {}),
          ...(store.workingHours
            ? {
                workingHours: {
                  openHour: Math.max(0, Math.min(23, Math.round(store.workingHours.openHour))),
                  openMinute: Math.max(0, Math.min(59, Math.round(store.workingHours.openMinute))),
                  closeHour: Math.max(0, Math.min(23, Math.round(store.workingHours.closeHour))),
                  closeMinute: Math.max(0, Math.min(59, Math.round(store.workingHours.closeMinute))),
                  daysOpen: (store.workingHours.daysOpen || [0, 1, 2, 3, 4, 6]).slice(0, 7),
                  ...(store.workingHours.labelAr ? { labelAr: store.workingHours.labelAr.slice(0, 120) } : {}),
                },
              }
            : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.CREATE, path);
        } catch (err) {
          setFatalError(err as Error);
        }
      }
    },
    [user]
  );

  const rateStoreInFirestore = useCallback(
    async (store: YardStore, rating: number) => {
      if (!user) return;
      const safeId = sanitizeFirestoreId(store.id);
      const clampedRating = Math.max(1, Math.min(5, Math.round(rating)));
      const storeRef = doc(db, 'stores', safeId);
      const ratingRef = doc(db, 'stores', safeId, 'ratings', user.uid);

      try {
        const storeSnap = await getDoc(storeRef);
        if (!storeSnap.exists()) {
          await saveStoreToFirestore(store);
        }

        const existingRatingSnap = await getDoc(ratingRef);
        const prevUserRating = existingRatingSnap.exists() ? Number(existingRatingSnap.data().rating) : undefined;
        const freshStoreSnap = await getDoc(storeRef);
        const storeData = freshStoreSnap.data() || {};
        const currentAvg = Number(storeData.averageRating ?? store.averageRating ?? 5);
        const currentCount = Number(storeData.ratingCount ?? store.ratingCount ?? 1);

        let nextCount = currentCount;
        let nextTotal = currentAvg * currentCount;
        if (typeof prevUserRating === 'number') {
          nextTotal = nextTotal - prevUserRating + clampedRating;
        } else {
          nextCount = currentCount + 1;
          nextTotal = nextTotal + clampedRating;
        }
        const nextAvg = Math.max(1, Math.min(5, Math.round((nextTotal / Math.max(1, nextCount)) * 100) / 100));

        const batch = writeBatch(db);
        batch.set(ratingRef, {
          storeId: safeId,
          userId: user.uid,
          rating: clampedRating,
          updatedAt: serverTimestamp(),
        });
        batch.update(storeRef, {
          averageRating: nextAvg,
          ratingCount: nextCount,
          rating: nextAvg,
          reviewsCount: nextCount,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();

        setRemoteUserRatings((prev) => ({ ...prev, [store.id]: clampedRating }));
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.WRITE, `stores/${safeId}/ratings/${user.uid}`);
        } catch (err) {
          setFatalError(err as Error);
        }
      }
    },
    [user, saveStoreToFirestore]
  );

  const saveAdToFirestore = useCallback(
    async (ad: ClassifiedAd) => {
      if (!user) return;
      const safeId = sanitizeFirestoreId(ad.id);
      try {
        await setDoc(doc(db, 'classifieds', safeId), {
          id: safeId,
          ownerUid: user.uid,
          titleAr: ad.titleAr.slice(0, 200),
          titleEn: (ad.titleEn || ad.titleAr).slice(0, 200),
          category: ad.category,
          sellerType: ad.sellerType,
          sellerName: (ad.sellerName || '').slice(0, 100),
          city: ad.city.slice(0, 64),
          district: (ad.district || '').slice(0, 120),
          price: Number(ad.price || 0),
          priceUnitAr: (ad.priceUnitAr || 'ر.س').slice(0, 32),
          priceType: ad.priceType || 'negotiable',
          warrantyDays: Math.max(0, Math.min(365, Math.round(ad.warrantyDays || 0))),
          warrantyTermsAr: (ad.warrantyTermsAr || '').slice(0, 500),
          descriptionAr: (ad.descriptionAr || '').slice(0, 1500),
          vehicleCompatible: (ad.vehicleCompatible || '').slice(0, 300),
          ...(ad.locationDetails ? { locationDetails: ad.locationDetails.slice(0, 200) } : {}),
          ...(ad.yardStoreId ? { yardStoreId: sanitizeFirestoreId(ad.yardStoreId) } : {}),
          ...(ad.yardStoreName ? { yardStoreName: ad.yardStoreName.slice(0, 160) } : {}),
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.CREATE, `classifieds/${safeId}`);
        } catch (err) {
          setFatalError(err as Error);
        }
      }
    },
    [user]
  );

  const deleteAdFromFirestore = useCallback(
    async (adId: string) => {
      if (!user) return;
      const safeId = sanitizeFirestoreId(adId);
      try {
        await deleteDoc(doc(db, 'classifieds', safeId));
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.DELETE, `classifieds/${safeId}`);
        } catch (err) {
          console.warn('Firestore delete ad warning:', err);
        }
      }
    },
    [user]
  );

  const saveChatMessageToFirestore = useCallback(
    async (msg: Omit<FirestoreChatMessage, 'userId' | 'createdAt'>) => {
      if (!user) return;
      const safeId = sanitizeFirestoreId(msg.id);
      try {
        await setDoc(doc(db, 'users', user.uid, 'chats', safeId), {
          id: safeId,
          userId: user.uid,
          role: msg.role,
          text: msg.text.slice(0, 8000),
          model: msg.model.slice(0, 64),
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/chats/${safeId}`);
        } catch (err) {
          console.warn('Firestore chat save warning:', err);
        }
      }
    },
    [user]
  );

  const clearChatHistoryInFirestore = useCallback(
    async (messageIds: string[]) => {
      if (!user || messageIds.length === 0) return;
      try {
        const batch = writeBatch(db);
        messageIds.slice(0, 200).forEach((id) => {
          batch.delete(doc(db, 'users', user.uid, 'chats', sanitizeFirestoreId(id)));
        });
        await batch.commit();
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}/chats`);
        } catch (err) {
          console.warn('Firestore chat clear warning:', err);
        }
      }
    },
    [user]
  );

  const saveRescueProviderToFirestore = useCallback(
    async (provider: RescueProvider) => {
      if (!user) return;
      const safeId = sanitizeFirestoreId(provider.id);
      try {
        await setDoc(doc(db, 'rescue_providers', safeId), {
          id: safeId,
          ownerUid: user.uid,
          nameAr: provider.nameAr.trim().slice(0, 160),
          serviceType: provider.serviceType,
          city: provider.city.trim().slice(0, 64),
          district: (provider.district || '').trim().slice(0, 120),
          streetDescription: (provider.streetDescription || '').trim().slice(0, 240),
          nearestLandmark: (provider.nearestLandmark || '').trim().slice(0, 240),
          phone: provider.phone.trim().slice(0, 32),
          whatsapp: (provider.whatsapp || provider.phone).trim().slice(0, 32),
          lat: Math.max(-90, Math.min(90, Number(provider.lat))),
          lng: Math.max(-180, Math.min(180, Number(provider.lng))),
          is24Hours: Boolean(provider.is24Hours),
          servicesOffered: (provider.servicesOffered || []).slice(0, 15).map((s) => String(s).slice(0, 80)),
          freeRegistered: true,
          verified: Boolean(provider.verified),
          rating: Math.max(1, Math.min(5, Number(provider.rating || 5))),
          ratingCount: Math.max(0, Math.round(provider.ratingCount || 1)),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.CREATE, `rescue_providers/${safeId}`);
        } catch (err) {
          console.warn('Firestore save rescue provider warning:', err);
        }
      }
    },
    [user]
  );

  const saveRescueRequestToFirestore = useCallback(
    async (reqItem: RescueRequest) => {
      if (!user) return;
      const safeId = sanitizeFirestoreId(reqItem.id);
      try {
        await setDoc(doc(db, 'rescue_requests', safeId), {
          id: safeId,
          ownerUid: user.uid,
          requesterName: reqItem.requesterName.trim().slice(0, 100),
          phone: reqItem.phone.trim().slice(0, 32),
          vehicleInfo: reqItem.vehicleInfo.trim().slice(0, 160),
          issueType: reqItem.issueType,
          issueDetails: (reqItem.issueDetails || '').trim().slice(0, 800),
          lat: Math.max(-90, Math.min(90, Number(reqItem.lat))),
          lng: Math.max(-180, Math.min(180, Number(reqItem.lng))),
          streetDescription: (reqItem.streetDescription || '').trim().slice(0, 240),
          nearestLandmark: (reqItem.nearestLandmark || '').trim().slice(0, 240),
          ...(reqItem.destinationText ? { destinationText: reqItem.destinationText.trim().slice(0, 200) } : {}),
          ...(typeof reqItem.compassHeading === 'number'
            ? { compassHeading: Math.max(0, Math.min(360, Number(reqItem.compassHeading))) }
            : {}),
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.CREATE, `rescue_requests/${safeId}`);
        } catch (err) {
          console.warn('Firestore save rescue request warning:', err);
        }
      }
    },
    [user]
  );

  const updateRescueRequestStatusInFirestore = useCallback(
    async (requestId: string, status: RescueRequest['status']) => {
      if (!user) return;
      const safeId = sanitizeFirestoreId(requestId);
      const path = `rescue_requests/${safeId}`;
      try {
        await updateDoc(doc(db, 'rescue_requests', safeId), {
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.UPDATE, path);
        } catch (err) {
          console.warn('Firestore update rescue status warning:', err);
        }
      }
    },
    [user]
  );

  const toggleFavoriteInFirestore = useCallback(
    async (item: FavoriteItem, isCurrentlyFavorited: boolean) => {
      if (!user) return;
      const safeFavId = sanitizeFirestoreId(item.id);
      const safeItemId = sanitizeFirestoreId(item.itemId);
      const path = `users/${user.uid}/favorites/${safeFavId}`;
      const favRef = doc(db, 'users', user.uid, 'favorites', safeFavId);

      try {
        if (isCurrentlyFavorited) {
          await deleteDoc(favRef);
        } else {
          const safeImage =
            item.image && item.image.length <= 512 && !item.image.startsWith('data:')
              ? item.image
              : undefined;
          await setDoc(favRef, {
            id: safeFavId,
            userId: user.uid,
            itemId: safeItemId,
            itemType: item.itemType,
            titleAr: (item.titleAr || 'عنصر محفوظ').slice(0, 200),
            ...(item.titleEn ? { titleEn: item.titleEn.slice(0, 200) } : {}),
            ...(item.subtitleAr ? { subtitleAr: item.subtitleAr.slice(0, 200) } : {}),
            ...(typeof item.price === 'number' && Number.isFinite(item.price) && item.price >= 0
              ? { price: item.price }
              : {}),
            ...(item.priceUnitAr ? { priceUnitAr: item.priceUnitAr.slice(0, 32) } : {}),
            ...(item.city ? { city: item.city.slice(0, 64) } : {}),
            ...(safeImage ? { image: safeImage } : {}),
            createdAt: serverTimestamp(),
          });
        }
      } catch (error) {
        try {
          handleFirestoreError(
            error,
            isCurrentlyFavorited ? OperationType.DELETE : OperationType.CREATE,
            path
          );
        } catch (err) {
          console.warn('Firestore favorite toggle warning:', err);
        }
      }
    },
    [user]
  );

  const syncLocalFavoritesToFirestore = useCallback(
    async (items: FavoriteItem[]) => {
      if (!user || items.length === 0) return;
      try {
        const batch = writeBatch(db);
        items.slice(0, 50).forEach((item) => {
          const safeFavId = sanitizeFirestoreId(item.id);
          const safeItemId = sanitizeFirestoreId(item.itemId);
          const safeImage =
            item.image && item.image.length <= 512 && !item.image.startsWith('data:')
              ? item.image
              : undefined;
          const favRef = doc(db, 'users', user.uid, 'favorites', safeFavId);
          batch.set(favRef, {
            id: safeFavId,
            userId: user.uid,
            itemId: safeItemId,
            itemType: item.itemType,
            titleAr: (item.titleAr || 'عنصر محفوظ').slice(0, 200),
            ...(item.titleEn ? { titleEn: item.titleEn.slice(0, 200) } : {}),
            ...(item.subtitleAr ? { subtitleAr: item.subtitleAr.slice(0, 200) } : {}),
            ...(typeof item.price === 'number' && Number.isFinite(item.price) && item.price >= 0
              ? { price: item.price }
              : {}),
            ...(item.priceUnitAr ? { priceUnitAr: item.priceUnitAr.slice(0, 32) } : {}),
            ...(item.city ? { city: item.city.slice(0, 64) } : {}),
            ...(safeImage ? { image: safeImage } : {}),
            createdAt: serverTimestamp(),
          });
        });
        await batch.commit();
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/favorites`);
        } catch (err) {
          console.warn('Firestore favorites batch sync warning:', err);
        }
      }
    },
    [user]
  );

  const deleteOwnAccountData = useCallback(
    async (
      scope: 'full_account' | 'chats_and_favorites' | 'ads_and_requests',
      reason?: string
    ): Promise<{ referenceId: string; deletedCount: number }> => {
      if (!user) {
        throw new Error('User must be signed in to delete account data.');
      }
      const refId = sanitizeFirestoreId(`del-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`);
      const email = (user.email || 'account@qitah.net').slice(0, 256);
      const safeReason = (reason || '').trim().slice(0, 500);
      let deletedCount = 0;

      try {
        await setDoc(doc(db, 'deletion_requests', refId), {
          id: refId,
          ownerUid: user.uid,
          email,
          scope,
          ...(safeReason ? { reason: safeReason } : {}),
          status: 'pending',
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `deletion_requests/${refId}`);
      }

      try {
        const batch = writeBatch(db);

        if (scope === 'full_account' || scope === 'chats_and_favorites') {
          remoteChatMessages.slice(0, 150).forEach((msg) => {
            batch.delete(doc(db, 'users', user.uid, 'chats', sanitizeFirestoreId(msg.id)));
            deletedCount += 1;
          });
          remoteFavorites.slice(0, 100).forEach((fav) => {
            batch.delete(doc(db, 'users', user.uid, 'favorites', sanitizeFirestoreId(fav.id)));
            deletedCount += 1;
          });
        }

        if (scope === 'full_account' || scope === 'ads_and_requests') {
          remoteRescueRequests.slice(0, 50).forEach((reqItem) => {
            batch.delete(doc(db, 'rescue_requests', sanitizeFirestoreId(reqItem.id)));
            deletedCount += 1;
          });
        }

        if (scope === 'full_account') {
          batch.delete(doc(db, 'users', user.uid, 'private', 'info'));
          batch.delete(doc(db, 'users', user.uid));
          deletedCount += 2;
        }

        if (deletedCount > 0) {
          await batch.commit();
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}`);
      }

      if (scope === 'full_account' || scope === 'chats_and_favorites') {
        setRemoteChatMessages([]);
        setRemoteFavorites([]);
      }
      if (scope === 'full_account' || scope === 'ads_and_requests') {
        setRemoteRescueRequests([]);
      }
      if (scope === 'full_account') {
        cachedWorkspaceToken = null;
        setWorkspaceAccessToken(null);
        await signOut(auth);
      }

      return { referenceId: refId.toUpperCase(), deletedCount };
    },
    [user, remoteChatMessages, remoteFavorites, remoteRescueRequests]
  );

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authLoading,
        firestoreConnected,
        remoteStores,
        remoteAds,
        remoteUserRatings,
        remoteChatMessages,
        remoteRescueProviders,
        remoteRescueRequests,
        remoteFavorites,
        remoteFavoritesLoaded,
        workspaceAccessToken,
        authError,
        isSigningIn,
        clearAuthError,
        signInWithGoogle,
        connectGoogleWorkspace,
        clearWorkspaceAccessToken,
        signOutUser,
        saveStoreToFirestore,
        rateStoreInFirestore,
        saveAdToFirestore,
        deleteAdFromFirestore,
        saveChatMessageToFirestore,
        clearChatHistoryInFirestore,
        saveRescueProviderToFirestore,
        saveRescueRequestToFirestore,
        updateRescueRequestStatusInFirestore,
        toggleFavoriteInFirestore,
        syncLocalFavoritesToFirestore,
        deleteOwnAccountData,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
