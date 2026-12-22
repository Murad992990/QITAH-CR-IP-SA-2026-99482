import React, { useState } from 'react';
import {
  X,
  BookOpen,
  ShoppingBag,
  Building2,
  Scale,
  Smartphone,
  HelpCircle,
  Search,
  Mic,
  FileCode,
  Send,
  ShieldCheck,
  Truck,
  MessageCircle,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  Car
} from 'lucide-react';
import { OwnershipBadgeStrip } from './OwnershipBadgeStrip';

interface AppGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
  onOpenVoiceSearch: () => void;
  onOpenDispatch: () => void;
  onOpenPostAd: () => void;
  onOpenCreateStore: () => void;
  onOpenGooglePlay: () => void;
  onOpenCommissionCalc: () => void;
}

type GuideTab = 'overview' | 'buyers' | 'sellers' | 'rules' | 'install';

export const AppGuideModal: React.FC<AppGuideModalProps> = ({
  isOpen,
  onClose,
  lang,
  onOpenVoiceSearch,
  onOpenDispatch,
  onOpenPostAd,
  onOpenCreateStore,
  onOpenGooglePlay,
  onOpenCommissionCalc
}) => {
  const [activeTab, setActiveTab] = useState<GuideTab>('overview');

  if (!isOpen) return null;

  const isAr = lang === 'ar';

  const tabs: { id: GuideTab; labelAr: string; labelEn: string; icon: React.ReactNode }[] = [
    { id: 'overview', labelAr: 'تعريف المنصة', labelEn: 'Overview', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'buyers', labelAr: 'دليل المشتري', labelEn: 'For Buyers', icon: <ShoppingBag className="w-3.5 h-3.5" /> },
    { id: 'sellers', labelAr: 'دليل البائعين', labelEn: 'For Sellers', icon: <Building2 className="w-3.5 h-3.5" /> },
    { id: 'rules', labelAr: 'العمولة والقسم', labelEn: 'Fees & Oath', icon: <Scale className="w-3.5 h-3.5" /> },
    { id: 'install', labelAr: 'التثبيت على الأجهزة', labelEn: 'Install App', icon: <Smartphone className="w-3.5 h-3.5" /> },
  ];

  const handleAction = (fn: () => void) => {
    onClose();
    fn();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-white">
                {isAr ? 'تعليمات ودليل استخدام برنامج «قطعة»' : 'Qitah App Instructions & User Guide'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {isAr
                  ? 'شرح شامل لطريقة البحث والشراء والبيع وخدمة «اطلب قطعة» والعمولة والتثبيت'
                  : 'Complete guide for searching, buying, selling, special requests, fees, and installation'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={isAr ? 'إغلاق' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 pt-3 pb-2 bg-slate-950/70 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white bg-slate-900 border border-slate-800'
              }`}
            >
              {tab.icon}
              <span>{isAr ? tab.labelAr : tab.labelEn}</span>
            </button>
          ))}
        </div>

        {/* Body Content */}
        <div className="p-5 sm:p-6 space-y-6 max-h-[72vh] overflow-y-auto text-xs sm:text-sm text-slate-300 leading-relaxed">
          {/* TAB 1: Overview */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
              <div className="p-4 bg-slate-950 border border-amber-500/30 rounded-xl space-y-2">
                <h3 className="text-sm sm:text-base font-extrabold text-white">
                  {isAr ? 'ما هي منصة «قطعة»؟' : 'What is Qitah Platform?'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {isAr
                    ? '«قطعة» هي منصة إعلانية رقمية متخصصة في سوق قطع غيار السيارات المستعملة والتشاليح والشاحنات والمعدات الثقيلة وسكراب المعادن في المملكة العربية السعودية والخليج. المنصة ليست محلاً مباشراً، بل تربط المشتري مباشرة بالمتاجر والتشاليح والأفراد مع أخذ عمولة صغيرة على البائع بعد إتمام البيع فقط.'
                    : 'Qitah is an open classifieds marketplace for used auto parts, salvage yards, diesel trucks, heavy machinery, and scrap metals across Saudi Arabia. Qitah connects buyers directly with yards and individual sellers, charging only a small post-sale commission to the seller.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs sm:text-sm">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>{isAr ? 'مميزات وضمانات المنصة' : 'Platform Guarantees'}</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-300 list-disc list-inside">
                    <li>{isAr ? 'قطع مفحوصة ومطابقة برقم الهيكل (VIN) وكود القطعة (OEM).' : 'Inspected parts matched by 17-digit VIN & OEM code.'}</li>
                    <li>{isAr ? 'ضمان تشغيل وتجربة من 7 إلى 90 يوماً حسب نوع القطعة.' : '7 to 90-day testing warranty depending on part type.'}</li>
                    <li>{isAr ? 'شحن سريع لجميع مدن المملكة أو استلام مباشر من التشليح.' : 'Nationwide shipping across Saudi cities or direct yard pickup.'}</li>
                    <li>{isAr ? 'خيارات شراء مرنة: دفع أونلاين (مدى، Apple Pay، تابي، عند الاستلام) أو حجز واتساب مباشر.' : 'Flexible checkout: Mada, Apple Pay, Tabby, COD, or direct WhatsApp.'}</li>
                  </ul>
                </div>

                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-xs sm:text-sm">
                    <Car className="w-4 h-4 shrink-0" />
                    <span>{isAr ? 'أقسام السوق الأربعة' : 'Four Marketplace Categories'}</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-300 list-disc list-inside">
                    <li>{isAr ? 'سيارات الركاب والدفع الرباعي (محركات، قيرات، كهرباء، بدي).' : 'Passenger Cars & 4x4 (Engines, Gearboxes, Lighting, Body).'}</li>
                    <li>{isAr ? 'التريلات وشاحنات الديزل (أكتروس، فولفو، إيسوزو).' : 'Heavy Diesel Trucks & Trailers (Actros, Volvo, Isuzu).'}</li>
                    <li>{isAr ? 'الشيولات والبوكلينات والمعدات الثقيلة (كوماتسو، كاتربيلر).' : 'Heavy Equipment & Loaders (Komatsu, CAT Hydraulics).'}</li>
                    <li>{isAr ? 'سكراب الحديد والنحاس والألمنيوم والبطاريات بالوزن.' : 'Scrap Iron, Copper, Aluminum & Batteries by Weight.'}</li>
                  </ul>
                </div>
              </div>

              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-white block">
                    {isAr ? 'الاستعلامات والدعم المباشر' : 'Direct Support & Inquiries'}
                  </span>
                  <span className="text-xs text-slate-400">
                    {isAr
                      ? 'المالك خالد الزهراني (0500606601) · الاستعلامات مراد الزهراني (0507738454)'
                      : 'Owner Khalid Al-Zahrani (0500606601) · Inquiries Murad Al-Zahrani (0507738454)'}
                  </span>
                </div>
                <a
                  href="https://wa.me/966507738454"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors flex items-center justify-center gap-1.5 shrink-0"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{isAr ? 'تواصل واتساب مع الاستعلامات' : 'WhatsApp Support'}</span>
                </a>
              </div>
            </div>
          )}

          {/* TAB 2: Buyers */}
          {activeTab === 'buyers' && (
            <div className="space-y-4">
              <h3 className="text-sm sm:text-base font-extrabold text-white">
                {isAr ? 'كيف تبحث وتشتري قطعتك في 4 خطوات سهلة:' : 'How to Find & Buy Your Part in 4 Easy Steps:'}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-amber-400 flex items-center gap-1.5">
                      <Search className="w-4 h-4" />
                      <span>{isAr ? '1. البحث بالموديل أو رقم القطعة' : '1. Search by Vehicle or OEM'}</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">
                    {isAr
                      ? 'من أعلى الصفحة، اختر الشركة الصانعة والموديل والسنة والقسم، أو ابحث مباشرة في السوق بالاسم أو رقم القطعة (OEM) أو المدينة.'
                      : 'Use the top compass to pick Make, Model, Year, and Category, or search directly by part name, OEM number, or city.'}
                  </p>
                </div>

                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-amber-400 flex items-center gap-1.5">
                      <FileCode className="w-4 h-4" />
                      <span>{isAr ? '2. مطابقة رقم الهيكل (VIN)' : '2. Factory VIN Decoder'}</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">
                    {isAr
                      ? 'أدخل رقم الشاصي المكون من 17 خانة من الاستمارة لفك مواصفات المحرك والقير بدقة 100% وحصر القطع المتوافقة فقط.'
                      : 'Enter your 17-character VIN from registration to match exact engine and transmission specs with 100% accuracy.'}
                  </p>
                </div>

                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-amber-400 flex items-center gap-1.5">
                      <Mic className="w-4 h-4" />
                      <span>{isAr ? '3. البحث الصوتي والذكي بالصورة' : '3. Smart Voice & Photo Search'}</span>
                    </span>
                    <button
                      onClick={() => handleAction(onOpenVoiceSearch)}
                      className="text-[11px] font-bold text-amber-400 hover:underline cursor-pointer"
                    >
                      {isAr ? 'جرّبه الآن ←' : 'Try now →'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-300">
                    {isAr
                      ? 'إذا ما تعرف اسم القطعة الفني، اضغط «البحث الصوتي الذكي» واشرح مكانها أو العطل بصوتك أو بالكتابة أو ارفع صورتها ليحددها النظام فوراً.'
                      : 'Don’t know the exact part name? Describe its mounting location, symptoms, or upload a photo in Smart Voice Search.'}
                  </p>
                </div>

                <div className="p-4 bg-slate-950 border border-amber-500/30 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-amber-400 flex items-center gap-1.5">
                      <Send className="w-4 h-4" />
                      <span>{isAr ? '4. خدمة «اطلب قطعة» الخاصة' : '4. Special Request (Dispatch)'}</span>
                    </span>
                    <button
                      onClick={() => handleAction(onOpenDispatch)}
                      className="text-[11px] font-bold text-amber-400 hover:underline cursor-pointer"
                    >
                      {isAr ? 'اطلب قطعة ←' : 'Request part →'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-300">
                    {isAr
                      ? 'إذا لم تجد القطعة المطلوبة، أرسل بيانات سيارتك عبر «اطلب قطعة / بث الطلب للتشاليح» ليصل طلبك لأكثر من 350 تشليح وتصلك العروض بالأسعار والضمان.'
                      : 'Can’t find a rare part? Broadcast your vehicle specs to 350+ salvage yards and receive competitive offers directly.'}
                  </p>
                </div>
              </div>

              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex items-start gap-3">
                <Truck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <strong className="text-white block">{isAr ? 'إتمام الشراء والتتبع:' : 'Checkout & Order Tracking:'}</strong>
                  <p className="text-slate-400">
                    {isAr
                      ? 'يمكنك الشراء أونلاين وإضافة القطع للسلة واختيار التوصيل السريع أو الاستلام من التشليح، ثم متابعة شحنتك من نافذة «تتبع الشحنة»، أو التواصل المباشر مع البائع عبر الواتساب والاتصال في الإعلانات المفتوحة.'
                      : 'Purchase online via the Cart with doorstep delivery or yard pickup and track live via Order Tracker, or message/call classifieds sellers directly.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Sellers */}
          {activeTab === 'sellers' && (
            <div className="space-y-4">
              <h3 className="text-sm sm:text-base font-extrabold text-white">
                {isAr ? 'دليل البائعين (المتاجر والتشاليح والأفراد):' : 'Seller Guide (Yards, Stores & Individuals):'}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-white">
                      {isAr ? '👤 للأفراد (المعلن الفردي)' : '👤 Individual Sellers'}
                    </span>
                    <span className="text-xs font-mono font-bold text-emerald-400">1.5%</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-300 list-disc list-inside">
                    <li>{isAr ? 'النشر مجاني 100% بدون أي رسوم اشتراك.' : '100% free posting with zero upfront subscription.'}</li>
                    <li>{isAr ? 'توثيق رقم الجوال برمز التحقق (OTP) قبل النشر.' : 'Quick mobile OTP verification before publishing.'}</li>
                    <li>{isAr ? 'التعهد بنظافة القطعة وتحديد مدة الضمان بوضوح.' : 'Mandatory cleanliness pledge and warranty term selection.'}</li>
                    <li>{isAr ? 'يتاح إعلان واحد فقط كل 24 ساعة، ويُقفل الحذف لمدة 24 ساعة منعاً للتلاعب.' : '1 ad every 24h with a 24h anti-spam delete lock.'}</li>
                  </ul>
                  <button
                    onClick={() => handleAction(onOpenPostAd)}
                    className="w-full py-2 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'أضف إعلانك الفردي مجاناً' : 'Post Free Ad'}</span>
                  </button>
                </div>

                <div className="p-4 bg-slate-950 border border-amber-500/30 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-amber-400">
                      {isAr ? '🏬 لمتاجر التشاليح والمؤسسات' : '🏬 Yard Stores & Workshops'}
                    </span>
                    <span className="text-xs font-mono font-bold text-amber-400">3%</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-300 list-disc list-inside">
                    <li>{isAr ? 'افتتاح متجر تشليح معتمد مجاني 100% بدون رسوم شهرية.' : 'Free store creation with zero monthly subscription.'}</li>
                    <li>{isAr ? 'إمكانية إدراج أكثر من سيارة تشليح في نفس الإعلان والمتجر.' : 'List multiple donor vehicles under one ad or store profile.'}</li>
                    <li>{isAr ? 'استقبال اتصالات ورسائل واتساب العملاء من كل مدن المملكة.' : 'Receive direct calls and WhatsApp inquiries across KSA.'}</li>
                    <li>{isAr ? 'إرفاق موقع تركيب القطعة وتخصصات التشليح ورقم السجل.' : 'Showcase yard specialties, CR license, and exact part locations.'}</li>
                  </ul>
                  <button
                    onClick={() => handleAction(onOpenCreateStore)}
                    className="w-full py-2 text-xs font-bold bg-slate-800 hover:bg-amber-400 text-white hover:text-slate-950 border border-slate-700 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'افتح متجر تشليح مجاناً' : 'Open Yard Store Free'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Rules, Commission & Oath */}
          {activeTab === 'rules' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-950 border border-amber-500/40 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-xs sm:text-sm">
                  <Scale className="w-4 h-4" />
                  <span>{isAr ? 'سياسة العمولة والقَسَم الشرعي (تُدفع بعد البيع فقط)' : 'Post-Sale Commission & Solemn Oath Policy'}</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {isAr
                    ? 'جميع الإعلانات وافتتاح المتاجر مجانية تماماً. المنصة تأخذ عمولة بسيطة في ذمة البائع بعد إتمام البيع واستلام الثمن فقط:'
                    : 'All ad postings and store registrations are 100% free. Commission applies only after a successful sale:'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-xs font-bold text-amber-400 block">{isAr ? 'متاجر التشاليح: 3%' : 'Yard Stores: 3%'}</span>
                    <span className="text-[11px] text-slate-400">
                      {isAr ? 'قَسَم صريح بتحويل 3% من قيمة أي قطعة تُباع عبر المنصة.' : 'Binding solemn oath to remit 3% upon sale.'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-xs font-bold text-emerald-400 block">{isAr ? 'البائع الفردي: 1.5%' : 'Individual Sellers: 1.5%'}</span>
                    <span className="text-[11px] text-slate-400">
                      {isAr ? 'أمانة في ذمة المعلن بنسبة 1.5% بعد إتمام البيع.' : 'Moral commitment to remit 1.5% upon sale.'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block mb-1">{isAr ? 'نظام الـ 24 ساعة لمنع التكرار' : '24-Hour Anti-Spam Rule'}</strong>
                    <span className="text-slate-400">
                      {isAr
                        ? 'يحظر حذف الإعلان أو نشر إعلان فردي جديد قبل مرور 24 ساعة كاملة حفاظاً على جدية السوق وترتيب النتائج.'
                        : 'Ads cannot be deleted and individuals cannot post a new ad until 24 hours have passed.'}
                    </span>
                  </div>
                </div>

                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block mb-1">{isAr ? 'تعهد النظافة والشفافية' : 'Cleanliness & Honesty Pledge'}</strong>
                    <span className="text-slate-400">
                      {isAr
                        ? 'يلتزم البائع بذكر حالة القطعة الحقيقية وأي عيوب ظاهرة وصورها الفعلية قبل الاتفاق مع المشتري.'
                        : 'Sellers must disclose exact condition, real photos, and honor their stated testing warranty.'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => handleAction(onOpenCommissionCalc)}
                  className="px-4 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors cursor-pointer"
                >
                  {isAr ? 'فتح حاسبة العمولة والقَسَم' : 'Open Commission Calculator'}
                </button>
              </div>
            </div>
          )}

          {/* TAB 5: Install on All Devices */}
          {activeTab === 'install' && (
            <div className="space-y-4">
              <h3 className="text-sm sm:text-base font-extrabold text-white">
                {isAr ? 'تثبيت برنامج «قطعة» على جميع الأجهزة:' : 'Install Qitah on All Your Devices:'}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <strong className="text-emerald-400 block text-sm">{isAr ? 'أندرويد (Android)' : 'Android'}</strong>
                  <ol className="space-y-1.5 text-slate-300 list-decimal list-inside">
                    <li>{isAr ? 'افتح المنصة في Google Chrome.' : 'Open in Google Chrome.'}</li>
                    <li>{isAr ? 'اضغط القائمة (⋮) بالأعلى.' : 'Tap menu (⋮) at the top.'}</li>
                    <li>{isAr ? 'اختر «تثبيت التطبيق» لتظهر الأيقونة.' : 'Select "Install App".'}</li>
                  </ol>
                </div>

                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <strong className="text-amber-400 block text-sm">{isAr ? 'آيفون وآيباد (iOS)' : 'iPhone & iPad'}</strong>
                  <ol className="space-y-1.5 text-slate-300 list-decimal list-inside">
                    <li>{isAr ? 'افتح المنصة في متصفح Safari.' : 'Open in Safari browser.'}</li>
                    <li>{isAr ? 'اضغط زر المشاركة بالأسفل.' : 'Tap the Share button.'}</li>
                    <li>{isAr ? 'اختر «إضافة إلى الشاشة الرئيسية».' : 'Tap "Add to Home Screen".'}</li>
                  </ol>
                </div>

                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <strong className="text-white block text-sm">{isAr ? 'الكمبيوتر (Windows / Mac)' : 'Desktop (Win / Mac)'}</strong>
                  <ol className="space-y-1.5 text-slate-300 list-decimal list-inside">
                    <li>{isAr ? 'افتح الرابط في Chrome أو Edge.' : 'Open in Chrome or Edge.'}</li>
                    <li>{isAr ? 'اضغط أيقونة التثبيت في شريط العنوان.' : 'Click the Install icon in the address bar.'}</li>
                    <li>{isAr ? 'سيعمل البرنامج في نافذة مستقلة.' : 'Launches as a standalone desktop app.'}</li>
                  </ol>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => handleAction(onOpenGooglePlay)}
                  className="px-4 py-2 text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>{isAr ? 'فتح نافذة التثبيت الفوري وسوق Play' : 'Open Instant Install & Play Store'}</span>
                </button>
              </div>
            </div>
          )}
          <OwnershipBadgeStrip lang={lang} />
        </div>
      </div>
    </div>
  );
};
