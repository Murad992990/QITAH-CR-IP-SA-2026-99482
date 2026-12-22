import React, { useState } from 'react';
import { Compass, MapPin, ShieldCheck, Truck, Search, BookOpen, ClipboardList, Mail, Copy, Check } from 'lucide-react';
import { getPublicAppUrl } from '../lib/appUrl';

interface FooterProps {
  lang: 'ar' | 'en';
  onNavigateSection: (sectionId: string) => void;
  onOpenDispatch: () => void;
  onOpenTracker: () => void;
  onOpenLegalCopyright: () => void;
  onOpenGooglePlay: () => void;
  onOpenGoogleSearch: () => void;
  onOpenGoogleForms?: () => void;
  onOpenGmail?: () => void;
  onOpenGuide: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  lang,
  onNavigateSection,
  onOpenDispatch,
  onOpenTracker,
  onOpenLegalCopyright,
  onOpenGooglePlay,
  onOpenGoogleSearch,
  onOpenGoogleForms,
  onOpenGmail,
  onOpenGuide
}) => {
  const [copiedFooterUrl, setCopiedFooterUrl] = useState(false);
  const publicUrl = getPublicAppUrl();

  const handleCopyFooterUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedFooterUrl(true);
      setTimeout(() => setCopiedFooterUrl(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <footer className="bg-[#0c0d12] border-t border-white/10 text-slate-400 text-xs">
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-10">
        
        {/* Top Banner: Play Store & Legal Verification Badges */}
        <div className="mb-8 p-4 bg-[#14161f] border border-white/10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={onOpenGooglePlay}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-emerald-500/30 hover:border-emerald-500 text-slate-200 hover:text-white transition-colors cursor-pointer flex items-center gap-2"
            >
              <svg className="w-4 h-4 text-emerald-400" viewBox="0 0 24 24" fill="currentColor">
                <path d="M3.609 1.814L13.793 12 3.61 22.186a1.996 1.996 0 0 1-.61-1.428V3.242c0-.554.225-1.055.61-1.428zm11.605 11.605l2.427 2.427-11.455 6.444 9.028-8.871zm0-2.838L6.186 1.71l11.455 6.443-2.427 2.428zm1.428 1.419l3.585 2.016c.866.488.866 1.282 0 1.77l-3.585 2.016-2.128-2.128 2.128-2.074z"/>
              </svg>
              <span className="font-bold text-xs">{lang === 'ar' ? 'تنزيل التطبيق (Apple App Store & Play)' : 'Apple App Store, Play & All Stores'}</span>
            </button>

            <button
              onClick={onOpenLegalCopyright}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-amber-500/30 hover:border-amber-500 text-slate-200 hover:text-white transition-colors cursor-pointer flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-amber-500" />
              <span className="font-bold text-xs">{lang === 'ar' ? 'توثيق الحقوق والملكية الفكرية' : 'Intellectual Property & Copyright'}</span>
            </button>

            <button
              onClick={onOpenGoogleSearch}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-blue-500/30 hover:border-blue-500 text-slate-200 hover:text-white transition-colors cursor-pointer flex items-center gap-2"
            >
              <Search className="w-4 h-4 text-blue-400" />
              <span className="font-bold text-xs">{lang === 'ar' ? 'الفهرسة في قوقل البحث' : 'Google Search Indexing'}</span>
            </button>

            <button
              onClick={onOpenGuide}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 hover:border-amber-500 text-slate-200 hover:text-white transition-colors cursor-pointer flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4 text-amber-400" />
              <span className="font-bold text-xs">{lang === 'ar' ? 'تعليمات ودليل البرنامج' : 'App Instructions & Guide'}</span>
            </button>

            {onOpenGoogleForms && (
              <button
                onClick={onOpenGoogleForms}
                className="px-3.5 py-2 rounded-xl bg-slate-950 border border-emerald-500/30 hover:border-emerald-500 text-slate-200 hover:text-white transition-colors cursor-pointer flex items-center gap-2"
              >
                <ClipboardList className="w-4 h-4 text-emerald-400" />
                <span className="font-bold text-xs">{lang === 'ar' ? 'نماذج Google Forms' : 'Google Forms Hub'}</span>
              </button>
            )}

            {onOpenGmail && (
              <button
                onClick={onOpenGmail}
                className="px-3.5 py-2 rounded-xl bg-slate-950 border border-rose-500/30 hover:border-rose-500 text-slate-200 hover:text-white transition-colors cursor-pointer flex items-center gap-2"
              >
                <Mail className="w-4 h-4 text-rose-400" />
                <span className="font-bold text-xs">{lang === 'ar' ? 'بريد Gmail' : 'Gmail Inbox'}</span>
              </button>
            )}
          </div>

          <div className="text-[11px] text-slate-400 font-mono" dir="ltr">
            <button
              type="button"
              onClick={() => void handleCopyFooterUrl()}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-[#ffb800] hover:text-[#ffb800] transition-colors cursor-pointer"
              title={lang === 'ar' ? 'نسخ رابط التطبيق' : 'Copy App URL'}
            >
              {copiedFooterUrl ? <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> : <Copy className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
              <span>{copiedFooterUrl ? (lang === 'ar' ? 'تم نسخ الرابط' : 'Copied URL') : publicUrl}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
          
          {/* Brand Col */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 text-white">
              <div className="w-8 h-8 bg-[#ffb800]/10 border border-[#ffb800]/30 flex items-center justify-center text-[#ffb800]">
                <Compass className="w-4 h-4" />
              </div>
              <span className="font-display text-lg font-extrabold text-[#ffb800] tracking-tight">
                {lang === 'ar' ? 'قطعة · QITAH.NET' : 'QITAH.NET'}
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              {lang === 'ar' ? (
                'المنصة الرقمية المتخصصة في سوق قطع غيار السيارات المستعملة والتشاليح والجديدة بالمملكة العربية السعودية والخليج. نربطك مباشرة بأسواق التفكيك المركزية مع ضمان الفحص والمطابقة والتوصيل السريع.'
              ) : (
                'The unified digital automotive spare parts & dismantlers compass in Saudi Arabia and the GCC. Connecting repair shops and car owners directly to certified salvage hubs with 100% testing warranty.'
              )}
            </p>

            <div className="flex items-center gap-3 text-slate-300">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="text-[11px]">{lang === 'ar' ? 'ضمان تجربة 30 يوماً' : '30-Day Testing'}</span>
              </div>
              <span>·</span>
              <div className="flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-amber-400" />
                <span className="text-[11px]">{lang === 'ar' ? 'شحن لجميع المدن' : 'GCC Express Shipping'}</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className={`text-xs font-bold text-white ${lang === 'en' ? 'uppercase tracking-wider' : ''}`}>
              {lang === 'ar' ? 'أقسام المنصة' : 'Platform Navigation'}
            </h4>
            <ul className="space-y-2">
              <li>
                <button
                  onClick={() => onNavigateSection('hero')}
                  className="hover:text-amber-400 transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? 'البوصلة والبحث بالسيارة' : 'Vehicle Compass'}
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateSection('classifieds')}
                  className="hover:text-amber-400 transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? 'سوق إعلانات التشاليح والسكراب' : 'Classifieds Feed'}
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateSection('catalog')}
                  className="hover:text-amber-400 transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? 'سوق قطع الغيار المفحوصة' : 'Inspected Parts Catalog'}
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateSection('vin-section')}
                  className="hover:text-amber-400 transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? 'فك رقم الهيكل VIN' : 'Factory VIN Decoder'}
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateSection('tashaleeh')}
                  className="hover:text-amber-400 transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? 'شبكة التشاليح المعتمدة' : 'Dismantler Hubs'}
                </button>
              </li>
              <li>
                <button
                  onClick={onOpenGuide}
                  className="hover:text-amber-400 transition-colors cursor-pointer text-amber-400 font-semibold"
                >
                  {lang === 'ar' ? 'تعليمات ودليل الاستخدام' : 'App User Guide'}
                </button>
              </li>
            </ul>
          </div>

          {/* Regional Hubs */}
          <div className="space-y-3">
            <h4 className={`text-xs font-bold text-white ${lang === 'en' ? 'uppercase tracking-wider' : ''}`}>
              {lang === 'ar' ? 'مجمعات التشاليح الشريكة' : 'Dismantler Hubs'}
            </h4>
            <ul className="space-y-2">
              <li className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>{lang === 'ar' ? 'تشاليح الحائر الكبرى - الرياض' : 'Al-Ha\'ir Mega Yards, Riyadh'}</span>
              </li>
              <li className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>{lang === 'ar' ? 'تشاليح بريمان المركزية - جدة' : 'Briman Central Yards, Jeddah'}</span>
              </li>
              <li className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>{lang === 'ar' ? 'تشاليح الدمام وسيهات - الشرقية' : 'Dammam & Eastern Hub'}</span>
              </li>
              <li className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>{lang === 'ar' ? 'تشاليح بريدة والقصيم' : 'Qassim & Buraidah Yards'}</span>
              </li>
            </ul>
          </div>

          {/* Direct Support & Orders */}
          <div className="space-y-3">
            <h4 className={`text-xs font-bold text-white ${lang === 'en' ? 'uppercase tracking-wider' : ''}`}>
              {lang === 'ar' ? 'المالك والاستعلامات المباشرة' : 'Owner & Direct Inquiries'}
            </h4>
            <ul className="space-y-2 text-xs">
              <li className="p-2 bg-slate-900 rounded-lg border border-slate-800">
                <span className="text-[10px] text-amber-500 font-bold block">المالك والمشرف العام:</span>
                <span className="text-white font-bold block">خالد الزهراني</span>
                <a href="tel:0500606601" className="font-mono text-amber-400 hover:underline block text-[11px]">
                  0500606601 (واتساب / اتصال)
                </a>
              </li>

              <li className="p-2 bg-slate-900 rounded-lg border border-slate-800">
                <span className="text-[10px] text-emerald-400 font-bold block">مسؤول الاستعلامات والطلبات:</span>
                <span className="text-white font-bold block">مراد الزهراني</span>
                <a href="tel:0507738454" className="font-mono text-emerald-400 hover:underline block text-[11px]">
                  0507738454 (واتساب / اتصال)
                </a>
              </li>

              <li className="pt-1">
                <button
                  onClick={onOpenDispatch}
                  className="w-full py-2 px-3 text-center text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? 'طلب تسعيرة قطعة نادرة' : 'Request Hard-to-Find Part'}
                </button>
              </li>
            </ul>
          </div>

        </div>

        {/* Quiet Clean Bottom Bar */}
        <div className="pt-8 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-400">
          <div>
            © 2026 Qitah Parts Compass (قطعة) — {lang === 'ar' ? 'ملكية خاصة وحقوق فكرية محفوظة للمالك: خالد الزهراني (QITAH-CR-IP-SA-2026-99482).' : 'Private IP & Copyright Reserved to Owner: Khalid Al-Zahrani.'}
          </div>
          <div className="flex flex-wrap items-center gap-4 text-slate-400">
            <button onClick={onOpenGuide} className="hover:text-amber-400 transition-colors cursor-pointer">
              {lang === 'ar' ? 'تعليمات البرنامج' : 'App Guide'}
            </button>
            <span aria-hidden="true">·</span>
            <button onClick={onOpenLegalCopyright} className="hover:text-amber-400 transition-colors cursor-pointer">
              {lang === 'ar' ? 'توثيق الملكية الفكرية' : 'IP Rights'}
            </button>
            <span aria-hidden="true">·</span>
            <button onClick={onOpenGooglePlay} className="hover:text-emerald-400 transition-colors cursor-pointer">
              {lang === 'ar' ? 'تطبيق Google Play' : 'Play Store App'}
            </button>
            <span aria-hidden="true">·</span>
            <button onClick={onOpenGoogleSearch} className="hover:text-blue-400 transition-colors cursor-pointer">
              {lang === 'ar' ? 'فهرسة Google' : 'Google Search'}
            </button>
            <span aria-hidden="true">·</span>
            <button onClick={onOpenTracker} className="hover:text-white transition-colors cursor-pointer">
              {lang === 'ar' ? 'تتبع الشحنات' : 'Track Order'}
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
};
