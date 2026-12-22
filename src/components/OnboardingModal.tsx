import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  FileCheck2,
  MapPin,
  Mic,
  Navigation,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  Truck,
  Volume2,
  Wrench,
} from 'lucide-react';

interface OnboardingModalProps {
  isOpen: boolean;
  lang: 'ar' | 'en';
  onToggleLang?: () => void;
  onSkip: () => void;
  onComplete: () => void;
  onTryVoiceSearch: () => void;
  onOpenRescue: () => void;
  onBrowseCatalog: () => void;
}

type StepKey = 'welcome' | 'voice' | 'rescue' | 'inspected';

const TOTAL_STEPS = 4;

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  lang,
  onToggleLang,
  onSkip,
  onComplete,
  onTryVoiceSearch,
  onOpenRescue,
  onBrowseCatalog,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedVoiceDemoIdx, setSelectedVoiceDemoIdx] = useState(0);
  const [selectedRescueDemoIdx, setSelectedRescueDemoIdx] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  const isAr = lang === 'ar';

  useEffect(() => {
    if (isOpen) {
      setCurrentStep(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setCurrentStep((prev) =>
          isAr ? Math.max(0, prev - 1) : Math.min(TOTAL_STEPS - 1, prev + 1)
        );
      } else if (e.key === 'ArrowLeft') {
        setCurrentStep((prev) =>
          isAr ? Math.min(TOTAL_STEPS - 1, prev + 1) : Math.max(0, prev - 1)
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isAr]);

  if (!isOpen) return null;

  const steps: {
    key: StepKey;
    stepNum: string;
    eyebrowAr: string;
    eyebrowEn: string;
    titleAr: string;
    titleEn: string;
    descAr: string;
    descEn: string;
    highlightsAr: string[];
    highlightsEn: string[];
    ctaLabelAr?: string;
    ctaLabelEn?: string;
    onStepAction?: () => void;
  }[] = [
    {
      key: 'welcome',
      stepNum: '01',
      eyebrowAr: 'مرحباً بك في منصة قطعة',
      eyebrowEn: 'Welcome to Qitah Platform',
      titleAr: 'بوصلتك الذكية لقطع الغيار والتشاليح في المملكة',
      titleEn: 'Your Smart Compass for Verified Parts & Salvage Yards',
      descAr:
        'اكتشف آلاف قطع الغيار المفحوصة للسيارات والشاحنات والمعدات الثقيلة مع ربط مباشر بأكثر من 350 تشليحاً ومتجراً معتمداً وخدمة إنقاذ طرق على مدار الساعة.',
      descEn:
        'Access thousands of inspected parts for cars, diesel trucks, and heavy machinery with direct connections to 350+ verified salvage yards and 24/7 roadside rescue.',
      highlightsAr: [
        'تغطية شاملة للرياض وجدة والدمام والقصيم وكافة مناطق المملكة',
        'مطابقة دقيقة برقم الهيكل (VIN) وكود القطعة المصنعي (OEM)',
        'نشر إعلانات مجاني للأفراد وفتح متاجر تشاليح متكاملة',
      ],
      highlightsEn: [
        'Nationwide coverage across Riyadh, Jeddah, Dammam, Qassim & all KSA',
        'Exact matching via 17-digit VIN decoder and OEM part numbers',
        'Free ad posting for individuals and complete digital yard storefronts',
      ],
    },
    {
      key: 'voice',
      stepNum: '02',
      eyebrowAr: 'الميزة الأولى · البحث الصوتي',
      eyebrowEn: 'Feature 01 · Smart Voice Search',
      titleAr: 'ابحث بصوتك أو اوصف العطل دون معرفة اسم القطعة',
      titleEn: 'Search by Voice or Describe Symptoms Instantly',
      descAr:
        'لا تشغل بالك بالمسميات الفنية؛ اضغط الميكروفون وتحدث بلهجتك، أو اتصل صوتياً بمستشار القطع، أو ارفع صورة القطعة التالفة ليطابقها النظام مع الإعلانات المتوفرة فوراً.',
      descEn:
        'Don’t know the technical part name? Speak naturally, start a live voice call with the parts advisor, or upload a photo of the damaged part to match compatible listings immediately.',
      highlightsAr: [
        'فهم فوري للوصف الصوتي باللغة العربية والإنجليزية',
        'مكالمة صوتية تفاعلية لتشخيص الأعطال وتحديد القطعة المطلوبة',
        'تحويل تلقائي لنتائج السوق والتشاليح المطابقة لسيارتك',
      ],
      highlightsEn: [
        'Natural voice understanding in both Arabic and English',
        'Interactive live voice consultation to narrow down exact parts',
        'One-tap filtering into matching marketplace ads and yard stock',
      ],
      ctaLabelAr: 'جرّب البحث الصوتي',
      ctaLabelEn: 'Try Voice Search',
      onStepAction: onTryVoiceSearch,
    },
    {
      key: 'rescue',
      stepNum: '03',
      eyebrowAr: 'الميزة الثانية · خدمة أسعفني',
      eyebrowEn: 'Feature 02 · As’efni Roadside Rescue',
      titleAr: 'سطحات وإنقاذ طرق فوري مع بوصلة الورش القريبة',
      titleEn: 'Instant Flatbed Dispatch & Nearby Workshops Compass',
      descAr:
        'توقفت مركبتك على الطريق؟ اطلب سطحة أو بنشر متنقل أو شحن بطارية بضغطة زر مع إرسال موقعك ووصف الشارع الدقيق، وتتبع حالة الطلب لحظة بلحظة حتى الوصول.',
      descEn:
        'Stranded on the highway? Request a flatbed tow truck, mobile tire service, or battery jumpstart in seconds with automatic GPS + landmark street sharing and live status updates.',
      highlightsAr: [
        'تحديد تلقائي للموقع عبر GPS مع إرشاد الشارع وأقرب معلم',
        'تغطية للسيارات الصغيرة والشاحنات والمعدات الثقيلة 24/7',
        'تواصل مباشر مع الورش والبنشر والسطحات المعتمدة حولك',
      ],
      highlightsEn: [
        'Automatic GPS pin with written street and landmark directions',
        '24/7 coverage for passenger cars, trucks, and heavy machinery',
        'Direct call and WhatsApp dispatch with verified rescue captains',
      ],
      ctaLabelAr: 'افتح خدمة أسعفني',
      ctaLabelEn: 'Open As’efni Rescue',
      onStepAction: onOpenRescue,
    },
    {
      key: 'inspected',
      stepNum: '04',
      eyebrowAr: 'الميزة الثالثة · قطع غيار مفحوصة',
      eyebrowEn: 'Feature 03 · Certified Inspected Parts',
      titleAr: 'فحص فني موثق، شفافية الممشى، وضمان تشغيل حقيقي',
      titleEn: 'Verified Technical Grading, Mileage & Testing Warranty',
      descAr:
        'تخضع قطع الكتالوج لفحص جودة متعدد النقاط وتقييم حالة (Grade A+ / A) مع توثيق ممشى السيارة المانحة وكود القطعة الأصلي، وضمان تشغيل يمتد من 7 إلى 90 يوماً.',
      descEn:
        'Catalog parts pass a multi-point technical inspection with transparent grading (Grade A+ / A), documented donor vehicle mileage, OEM verification, and 7 to 90-day warranty.',
      highlightsAr: [
        'تقارير فحص ضغط المحرك والقير والكهرباء قبل الشحن',
        'شهادة ضمان تشغيل وتجربة من 7 إلى 90 يوماً مع خيارات تمديد',
        'تنبيهات فورية عند انخفاض أسعار القطع المحفوظة في المفضلة',
      ],
      highlightsEn: [
        'Compression, gearbox, and electrical bench-test checks prior to dispatch',
        '7 to 90-day operating warranty with optional extended coverage',
        'Automatic price-drop alerts on parts saved to your Favorites',
      ],
      ctaLabelAr: 'تصفح القطع المفحوصة',
      ctaLabelEn: 'Browse Inspected Parts',
      onStepAction: onBrowseCatalog,
    },
  ];

  const active = steps[currentStep];
  const isLastStep = currentStep === TOTAL_STEPS - 1;
  const progressPct = ((currentStep + 1) / TOTAL_STEPS) * 100;

  const voiceDemos = [
    {
      queryAr: '«مكينة تويوتا كامري 2021 نظيفة بممشى قليل»',
      queryEn: '"Clean 2021 Toyota Camry engine with low mileage"',
      resultAr: 'محرك 2.5L 4 سلندر · فحص ضغط 100% · ضمان 30 يوماً',
      resultEn: '2.5L 4-Cyl Engine · 100% Compression Pass · 30-Day Warranty',
      cityAr: 'الرياض · تشليح الحائر',
      cityEn: 'Riyadh · Al-Haer Yard',
    },
    {
      queryAr: '«أسمع صوت طقطقة قدام يمين عند لف الدركسون»',
      queryEn: '"Clicking noise from front right wheel when turning"',
      resultAr: 'عكس أمامي يمين + مفصل كرنك · مطابق لـ 14 إعلاناً متاحاً',
      resultEn: 'Front Right CV Axle Assembly · 14 Matching Listings Found',
      cityAr: 'جدة · بريمان',
      cityEn: 'Jeddah · Briman',
    },
    {
      queryAr: '«كمبروسر مكيف لاندكروزر 2020 أصلي مفحوص»',
      queryEn: '"Tested OEM 2020 Land Cruiser A/C compressor"',
      resultAr: 'كمبروسر دنسو أصلي Grade A+ · جاهز للشحن السريع',
      resultEn: 'OEM Denso Compressor Grade A+ · Ready for Express Dispatch',
      cityAr: 'الدمام · تشليح طريق بقيق',
      cityEn: 'Dammam · Abqaiq Rd Yard',
    },
  ];

  const rescueDemos = [
    {
      titleAr: 'سطحة هيدروليك فورية',
      titleEn: 'Hydraulic Flatbed',
      etaAr: '14 دقيقة',
      etaEn: '14 mins',
      detailAr: 'نقل آمن للسيارات الفارهة والدفع الرباعي لأقرب ورشة أو تشليح',
      detailEn: 'Safe flatbed transport for sedans & 4x4s to nearest workshop',
      icon: <Truck className="w-4 h-4 text-amber-400" />,
    },
    {
      titleAr: 'بنشر متنقل وبطارية',
      titleEn: 'Mobile Tire & Battery',
      etaAr: '11 دقيقة',
      etaEn: '11 mins',
      detailAr: 'إصلاح وتبديل إطارات واشتراك بطارية في موقعك خلال دقائق',
      detailEn: 'On-site tire repair, spare swap & battery boost in minutes',
      icon: <Wrench className="w-4 h-4 text-emerald-400" />,
    },
    {
      titleAr: 'توجيه البوصلة والورش',
      titleEn: 'Live Workshop Compass',
      etaAr: 'مباشر 24/7',
      etaEn: 'Live 24/7',
      detailAr: 'أرقام الورش المفتوحة الآن حسب مدينتك ووصف الشارع',
      detailEn: 'Open nearby garages ranked by city & street proximity',
      icon: <Compass className="w-4 h-4 text-sky-400" />,
    },
  ];

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;

    if (Math.abs(deltaX) < 48) return;
    // RTL: swipe right advances, swipe left goes back; LTR: swipe left advances, swipe right goes back
    const advance = isAr ? deltaX > 0 : deltaX < 0;
    if (advance) {
      setCurrentStep((prev) => Math.min(TOTAL_STEPS - 1, prev + 1));
    } else {
      setCurrentStep((prev) => Math.max(0, prev - 1));
    }
  };

  const handleNext = () => {
    if (isLastStep) {
      onComplete();
    } else {
      setCurrentStep((prev) => Math.min(TOTAL_STEPS - 1, prev + 1));
    }
  };

  const handlePrev = () => {
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const NextIcon = isAr ? ArrowLeft : ArrowRight;
  const PrevIcon = isAr ? ArrowRight : ArrowLeft;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/95 backdrop-blur-md p-0 sm:p-4 md:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qitah-onboarding-title"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="relative w-full h-full sm:h-auto sm:max-w-4xl bg-slate-900 sm:border sm:border-slate-800 sm:rounded-3xl shadow-2xl flex flex-col justify-between overflow-hidden min-h-screen sm:min-h-0">
        {/* Top Progress Hairline */}
        <div className="h-1 w-full bg-slate-800">
          <div
            className="h-full bg-amber-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Top Header Bar */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-7 py-4 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/icon.svg"
              alt={isAr ? 'شعار قطعة' : 'Qitah Logo'}
              className="w-9 h-9 rounded-xl border border-amber-500/30 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-extrabold text-white truncate">
                <span>{isAr ? 'قطعة' : 'QITAH'}</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="font-mono text-amber-400 tabular-nums">
                  {active.stepNum} / 0{TOTAL_STEPS}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {isAr ? 'جولة الترحيب السريعة' : 'Quick Welcome Tour'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleLang && (
              <button
                type="button"
                onClick={onToggleLang}
                className="min-h-[44px] px-3 rounded-xl border border-slate-800 bg-slate-900 hover:border-slate-700 text-xs font-bold text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                aria-label={isAr ? 'Switch to English' : 'التبديل للعربية'}
              >
                {isAr ? 'EN' : 'عربي'}
              </button>
            )}
            <button
              type="button"
              onClick={onSkip}
              className="min-h-[44px] px-4 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-extrabold text-slate-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isAr ? 'تخطي' : 'Skip'}
            </button>
          </div>
        </div>

        {/* Main Body Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-7 py-5 sm:py-7">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left / Start Column: Text Narrative & Highlights */}
            <div className="lg:col-span-7 space-y-5">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>{isAr ? active.eyebrowAr : active.eyebrowEn}</span>
                </div>
                <h2
                  id="qitah-onboarding-title"
                  className="text-2xl sm:text-3xl font-extrabold text-white leading-tight text-balance"
                >
                  {isAr ? active.titleAr : active.titleEn}
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {isAr ? active.descAr : active.descEn}
                </p>
              </div>

              <ul className="space-y-2.5 pt-1">
                {(isAr ? active.highlightsAr : active.highlightsEn).map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              {active.onStepAction && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={active.onStepAction}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-950 border border-amber-500/40 hover:border-amber-400 text-amber-400 hover:text-amber-300 text-xs font-extrabold transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    {active.key === 'voice' && <Mic className="w-4 h-4 shrink-0" />}
                    {active.key === 'rescue' && <Navigation className="w-4 h-4 shrink-0" />}
                    {active.key === 'inspected' && <ShieldCheck className="w-4 h-4 shrink-0" />}
                    <span>{isAr ? active.ctaLabelAr : active.ctaLabelEn}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Right / End Column: Interactive Visual Stage */}
            <div className="lg:col-span-5">
              {active.key === 'welcome' && (
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <span className="text-xs font-extrabold text-white">
                      {isAr ? 'أهم خدمات المنصة' : 'Core Platform Pillars'}
                    </span>
                    <span className="text-[11px] font-mono text-amber-400 tabular-nums">
                      {isAr ? '3 مزايا رئيسية' : '3 Key Pillars'}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="w-full min-h-[56px] p-3.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 transition-colors cursor-pointer flex items-center justify-between gap-3 text-start"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                          <Mic className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-white truncate">
                            {isAr ? 'البحث الصوتي وتشخيص الأعطال' : 'Smart Voice Search'}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {isAr ? 'تحدث أو ارفع صورة القطعة' : 'Speak or upload part photo'}
                          </div>
                        </div>
                      </div>
                      <NextIcon className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      className="w-full min-h-[56px] p-3.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 transition-colors cursor-pointer flex items-center justify-between gap-3 text-start"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                          <Truck className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-white truncate">
                            {isAr ? 'خدمة أسعفني والبوصلة الحية' : 'As’efni Roadside Rescue'}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {isAr ? 'سطحة وبنشر وورش قريبة 24/7' : '24/7 flatbed & nearby garages'}
                          </div>
                        </div>
                      </div>
                      <NextIcon className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setCurrentStep(3)}
                      className="w-full min-h-[56px] p-3.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 transition-colors cursor-pointer flex items-center justify-between gap-3 text-start"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                          <ShieldCheck className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-white truncate">
                            {isAr ? 'قطع غيار مفحوصة ومضمونة' : 'Certified Inspected Parts'}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {isAr ? 'فحص فني + ضمان 7 إلى 90 يوماً' : 'Verified grade + 7–90d warranty'}
                          </div>
                        </div>
                      </div>
                      <NextIcon className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  </div>
                </div>
              )}

              {active.key === 'voice' && (
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-amber-400">
                      <Volume2 className="w-4 h-4 shrink-0" />
                      <span>{isAr ? 'معاينة البحث الصوتي' : 'Voice Search Preview'}</span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {isAr ? 'اختر عبارة للتجربة' : 'Tap a phrase'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {[
                      isAr ? 'مكينة كامري' : 'Camry Engine',
                      isAr ? 'صوت عكس' : 'CV Axle Noise',
                      isAr ? 'كمبروسر لاند' : 'A/C Compressor',
                    ].map((chip, idx) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setSelectedVoiceDemoIdx(idx)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          selectedVoiceDemoIdx === idx
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        {chip}
                      </button>
                    ))}
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <Mic className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>
                        {isAr
                          ? voiceDemos[selectedVoiceDemoIdx].queryAr
                          : voiceDemos[selectedVoiceDemoIdx].queryEn}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-800 space-y-1">
                      <div className="text-xs font-extrabold text-emerald-400">
                        {isAr
                          ? voiceDemos[selectedVoiceDemoIdx].resultAr
                          : voiceDemos[selectedVoiceDemoIdx].resultEn}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span>
                          {isAr
                            ? voiceDemos[selectedVoiceDemoIdx].cityAr
                            : voiceDemos[selectedVoiceDemoIdx].cityEn}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {active.key === 'rescue' && (
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3.5">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-rose-400">
                      <PhoneCall className="w-4 h-4 shrink-0" />
                      <span>{isAr ? 'مركز أسعفني التفاعلي' : 'As’efni Live Dispatch'}</span>
                    </div>
                    <span className="text-[11px] font-mono text-emerald-400 tabular-nums">
                      24/7
                    </span>
                  </div>

                  <div className="space-y-2">
                    {rescueDemos.map((mode, idx) => {
                      const activeMode = selectedRescueDemoIdx === idx;
                      return (
                        <button
                          key={mode.titleEn}
                          type="button"
                          onClick={() => setSelectedRescueDemoIdx(idx)}
                          className={`w-full min-h-[56px] p-3 rounded-xl border transition-colors cursor-pointer text-start flex items-start justify-between gap-3 ${
                            activeMode
                              ? 'bg-slate-900 border-amber-500/60'
                              : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div className="mt-0.5 shrink-0">{mode.icon}</div>
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-white">
                                {isAr ? mode.titleAr : mode.titleEn}
                              </div>
                              <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                                {isAr ? mode.detailAr : mode.detailEn}
                              </div>
                            </div>
                          </div>
                          <span className="text-[11px] font-bold text-amber-400 tabular-nums whitespace-nowrap shrink-0">
                            {isAr ? mode.etaAr : mode.etaEn}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {active.key === 'inspected' && (
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-400">
                      <FileCheck2 className="w-4 h-4 shrink-0" />
                      <span>{isAr ? 'نموذج شهادة الفحص' : 'Inspection Certificate'}</span>
                    </div>
                    <span className="text-xs font-mono font-extrabold text-amber-400">
                      Grade A+
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                      <span className="text-slate-400">{isAr ? 'فحص التشغيل والضغط' : 'Bench & Compression Test'}</span>
                      <span className="font-bold text-emerald-400">
                        {isAr ? 'ناجح 100%' : '100% Passed'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                      <span className="text-slate-400">{isAr ? 'ممشى السيارة المانحة' : 'Donor Mileage'}</span>
                      <span className="font-mono font-bold text-white tabular-nums">
                        68,400 km
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                      <span className="text-slate-400">{isAr ? 'الضمان والتجربة' : 'Operating Warranty'}</span>
                      <span className="font-bold text-amber-400">
                        {isAr ? '30 يوماً معتمد' : '30 Days Covered'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                      <span className="text-slate-400">{isAr ? 'مطابقة رقم OEM' : 'OEM Verification'}</span>
                      <span className="font-mono font-bold text-slate-200">
                        19000-25010
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Navigation / Thumb-Zone Controls */}
        <div className="px-4 sm:px-7 py-4 border-t border-slate-800 bg-slate-950/90 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Interactive Step Dots */}
          <div className="flex items-center gap-2" role="tablist" aria-label={isAr ? 'خطوات الترحيب' : 'Onboarding steps'}>
            {steps.map((s, idx) => {
              const isCurrent = idx === currentStep;
              return (
                <button
                  key={s.key}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`${isAr ? s.eyebrowAr : s.eyebrowEn}`}
                  onClick={() => setCurrentStep(idx)}
                  className="min-h-[44px] px-1.5 flex items-center justify-center cursor-pointer"
                >
                  <span
                    className={`h-2.5 rounded-full transition-all duration-300 ${
                      isCurrent
                        ? 'w-8 bg-amber-500'
                        : idx < currentStep
                        ? 'w-2.5 bg-emerald-500/80'
                        : 'w-2.5 bg-slate-700 hover:bg-slate-600'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Navigation Action Buttons */}
          <div className="w-full sm:w-auto flex items-center justify-end gap-2.5">
            {currentStep > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="min-h-[46px] px-4 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-200 hover:text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <PrevIcon className="w-4 h-4 shrink-0" />
                <span>{isAr ? 'السابق' : 'Previous'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleNext}
              className="flex-1 sm:flex-initial min-h-[48px] px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-extrabold transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-lg whitespace-nowrap shrink-0"
            >
              <span>
                {isLastStep
                  ? isAr
                    ? 'ابدأ استخدام قطعة'
                    : 'Start Using Qitah'
                  : isAr
                  ? 'التالي'
                  : 'Next'}
              </span>
              <NextIcon className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
