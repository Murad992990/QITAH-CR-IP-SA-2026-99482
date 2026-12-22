import React from 'react';
import { BookOpen, Search, Send, Building2, ShieldCheck, ArrowUpLeft, ArrowUpRight } from 'lucide-react';

interface AppGuideSectionProps {
  lang: 'ar' | 'en';
  onOpenGuide: () => void;
  onOpenOnboarding?: () => void;
  onOpenGoogleForms?: () => void;
  onOpenGmail?: () => void;
  onOpenVoiceSearch: () => void;
  onOpenDispatch: () => void;
  onOpenPostAd: () => void;
  onOpenCreateStore: () => void;
}

export const AppGuideSection: React.FC<AppGuideSectionProps> = ({
  lang,
  onOpenGuide,
  onOpenOnboarding,
  onOpenGoogleForms,
  onOpenGmail,
  onOpenVoiceSearch,
  onOpenDispatch,
  onOpenPostAd,
  onOpenCreateStore
}) => {
  const isAr = lang === 'ar';

  const steps = [
    {
      num: '01.',
      titleAr: 'ابحث عن قطعتك بدقة',
      titleEn: 'Locate Your Part Accurately',
      descAr: 'استخدم بوصلة الموديل أو فك رقم الهيكل (VIN) أو البحث الصوتي الذكي بالوصف والصورة للوصول إلى القطعة المتوافقة فوراً.',
      descEn: 'Search by vehicle model, 17-digit VIN decoder, or Smart Voice & Photo search to locate exact compatible parts.',
      actionAr: 'جرب البحث الصوتي',
      actionEn: 'Try Voice Search',
      onClick: onOpenVoiceSearch,
      icon: <Search className="w-4 h-4 text-amber-400" />
    },
    {
      num: '02.',
      titleAr: 'تواصل مباشر أو شراء آمن',
      titleEn: 'Direct Contact or Online Checkout',
      descAr: 'قطعة منصة إعلانية تربطك بالمتاجر والتشاليح والأفراد مباشرة عبر واتساب واتصال، أو الشراء أونلاين بضمان التشغيل والشحن.',
      descEn: 'Qitah connects you directly with yards and sellers via WhatsApp/call or online checkout with warranty and delivery.',
      actionAr: 'الدليل الكامل للبرنامج',
      actionEn: 'Open Full Guide',
      onClick: onOpenGuide,
      icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />
    },
    {
      num: '03.',
      titleAr: 'اطلب قطعة إذا ما لقيتها',
      titleEn: 'Special Request ("Ask for Part")',
      descAr: 'في حال لم تجد القطعة المطلوبة في السوق، أرسل بيانات سيارتك عبر خدمة «اطلب قطعة» ليصلك الرد والعروض من +350 تشليحاً.',
      descEn: 'Can’t find a rare part? Send your car details via Broadcast Request to receive live quotes from 350+ salvage yards.',
      actionAr: 'اطلب قطعة الآن',
      actionEn: 'Request a Part',
      onClick: onOpenDispatch,
      icon: <Send className="w-4 h-4 text-amber-400" />
    },
    {
      num: '04.',
      titleAr: 'بع قطعك أو افتح متجر تشليح',
      titleEn: 'Sell Parts or Open a Yard Store',
      descAr: 'النشر وافتتاح المتاجر مجاني 100%. العمولة بعد البيع فقط: 1.5% للأفراد و3% لمتاجر التشاليح مع القَسَم الشرعي وتعدد السيارات.',
      descEn: 'Free posting and store creation. Commission applies only upon sale: 1.5% for individuals, 3% for yard stores.',
      actionAr: 'افتح متجرك مجاناً',
      actionEn: 'Open Free Store',
      onClick: onOpenCreateStore,
      icon: <Building2 className="w-4 h-4 text-emerald-400" />
    }
  ];

  return (
    <section id="app-guide" className="py-10 px-4 sm:px-6 bg-[#0c0d12] border-b border-white/10">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className={`flex items-center gap-2 text-xs font-semibold text-amber-500 mb-1 ${lang === 'en' ? 'uppercase tracking-wider' : ''}`}>
              <BookOpen className="w-4 h-4" />
              <span>{isAr ? 'تعليمات استخدام المنصة' : 'Platform Instructions'}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-400">{isAr ? 'للمشترين والبائعين والتشاليح' : 'Buyers, Sellers & Yards'}</span>
            </div>
            <h2 className={`text-2xl sm:text-3xl font-extrabold text-white text-balance ${lang === 'en' ? 'tracking-tight' : ''}`}>
              {isAr ? 'كيف تستخدم برنامج «قطعة» خطوة بخطوة؟' : 'How to Use Qitah Step by Step'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onOpenOnboarding && (
              <button
                onClick={onOpenOnboarding}
                className="px-4 py-2 text-xs font-bold text-amber-400 hover:text-amber-300 bg-slate-900 border border-amber-500/40 hover:border-amber-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isAr ? 'جولة الترحيب' : 'Welcome Tour'}
              </button>
            )}
            {onOpenGoogleForms && (
              <button
                onClick={onOpenGoogleForms}
                className="px-4 py-2 text-xs font-bold text-emerald-400 hover:text-emerald-300 bg-slate-900 border border-emerald-500/40 hover:border-emerald-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isAr ? 'نماذج Google' : 'Google Forms'}
              </button>
            )}
            {onOpenGmail && (
              <button
                onClick={onOpenGmail}
                className="px-4 py-2 text-xs font-bold text-rose-400 hover:text-rose-300 bg-slate-900 border border-rose-500/40 hover:border-rose-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isAr ? 'بريد Gmail' : 'Gmail'}
              </button>
            )}
            <button
              onClick={onOpenPostAd}
              className="px-4 py-2 text-xs font-bold text-slate-200 hover:text-white bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isAr ? 'إضافة إعلان مجاني' : 'Post Free Ad'}
            </button>
            <button
              onClick={onOpenGuide}
              className="px-4 py-2 text-xs font-extrabold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{isAr ? 'عرض التعليمات والشروط الكاملة' : 'View Full Instructions'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-white/10 border border-white/10">
          {steps.map((step) => (
            <div
              key={step.num}
              className="bg-[#14161f] p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-amber-400 tabular-nums">{step.num}</span>
                  {step.icon}
                </div>
                <h3 className="text-sm sm:text-base font-extrabold text-white">
                  {isAr ? step.titleAr : step.titleEn}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {isAr ? step.descAr : step.descEn}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-800/80">
                <button
                  onClick={step.onClick}
                  className="text-xs font-bold text-amber-400 hover:text-amber-300 transition-colors cursor-pointer flex items-center gap-1"
                >
                  <span>{isAr ? step.actionAr : step.actionEn}</span>
                  {isAr ? <ArrowUpLeft className="w-3.5 h-3.5" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
