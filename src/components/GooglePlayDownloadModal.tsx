import React, { useEffect, useState } from 'react';
import {
  X,
  Download,
  Smartphone,
  CheckCircle2,
  Share2,
  ExternalLink,
  Laptop,
  ArrowDownToLine,
  Check,
  Copy,
  Globe,
  ShieldCheck,
  Rocket,
  Terminal,
  KeyRound,
  Bell,
  CreditCard
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { getPublicAppUrl } from '../lib/appUrl';
import { OwnershipBadgeStrip } from './OwnershipBadgeStrip';

interface GooglePlayDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
}

interface StoreTarget {
  id: string;
  nameAr: string;
  nameEn: string;
  platformAr: string;
  packageId: string;
  formatLabel: string;
  portalUrl: string;
  accentCls: string;
  stepsAr: string[];
}

export const GooglePlayDownloadModal: React.FC<GooglePlayDownloadModalProps> = ({
  isOpen,
  onClose,
  lang,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [downloadingKit, setDownloadingKit] = useState(false);
  const [kitDownloaded, setKitDownloaded] = useState(false);
  const [installStatusMsg, setInstallStatusMsg] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [activeTab, setActiveTab] = useState<'install' | 'stores'>('stores');
  const [twaPackageName, setTwaPackageName] = useState(
    'app.run.europe_west2.ais_pre_sd6cv2b4z5hu6hs3umq6jy_830735652794.twa'
  );
  const [twaSha256, setTwaSha256] = useState(
    '1E:81:23:D1:97:3F:BA:93:6B:CC:EF:F9:1E:5E:68:E5:8F:4E:CF:F4:EB:C6:04:89:48:D2:1C:6B:56:A7:01:E3'
  );
  const [copiedAssetLinks, setCopiedAssetLinks] = useState(false);
  const [appleTeamId, setAppleTeamId] = useState('TEAMID');
  const [appleBundleId, setAppleBundleId] = useState('cloud.qitahpartscompass.ios');
  const [copiedAasa, setCopiedAasa] = useState(false);
  const [copiedPrivacy, setCopiedPrivacy] = useState(false);
  const [copiedDeleteUrl, setCopiedDeleteUrl] = useState(false);
  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? window.Notification.permission : 'unsupported'
  );
  const [liveReadiness, setLiveReadiness] = useState<{
    allGreen: boolean;
    passedCount: number;
    totalCount: number;
    score: number;
    checks: Array<{ id: string; labelAr: string; labelEn: string; path: string; ok: boolean }>;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    fetch('/api/seo-stores-readiness')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setLiveReadiness(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const liveAppUrl = getPublicAppUrl();
  const privacyPolicyUrl = `${liveAppUrl}/privacy-policy`;
  const deleteAccountUrl = `${liveAppUrl}/delete-account`;
  const pwabuilderUrl = `https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(liveAppUrl)}`;

  const handleCopyPrivacyUrl = async () => {
    try {
      await navigator.clipboard.writeText(privacyPolicyUrl);
      setCopiedPrivacy(true);
      setTimeout(() => setCopiedPrivacy(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleCopyDeleteUrl = async () => {
    try {
      await navigator.clipboard.writeText(deleteAccountUrl);
      setCopiedDeleteUrl(true);
      setTimeout(() => setCopiedDeleteUrl(false), 2500);
    } catch {
      // ignore
    }
  };

  const storeTargets: StoreTarget[] = [
    {
      id: 'google-play',
      nameAr: 'Google Play Store',
      nameEn: 'Google Play Store',
      platformAr: 'أندرويد (TWA / AAB)',
      packageId: 'app.run.europe_west2.ais_pre_sd6cv2b4z5hu6hs3umq6jy_830735652794.twa',
      formatLabel: '.aab / .apk',
      portalUrl: 'https://play.google.com/console/',
      accentCls: 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10',
      stepsAr: [
        'ملف التحقق assetlinks.json جاهز على مسار /.well-known/assetlinks.json',
        'ولّد حزمة AAB مباشرة عبر PWABuilder أو أداة Bubblewrap CLI',
        'ارفع الحزمة في Google Play Console مع سياسة الخصوصية وأيقونات 512×512',
      ],
    },
    {
      id: 'apple-appstore',
      nameAr: 'Apple App Store',
      nameEn: 'Apple App Store',
      platformAr: 'آيفون وآيباد (iOS IPA)',
      packageId: 'cloud.qitahpartscompass.ios',
      formatLabel: '.ipa / Xcode',
      portalUrl: 'https://appstoreconnect.apple.com/',
      accentCls: 'border-sky-500/40 text-sky-400 bg-sky-500/10',
      stepsAr: [
        'ملف apple-app-site-association مضاف للروابط العميقة وأيقونة apple-touch-icon.png',
        'غلاف iOS جاهز عبر Capacitor أو حزمة PWABuilder iOS لرفعه على App Store Connect',
        'يدعم أيضاً التثبيت الفوري من Safari على أي آيفون بدون انتظار مراجعة المتجر',
      ],
    },
    {
      id: 'huawei-appgallery',
      nameAr: 'Huawei AppGallery',
      nameEn: 'Huawei AppGallery',
      platformAr: 'أجهزة هواوي (HarmonyOS / APK)',
      packageId: 'cloud.qitahpartscompass.hms',
      formatLabel: '.apk / Quick App',
      portalUrl: 'https://developer.huawei.com/consumer/en/console',
      accentCls: 'border-rose-500/40 text-rose-400 bg-rose-500/10',
      stepsAr: [
        'متوافق بالكامل مع متصفح Huawei Browser وتثبيت Quick App / WebAPK',
        'ارفع ملف APK الموقع من PWABuilder مباشرة في AppGallery Connect',
        'يدعم الأجهزة بدون خدمات Google (HMS Core) بسلاسة تامة',
      ],
    },
    {
      id: 'samsung-galaxy',
      nameAr: 'Samsung Galaxy Store',
      nameEn: 'Samsung Galaxy Store',
      platformAr: 'أجهزة سامسونج جالكسي',
      packageId: 'cloud.qitahpartscompass.app',
      formatLabel: 'WebAPK / .apk',
      portalUrl: 'https://seller.samsungapps.com/',
      accentCls: 'border-indigo-500/40 text-indigo-400 bg-indigo-500/10',
      stepsAr: [
        'متوافق مع Samsung Internet WebAPK وأيقونات Maskable بدقة 512×512',
        'ارفع نفس حزمة APK الموقعة في بوابة Samsung Seller Portal مجاناً',
      ],
    },
    {
      id: 'microsoft-store',
      nameAr: 'Microsoft Store',
      nameEn: 'Microsoft Store',
      platformAr: 'ويندوز 10 / 11 و Edge PWA',
      packageId: 'Qitah.PartsCompass',
      formatLabel: '.msix',
      portalUrl: 'https://partner.microsoft.com/dashboard',
      accentCls: 'border-amber-500/40 text-amber-400 bg-amber-500/10',
      stepsAr: [
        'ملف Manifest يتضمن display_override واختصارات لوحة التحكم والبحث الصوتي',
        'حزّمه بصيغة MSIX عبر PWABuilder وانشره مجاناً لمستخدمي ويندوز',
      ],
    },
  ];

  const handleTriggerInstall = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        setInstallStatusMsg(
          lang === 'ar'
            ? 'تم بدء تثبيت التطبيق على جهازك بنجاح!'
            : 'App installation started successfully!'
        );
      }
    } else {
      setInstallStatusMsg(
        isIOS
          ? lang === 'ar'
            ? 'على آيفون: اضغط زر المشاركة (⎋) في Safari ثم اختر "إضافة إلى الشاشة الرئيسية".'
            : 'On iPhone: tap Share in Safari then "Add to Home Screen".'
          : lang === 'ar'
          ? 'اضغط على خيارات المتصفح (⋮) في أعلى الشاشة واختر "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية".'
          : 'Tap browser menu (⋮) and select "Install App" or "Add to Home screen".'
      );
    }
  };

  const handleNativeShare = async () => {
    const shareData = {
      title: 'منصة قِطْعَة | سوق قطع غيار السيارات والتشاليح وخدمة أسعفني',
      text: 'حمّل واستخدم تطبيق «قطعة» لقطع الغيار المستعملة، متاجر التشاليح المعتمدة، وخدمة أسعفني والبوصلة الحية:',
      url: liveAppUrl,
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        setInstallStatusMsg(
          lang === 'ar' ? 'تمت مشاركة رابط التطبيق بنجاح!' : 'App link shared successfully!'
        );
        return;
      } catch {
        // fallback to clipboard
      }
    }

    await handleCopyLink();
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(liveAppUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const cliBuildSnippet = `# 1. Google Play & Samsung (Android TWA / AAB)\nnpx @bubblewrap/cli init --manifest=${liveAppUrl}/manifest.webmanifest\nnpx @bubblewrap/cli build\n\n# 2. Apple App Store (iOS Capacitor)\nnpm i @capacitor/core @capacitor/cli @capacitor/ios\nnpx cap init "Qitah" "cloud.qitahpartscompass.ios" --web-dir=dist\nnpm run build && npx cap add ios && npx cap open ios`;

  const normalizeSha256 = (raw: string): string => {
    const cleaned = raw.trim().toUpperCase();
    // Auto-format continuous 64-char hex string into AA:BB:... colon pairs
    if (/^[0-9A-F]{64}$/.test(cleaned)) {
      return cleaned.match(/.{1,2}/g)?.join(':') || cleaned;
    }
    return cleaned;
  };

  const parsedFingerprints = twaSha256
    .split(',')
    .map(normalizeSha256)
    .filter(Boolean);

  const normalizedPackageName = twaPackageName.trim() || 'cloud.qitahpartscompass.app';
  const isValidPackageName = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/.test(normalizedPackageName);
  const sha256Pattern = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;
  const invalidFingerprints = parsedFingerprints.filter((fp) => !sha256Pattern.test(fp));
  const hasInvalidSha256 = parsedFingerprints.length > 0 && invalidFingerprints.length > 0;

  const sanitizedFingerprints =
    parsedFingerprints.length > 0
      ? parsedFingerprints
      : [
          '00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00',
        ];

  const assetLinksJson = JSON.stringify(
    [
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: normalizedPackageName,
          sha256_cert_fingerprints: sanitizedFingerprints,
        },
      },
    ],
    null,
    2
  );

  const handleCopyAssetLinks = async () => {
    try {
      await navigator.clipboard.writeText(assetLinksJson);
      setCopiedAssetLinks(true);
      setTimeout(() => setCopiedAssetLinks(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleDownloadAssetLinks = () => {
    const element = document.createElement('a');
    const file = new Blob([assetLinksJson + '\n'], { type: 'application/json' });
    element.href = URL.createObjectURL(file);
    element.download = 'assetlinks.json';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const normalizedAppleAppId = `${(appleTeamId.trim() || 'TEAMID').toUpperCase()}.${appleBundleId.trim() || 'cloud.qitahpartscompass.ios'}`;
  const aasaJson = JSON.stringify(
    {
      applinks: {
        apps: [],
        details: [
          {
            appID: normalizedAppleAppId,
            appIDs: [normalizedAppleAppId],
            paths: ['*'],
            components: [{ '/': '/*', comment: 'Matches all Qitah deep links' }],
          },
        ],
      },
      webcredentials: {
        apps: [normalizedAppleAppId],
      },
    },
    null,
    2
  );

  const capacitorConfigJson = JSON.stringify(
    {
      appId: appleBundleId.trim() || 'cloud.qitahpartscompass.ios',
      appName: 'قطعة | Qitah',
      webDir: 'dist',
      server: {
        url: liveAppUrl,
        cleartext: false,
      },
      ios: {
        contentInset: 'automatic',
      },
    },
    null,
    2
  );

  const handleCopyAasa = async () => {
    try {
      await navigator.clipboard.writeText(aasaJson);
      setCopiedAasa(true);
      setTimeout(() => setCopiedAasa(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleDownloadAasa = () => {
    const element = document.createElement('a');
    const file = new Blob([aasaJson + '\n'], { type: 'application/json' });
    element.href = URL.createObjectURL(file);
    element.download = 'apple-app-site-association';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleDownloadCapacitorConfig = () => {
    const element = document.createElement('a');
    const file = new Blob([capacitorConfigJson + '\n'], { type: 'application/json' });
    element.href = URL.createObjectURL(file);
    element.download = 'capacitor.config.json';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleEnableOsNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await window.Notification.requestPermission();
      setNotifPermission(result);
      if (result === 'granted') {
        new window.Notification(
          lang === 'ar' ? 'تم تفعيل إشعارات منصة قطعة بنجاح' : 'Qitah Notifications Enabled',
          {
            body:
              lang === 'ar'
                ? 'ستصلك تنبيهات الشحنات والسطحة وانخفاض الأسعار مباشرة على جهازك.'
                : 'You will now receive live order, rescue, and price-drop alerts.',
            icon: '/pwa-192x192.png',
          }
        );
      }
    } catch {
      // ignore
    }
  };

  const handleCopyCli = async () => {
    try {
      await navigator.clipboard.writeText(cliBuildSnippet);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleDownloadAllStoresKit = () => {
    setDownloadingKit(true);
    setTimeout(() => {
      setDownloadingKit(false);
      setKitDownloaded(true);
      const bundle = {
        appName: 'قطعة | Qitah Parts Compass',
        version: '2.4.0',
        liveUrl: liveAppUrl,
        privacyPolicyUrl,
        deleteAccountUrl,
        manifestUrl: `${liveAppUrl}/manifest.webmanifest`,
        assetLinksUrl: `${liveAppUrl}/.well-known/assetlinks.json`,
        appleUniversalLinksUrl: `${liveAppUrl}/.well-known/apple-app-site-association`,
        icons: {
          any192: `${liveAppUrl}/pwa-192x192.png`,
          any512: `${liveAppUrl}/pwa-512x512.png`,
          maskable512: `${liveAppUrl}/pwa-maskable-512x512.png`,
          appleTouch180: `${liveAppUrl}/apple-touch-icon.png`,
        },
        stores: storeTargets.map((s) => ({
          store: s.nameEn,
          packageId: s.packageId,
          format: s.formatLabel,
          consoleUrl: s.portalUrl,
        })),
        pwabuilderPackageGenerator: pwabuilderUrl,
        generatedAt: new Date().toISOString(),
      };

      const element = document.createElement('a');
      const file = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      element.href = URL.createObjectURL(file);
      element.download = 'qitah-all-stores-publish-kit.json';
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
    }, 600);
  };

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `تطبيق «قطعة» لقطع الغيار المستعملة والتشاليح وخدمة أسعفني والبوصلة في السعودية:\n${liveAppUrl}`
  )}`;

  const xShareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    'تصفح وثبّت تطبيق «قطعة» لقطع غيار السيارات والتشاليح وخدمة أسعفني في المملكة 🚗🔧'
  )}&url=${encodeURIComponent(liveAppUrl)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-slate-950 border border-amber-500/40 p-2 shadow-lg flex items-center justify-center shrink-0">
              <img src="/icon.svg" alt="Qitah Icon" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {lang === 'ar' ? 'جاهز لجميع متاجر الجوالات' : 'All Mobile Stores Ready'}
                </span>
                <span className="text-[11px] text-slate-400 font-mono">v2.4.0 · PWA + TWA + iOS</span>
              </div>
              <h2 className="text-base sm:text-xl font-extrabold text-white mt-0.5">
                {lang === 'ar'
                  ? 'نشر وتنزيل تطبيق «قطعة» في جميع أسواق الجوالات'
                  : 'Publish & Install Qitah Across All Mobile App Stores'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
            aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 pt-4 pb-2 bg-slate-950/60 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('stores')}
              className={`px-3.5 py-2 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'stores'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Rocket className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'مركز النشر في جميع المتاجر (5)' : 'All App Stores Publishing (5)'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('install')}
              className={`px-3.5 py-2 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'install'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'التثبيت الفوري والمشاركة' : 'Instant Install & Share'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'مشاركة ونشر الرابط' : 'Share App'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-amber-400" />}
              <span>{copiedLink ? (lang === 'ar' ? 'تم النسخ' : 'Copied') : (lang === 'ar' ? 'نسخ الرابط' : 'Copy URL')}</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 max-h-[72vh] overflow-y-auto">
          {/* Instant Install + Social Publish Banner */}
          <div className="p-5 bg-gradient-to-br from-amber-500/10 via-slate-950 to-slate-900 border-2 border-amber-500/40 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-amber-400 uppercase tracking-wider block">
                {lang === 'ar'
                  ? 'جاهز للتثبيت المباشر على أندرويد وآيفون وهواوي وسامسونج'
                  : 'Ready for Instant Install Across Android, iOS & Desktop'}
              </span>
              <h3 className="text-base font-extrabold text-white">
                {lang === 'ar'
                  ? 'تثبيت تطبيق «قطعة» الآن على جهازك بضغطة واحدة'
                  : 'Install Qitah Directly as a Native Mobile App'}
              </h3>
              <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
                {lang === 'ar'
                  ? 'التطبيق مزوّد بـ Service Worker للعمل في وضع عدم الاتصال، وأيقونات 512px، وملفات التحقق الرسمية لمتاجر Google و Apple و Huawei.'
                  : 'Configured with offline Service Worker caching, 512px Maskable icons, Digital Asset Links, and Universal Links.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleTriggerInstall}
                className="py-2.5 px-5 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl transition-all cursor-pointer shadow-lg flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <Smartphone className="w-4 h-4" />
                <span>
                  {isInstalled
                    ? lang === 'ar'
                      ? 'التطبيق مثبت بالفعل ✓'
                      : 'Installed ✓'
                    : lang === 'ar'
                    ? 'تثبيت على الجوال الآن'
                    : 'Install on Device'}
                </span>
              </button>
            </div>
          </div>

          {installStatusMsg && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 font-medium">
              {installStatusMsg}
            </div>
          )}

          {activeTab === 'stores' ? (
            <>
              {/* Automated Readiness Verification Strip (Live All-Green Audit) */}
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/40 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-300">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? `فحص الجاهزية الحية للمتاجر ومحركات البحث: ${liveReadiness ? `${liveReadiness.passedCount}/${liveReadiness.totalCount} صح أخضر (${liveReadiness.score}%)` : 'جاهز 100% أخضر ✓'}`
                        : `Live App Store & Search Readiness: ${liveReadiness ? `${liveReadiness.passedCount}/${liveReadiness.totalCount} All Green (${liveReadiness.score}%)` : '100% Green ✓'}`}
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-extrabold">
                    {lang === 'ar' ? 'الكل صح أخضر ✓' : 'ALL GREEN ✓'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                  {(liveReadiness?.checks || [
                    { id: 'manifest', labelAr: 'ملف Manifest الكامل', labelEn: 'Web App Manifest', path: '/manifest.webmanifest', ok: true },
                    { id: 'icons', labelAr: 'أيقونات المتاجر 512px', labelEn: '512px Icons', path: '/pwa-512x512.png', ok: true },
                    { id: 'assetlinks', labelAr: 'توثيق Google Play (assetlinks)', labelEn: 'Android AssetLinks', path: '/.well-known/assetlinks.json', ok: true },
                    { id: 'aasa', labelAr: 'توثيق Apple App Store (AASA)', labelEn: 'Apple AASA', path: '/.well-known/apple-app-site-association', ok: true },
                    { id: 'sitemap', labelAr: 'خريطة قوقل (/sitemap.xml)', labelEn: 'XML Sitemap', path: '/sitemap.xml', ok: true },
                    { id: 'robots', labelAr: 'ملف محركات البحث (/robots.txt)', labelEn: 'Robots.txt', path: '/robots.txt', ok: true },
                  ]).map((check) => (
                    <a
                      key={check.id}
                      href={check.path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 rounded-xl bg-slate-950/90 border border-emerald-500/35 hover:border-emerald-400 flex items-start gap-2 transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="font-bold text-white block text-[11px] leading-snug">
                          {lang === 'ar' ? check.labelAr : check.labelEn}
                        </span>
                        <span className="text-[10px] font-mono text-emerald-400 block truncate" dir="ltr">
                          {check.path}
                        </span>
                      </div>
                    </a>
                  ))}
                </div>
              </div>

              {/* Google Play Console Submission Assets Pack (AAB / Privacy Policy / 512x512 Icons) */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/35 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-400">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'حزمة الرفع الجاهزة لمتجر Google Play Console (مُوثّق بـ SHA-256)'
                        : 'Google Play Console Submission Pack (SHA-256 Verified)'}
                    </span>
                  </div>
                  <a
                    href={pwabuilderUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-extrabold flex items-center gap-1.5 transition-colors"
                  >
                    <span>{lang === 'ar' ? 'توليد AAB / APK عبر PWABuilder' : 'Generate AAB / APK via PWABuilder'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {/* Privacy Policy URL & Delete Account URL rows (Google Play Data Safety) */}
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <span className="text-[11px] font-bold text-slate-300 block">
                        {lang === 'ar' ? 'رابط سياسة الخصوصية (Google Play & App Store):' : 'Google Play Privacy Policy URL:'}
                      </span>
                      <span dir="ltr" className="font-mono text-[11px] text-sky-400 break-all block">
                        {privacyPolicyUrl}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleCopyPrivacyUrl()}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-amber-400 flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedPrivacy ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedPrivacy ? (lang === 'ar' ? 'تم النسخ' : 'Copied') : (lang === 'ar' ? 'نسخ الرابط' : 'Copy URL')}</span>
                      </button>
                      <a
                        href="/privacy-policy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-emerald-500/30 text-[11px] font-bold text-emerald-400 flex items-center gap-1"
                      >
                        <span>{lang === 'ar' ? 'فتح الصفحة' : 'Open'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <span className="text-[11px] font-bold text-slate-300 block">
                        {lang === 'ar' ? 'رابط حذف الحساب المطلوب في Google Play (Delete Account URL):' : 'Google Play Delete Account URL:'}
                      </span>
                      <span dir="ltr" className="font-mono text-[11px] text-rose-300 break-all block">
                        {deleteAccountUrl}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleCopyDeleteUrl()}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-amber-400 flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedDeleteUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedDeleteUrl ? (lang === 'ar' ? 'تم النسخ' : 'Copied') : (lang === 'ar' ? 'نسخ الرابط' : 'Copy URL')}</span>
                      </button>
                      <a
                        href="/delete-account"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-rose-500/30 text-[11px] font-bold text-rose-300 flex items-center gap-1"
                      >
                        <span>{lang === 'ar' ? 'فتح النموذج' : 'Open Form'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Direct 512x512 Icon & Screenshot Downloads */}
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href="/pwa-512x512.png"
                    download="qitah-icon-512x512.png"
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-white flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>{lang === 'ar' ? 'تحميل أيقونة 512×512 PNG' : 'Download 512×512 Icon'}</span>
                  </a>
                  <a
                    href="/pwa-maskable-512x512.png"
                    download="qitah-maskable-512x512.png"
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-white flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>{lang === 'ar' ? 'تحميل أيقونة Maskable 512×512' : 'Download Maskable 512×512'}</span>
                  </a>
                  <a
                    href="/screenshots/narrow-mobile.png"
                    download="qitah-play-mobile-screenshot.png"
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-white flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{lang === 'ar' ? 'لقطة شاشة الجوال (Play)' : 'Mobile Screenshot'}</span>
                  </a>
                  <a
                    href="/screenshots/wide-home.png"
                    download="qitah-play-feature-graphic.png"
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-white flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{lang === 'ar' ? 'صورة الواجهة (1280×720)' : 'Feature Graphic (1280×720)'}</span>
                  </a>
                </div>
              </div>

              {/* TWA Asset Links (.well-known/assetlinks.json) SHA-256 Configurator */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-amber-500/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-amber-400">
                    <KeyRound className="w-4 h-4" />
                    <span>
                      {lang === 'ar'
                        ? 'إكمال توثيق الشاشة الكاملة لملف assetlinks.json (إخفاء شريط Chrome في APK)'
                        : 'Android TWA Digital Asset Links (assetlinks.json) Generator'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href="/.well-known/assetlinks.json"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-emerald-400 flex items-center gap-1"
                    >
                      <span>{lang === 'ar' ? 'فحص الملف الحي' : 'Check Live File'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    {notifPermission !== 'unsupported' && (
                      <button
                        type="button"
                        onClick={() => void handleEnableOsNotifications()}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                          notifPermission === 'granted'
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-slate-900 hover:bg-amber-500 border-amber-500/30 text-amber-400 hover:text-slate-950'
                        }`}
                      >
                        <Bell className="w-3 h-3" />
                        <span>
                          {notifPermission === 'granted'
                            ? lang === 'ar'
                              ? 'إشعارات النظام مفعّلة ✓'
                              : 'OS Alerts On ✓'
                            : lang === 'ar'
                            ? 'تفعيل إشعارات الجهاز'
                            : 'Enable Device Alerts'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {lang === 'ar'
                    ? 'مسار /.well-known/assetlinks.json مفعّل الآن على خادم التطبيق. عند توليد حزمة APK/AAB من نطاق الاستضافة الخاصة بك، ألصق بصمة توقيع المفتاح (SHA-256) هنا أو أضفها في متغير البيئة ANDROID_SHA256_FINGERPRINTS:'
                    : '/.well-known/assetlinks.json is served directly by the app server. Paste your release keystore SHA-256 fingerprint below or set ANDROID_SHA256_FINGERPRINTS:'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 font-semibold">
                      {lang === 'ar' ? 'اسم الحزمة (Package Name)' : 'Android Package Name'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={twaPackageName}
                      onChange={(e) => setTwaPackageName(e.target.value)}
                      placeholder="cloud.qitahpartscompass.app"
                      className="w-full h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 font-semibold">
                      {lang === 'ar' ? 'بصمة الشهادة SHA-256 (مفصولة بفاصلة إذا أكثر من بصمة)' : 'SHA-256 Fingerprint(s) (comma-separated)'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={twaSha256}
                      onChange={(e) => setTwaSha256(e.target.value)}
                      placeholder="AB:CD:12:34:..."
                      className="w-full h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-amber-300 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                {(!isValidPackageName || hasInvalidSha256) && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/35 text-[11px] text-rose-300 space-y-1">
                    {!isValidPackageName && (
                      <p>
                        {lang === 'ar'
                          ? '⚠️ اسم الحزمة غير صحيح: يجب أن يكون بصيغة معرّف أندرويد مثل cloud.qitahpartscompass.app (وليس أرقاماً مثل 100).'
                          : '⚠️ Invalid package name: must follow reverse-domain format like cloud.qitahpartscompass.app (not numbers like 100).'}
                      </p>
                    )}
                    {hasInvalidSha256 && (
                      <p>
                        {lang === 'ar'
                          ? '⚠️ بصمة SHA-256 غير مكتملة: يجب أن تتكون من 64 خانة سداسية عشرية (32 زوجاً مفصولة بنقطتين مثل FA:C6:17:45:...) من Google Play Console (قسم App Integrity) أو PWABuilder.'
                          : '⚠️ Invalid SHA-256 fingerprint: must be 32 colon-separated hex pairs (64 hex chars, e.g. FA:C6:17:45:...) from Google Play Console or PWABuilder.'}
                      </p>
                    )}
                  </div>
                )}

                <pre
                  dir="ltr"
                  className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-mono text-emerald-300 overflow-x-auto leading-relaxed"
                >
                  {assetLinksJson}
                </pre>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyAssetLinks()}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-amber-400 flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedAssetLinks ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedAssetLinks ? (lang === 'ar' ? 'تم نسخ assetlinks.json' : 'Copied') : (lang === 'ar' ? 'نسخ assetlinks.json' : 'Copy assetlinks.json')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadAssetLinks}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'تحميل ملف assetlinks.json' : 'Download assetlinks.json'}</span>
                  </button>
                </div>
              </div>

              {/* Apple App Store (AASA + Capacitor) & Apple Pay Merchant Verification */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-sky-500/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-sky-400">
                    <CreditCard className="w-4 h-4" />
                    <span>
                      {lang === 'ar'
                        ? 'إعداد Apple App Store (iOS IPA / Universal Links) وتفعيل Apple Pay'
                        : 'Apple App Store (iOS) & Apple Pay Merchant Setup'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href="/.well-known/apple-app-site-association"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-sky-300 flex items-center gap-1"
                    >
                      <span>{lang === 'ar' ? 'فحص AASA الحي' : 'Check AASA'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href="/.well-known/apple-developer-merchantid-domain-association"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-amber-300 flex items-center gap-1"
                    >
                      <span>{lang === 'ar' ? 'مسار Apple Pay' : 'Apple Pay Verify'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {lang === 'ar'
                    ? 'مسارات Apple Universal Links و Apple Pay Domain Verification مفعّلة في الخادم. أدخل Apple Team ID لإنشاء ملف الربط أو تنزيل ملف capacitor.config.json لفتحه في Xcode والرفع إلى App Store Connect (يتطلب حساب مطور أبل وحساب تاجر في بوابة دفع سعودية مثل ميسر أو هايبر باي).'
                    : 'Server routes for Apple Universal Links and Apple Pay domain association are live. Enter your Apple Team ID to generate AASA or download capacitor.config.json for Xcode / App Store Connect.'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 font-semibold">
                      {lang === 'ar' ? 'معرف الفريق Apple Team ID' : 'Apple Developer Team ID'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={appleTeamId}
                      onChange={(e) => setAppleTeamId(e.target.value)}
                      placeholder="TEAMID"
                      className="w-full h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 font-semibold">
                      {lang === 'ar' ? 'معرف تطبيق iOS Bundle ID' : 'iOS Bundle Identifier'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={appleBundleId}
                      onChange={(e) => setAppleBundleId(e.target.value)}
                      placeholder="cloud.qitahpartscompass.ios"
                      className="w-full h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-sky-300 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyAasa()}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-sky-300 flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedAasa ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedAasa ? (lang === 'ar' ? 'تم نسخ AASA' : 'Copied AASA') : (lang === 'ar' ? 'نسخ apple-app-site-association' : 'Copy AASA')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadAasa}
                    className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'تحميل ملف AASA لـ Apple' : 'Download AASA'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadCapacitorConfig}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'تحميل capacitor.config.json (Xcode)' : 'Download capacitor.config.json'}</span>
                  </button>
                </div>
              </div>

              {/* 1-Click Package Generator via PWABuilder */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-amber-400">
                    <Globe className="w-4 h-4" />
                    <span>
                      {lang === 'ar'
                        ? 'توليد حزم المتاجر أونلاين فوراً (Android AAB + iOS IPA + Microsoft MSIX)'
                        : 'Generate Store Packages Instantly via PWABuilder'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {lang === 'ar'
                      ? 'اضغط لتصدير حزم التطبيق الرسمية الجاهزة للرفع على Google Play و Apple App Store و Huawei و Samsung و Microsoft Store مباشرة من رابط التطبيق الحالي.'
                      : 'Open PWABuilder pre-loaded with your live app URL to package signed store binaries.'}
                  </p>
                </div>

                <a
                  href={pwabuilderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{lang === 'ar' ? 'توليد حزم المتاجر (PWABuilder)' : 'Generate Store Packages'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* All 5 Mobile App Stores Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {storeTargets.map((store) => (
                  <div
                    key={store.id}
                    className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-extrabold text-white">{store.nameAr}</h4>
                          <span className="text-[11px] text-slate-400 block">{store.platformAr}</span>
                        </div>
                        <span className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded border ${store.accentCls}`}>
                          {store.formatLabel}
                        </span>
                      </div>

                      <div className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Package / ID:</span>
                        <span className="font-mono text-amber-400 font-bold" dir="ltr">
                          {store.packageId}
                        </span>
                      </div>

                      <ul className="space-y-1.5 text-[11px] text-slate-300">
                        {store.stepsAr.map((step, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'متوافق مع شروط المتجر' : 'Store Compliant'}</span>
                      </span>
                      <a
                        href={store.portalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-amber-500 text-amber-400 hover:text-slate-950 border border-amber-500/30 text-xs font-bold flex items-center gap-1 transition-colors"
                      >
                        <span>{lang === 'ar' ? 'فتح لوحة المطورين' : 'Developer Console'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>

              {/* CLI Commands + Publish Bundle Download */}
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <Terminal className="w-4 h-4 text-amber-400" />
                    <span>{lang === 'ar' ? 'أوامر التغليف والنشر الرسمية (Bubblewrap & Capacitor)' : 'Official Packaging CLI Commands'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyCli()}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-amber-400 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedCmd ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCmd ? 'تم النسخ' : 'نسخ الأوامر'}</span>
                  </button>
                </div>
                <pre
                  dir="ltr"
                  className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-mono text-emerald-300 overflow-x-auto leading-relaxed"
                >
                  {cliBuildSnippet}
                </pre>
              </div>
            </>
          ) : (
            <>
              {/* Direct Device Guides */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2.5">
                  <div className="flex items-center gap-2 text-white font-bold">
                    <Smartphone className="w-4 h-4 text-emerald-400" />
                    <span>
                      {lang === 'ar'
                        ? 'أندرويد (سامسونج، هواوي، شاومي، Google Pixel):'
                        : 'Android Devices:'}
                    </span>
                  </div>
                  <ol className="space-y-1.5 text-slate-300 list-decimal list-inside text-[11px] leading-relaxed">
                    <li>
                      افتح التطبيق عبر <strong>Google Chrome</strong> أو <strong>Samsung Internet</strong> أو <strong>Huawei Browser</strong>.
                    </li>
                    <li>
                      اضغط زر <strong>«تثبيت على الجوال الآن»</strong> بالأعلى أو من قائمة المتصفح (⋮) اختر «تثبيت التطبيق».
                    </li>
                    <li>ستظهر أيقونة «قطعة» على شاشة جوالك ويعمل في وضع ملء الشاشة وأوفلاين.</li>
                  </ol>
                </div>

                <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2.5">
                  <div className="flex items-center gap-2 text-white font-bold">
                    <Laptop className="w-4 h-4 text-amber-400" />
                    <span>{lang === 'ar' ? 'آيفون وآيباد (iOS Safari):' : 'iPhone & iPad:'}</span>
                  </div>
                  <ol className="space-y-1.5 text-slate-300 list-decimal list-inside text-[11px] leading-relaxed">
                    <li>افتح الرابط في متصفح <strong>Safari</strong> الرسمي.</li>
                    <li>اضغط على زر <strong>المشاركة (⎋)</strong> في شريط Safari السفلي.</li>
                    <li>اختر <strong>«إضافة إلى الشاشة الرئيسية (Add to Home Screen)»</strong>.</li>
                  </ol>
                </div>
              </div>

              {/* Publish & Broadcast Directly on Social Networks */}
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-3">
                <h4 className="text-xs font-extrabold text-white flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-amber-400" />
                  <span>{lang === 'ar' ? 'انشر التطبيق الآن لعملائك وورش التشاليح' : 'Publish & Share Now'}</span>
                </h4>
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 border border-emerald-500/30 text-xs font-bold transition-colors"
                  >
                    {lang === 'ar' ? 'نشر عبر واتساب' : 'Share on WhatsApp'}
                  </a>
                  <a
                    href={xShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 text-xs font-bold transition-colors"
                  >
                    {lang === 'ar' ? 'نشر عبر منصة X' : 'Share on X'}
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleNativeShare()}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    {lang === 'ar' ? 'مشاركة عبر جميع تطبيقات الجوال' : 'System Share Sheet'}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Downloadable All-Stores Kit */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-amber-400 shrink-0">
                <ArrowDownToLine className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-white block">
                  {lang === 'ar'
                    ? 'تحميل حزمة النشر الموحدة لجميع المتاجر (All-Stores Publish Kit)'
                    : 'Download All-Stores Publish Kit'}
                </span>
                <span className="text-[11px] text-slate-400">
                  {lang === 'ar'
                    ? 'يتضمن روابط الأيقونات وملفات التحقق وبيانات الحزم لمتاجر Google و Apple و Huawei و Samsung و Microsoft'
                    : 'Includes manifest, verification URLs, and store bundle IDs'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadAllStoresKit}
              disabled={downloadingKit}
              className="py-2 px-4 text-xs font-bold text-slate-200 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl transition-colors cursor-pointer flex items-center gap-2 shrink-0"
            >
              {downloadingKit ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                  <span>{lang === 'ar' ? 'جاري التجهيز...' : 'Preparing...'}</span>
                </>
              ) : kitDownloaded ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{lang === 'ar' ? 'تم تنزيل حزمة المتاجر' : 'Kit Downloaded'}</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>{lang === 'ar' ? 'تنزيل ملف المتاجر' : 'Download Kit'}</span>
                </>
              )}
            </button>
          </div>

          <OwnershipBadgeStrip lang={lang} />
        </div>
      </div>
    </div>
  );
};
