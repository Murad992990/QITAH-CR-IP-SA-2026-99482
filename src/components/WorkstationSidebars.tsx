import React from 'react';
import {
  Compass,
  LifeBuoy,
  Building2,
  Calculator,
  Mic,
  MessageSquare,
  FileCode,
  Box,
  Wand2,
  Truck,
  BookOpen,
  ClipboardList,
  Mail,
  Phone,
  MessageCircle,
  MapPin,
  Users,
  Send,
  Layers,
} from 'lucide-react';
import { STAFF_MEMBERS } from '../data/staffData';

interface WorkstationLeftSidebarProps {
  lang: 'ar' | 'en';
  onNavigateSection: (sectionId: string) => void;
  onOpenStoresDirectory: () => void;
  onOpenCommissionCalc: () => void;
  onOpenVoiceSearch: () => void;
  onOpenChatbot: () => void;
  onOpen3DStudio: () => void;
  onOpenMediaStudio: () => void;
  onOpenTracker: () => void;
  onOpenGuide: () => void;
  onOpenGoogleForms?: () => void;
  onOpenGmail?: () => void;
}

export const WorkstationLeftSidebar: React.FC<WorkstationLeftSidebarProps> = ({
  lang,
  onNavigateSection,
  onOpenStoresDirectory,
  onOpenCommissionCalc,
  onOpenVoiceSearch,
  onOpenChatbot,
  onOpen3DStudio,
  onOpenMediaStudio,
  onOpenTracker,
  onOpenGuide,
  onOpenGoogleForms,
  onOpenGmail,
}) => {
  const isAr = lang === 'ar';

  const navItems = [
    {
      label: isAr ? 'سوق الإعلانات' : 'Classifieds Feed',
      icon: Compass,
      onClick: () => onNavigateSection('classifieds'),
      accentClass: 'text-slate-200 hover:text-[#ffb800]',
    },
    {
      label: isAr ? 'أسعفني والبوصلة' : 'Rescue & Compass',
      icon: LifeBuoy,
      onClick: () => onNavigateSection('rescue-compass'),
      accentClass: 'text-rose-400 hover:text-rose-300',
    },
    {
      label: isAr ? 'متاجر التشاليح' : 'Yard Stores',
      icon: Building2,
      onClick: onOpenStoresDirectory,
      accentClass: 'text-slate-200 hover:text-[#ffb800]',
    },
    {
      label: isAr ? 'قطع الغيار المفحوصة' : 'Parts Catalog',
      icon: Layers,
      onClick: () => onNavigateSection('catalog'),
      accentClass: 'text-slate-200 hover:text-[#ffb800]',
    },
    {
      label: isAr ? 'العمولة والقسم' : 'Fees & Oath',
      icon: Calculator,
      onClick: onOpenCommissionCalc,
      accentClass: 'text-slate-200 hover:text-[#ffb800]',
    },
  ];

  const toolItems = [
    {
      label: isAr ? 'البحث الصوتي' : 'Voice Search',
      icon: Mic,
      onClick: onOpenVoiceSearch,
      accentClass: 'text-slate-200 hover:text-[#ffb800]',
    },
    {
      label: isAr ? 'مستشار قِطْعَة' : 'Parts Advisor',
      icon: MessageSquare,
      onClick: onOpenChatbot,
      accentClass: 'text-emerald-400 hover:text-[#00ff94]',
    },
    {
      label: isAr ? 'فك رقم الهيكل VIN' : 'VIN Decoder',
      icon: FileCode,
      onClick: () => onNavigateSection('vin-section'),
      accentClass: 'text-slate-200 hover:text-[#ffb800]',
    },
    {
      label: isAr ? 'مشاهدة 3D التفاعلية' : 'Interactive 3D',
      icon: Box,
      onClick: onOpen3DStudio,
      accentClass: 'text-sky-400 hover:text-[#ffb800]',
    },
    {
      label: isAr ? 'استوديو الصور والفيديو' : 'Media Studio',
      icon: Wand2,
      onClick: onOpenMediaStudio,
      accentClass: 'text-slate-200 hover:text-[#ffb800]',
    },
    {
      label: isAr ? 'تتبع الشحنة' : 'Track Order',
      icon: Truck,
      onClick: onOpenTracker,
      accentClass: 'text-slate-200 hover:text-[#ffb800]',
    },
    ...(onOpenGoogleForms
      ? [
          {
            label: isAr ? 'نماذج Google Forms' : 'Google Forms',
            icon: ClipboardList,
            onClick: onOpenGoogleForms,
            accentClass: 'text-slate-200 hover:text-[#00ff94]',
          },
        ]
      : []),
    ...(onOpenGmail
      ? [
          {
            label: isAr ? 'بريد Gmail' : 'Gmail Inbox',
            icon: Mail,
            onClick: onOpenGmail,
            accentClass: 'text-slate-200 hover:text-rose-400',
          },
        ]
      : []),
    {
      label: isAr ? 'تعليمات البرنامج' : 'App Guide',
      icon: BookOpen,
      onClick: onOpenGuide,
      accentClass: 'text-amber-400 hover:text-[#ffb800]',
    },
  ];

  return (
    <aside
      aria-label={isAr ? 'قائمة التصفح والأدوات' : 'Navigation and Tools'}
      className="hidden 2xl:flex flex-col w-[300px] shrink-0 bg-[#0c0d12] border-e border-white/10 sticky top-[74px] h-[calc(100vh-74px)] overflow-y-auto px-5 py-6"
    >
      <div className="mb-6">
        <div className="font-mono text-[11px] font-bold tracking-wider text-[#ffb800] mb-3">
          {isAr ? '01. التصفح' : '01. NAVIGATION'}
        </div>
        <nav className="flex flex-col">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`w-full flex items-center gap-2.5 py-2.5 text-xs font-bold border-b border-transparent hover:border-[#ffb800] transition-colors cursor-pointer text-start ${item.accentClass}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="leading-snug">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div>
        <div className="font-mono text-[11px] font-bold tracking-wider text-[#ffb800] mb-3">
          {isAr ? '02. الأدوات' : '02. TOOLS'}
        </div>
        <nav className="flex flex-col">
          {toolItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`w-full flex items-center gap-2.5 py-2.5 text-xs font-bold border-b border-transparent hover:border-[#ffb800] transition-colors cursor-pointer text-start ${item.accentClass}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="leading-snug">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </aside>
  );
};

interface WorkstationRightPaneProps {
  lang: 'ar' | 'en';
  onOpenStaffDirectory: () => void;
  onOpenDispatch: () => void;
  onFilterByCity: (city: string) => void;
  onNavigateSection: (sectionId: string) => void;
}

export const WorkstationRightPane: React.FC<WorkstationRightPaneProps> = ({
  lang,
  onOpenStaffDirectory,
  onOpenDispatch,
  onFilterByCity,
  onNavigateSection,
}) => {
  const isAr = lang === 'ar';
  const owner = STAFF_MEMBERS[0];
  const inquiryLead = STAFF_MEMBERS[1];

  const hubs = [
    { city: 'الرياض', labelAr: 'الرياض · الحائر', labelEn: 'Riyadh · Al-Hair' },
    { city: 'جدة', labelAr: 'جدة · بريمان', labelEn: 'Jeddah · Briman' },
    { city: 'الدمام', labelAr: 'الشرقية · سيهات والدمام', labelEn: 'Eastern · Dammam' },
    { city: 'القصيم', labelAr: 'القصيم · بريدة', labelEn: 'Qassim · Buraidah' },
  ];

  return (
    <aside
      aria-label={isAr ? 'فريق العمل والخريطة' : 'Staff Contacts and Hubs'}
      className="hidden 2xl:flex flex-col w-[350px] shrink-0 bg-[#14161f] border-s border-white/10 sticky top-[74px] h-[calc(100vh-74px)] overflow-y-auto p-5 space-y-5"
    >
      {/* Staff & Ownership Contacts */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="font-mono text-[11px] font-bold tracking-wider text-[#ffb800]">
            {isAr ? 'فريق العمل (6)' : 'STAFF DESKS (6)'}
          </span>
          <button
            type="button"
            onClick={onOpenStaffDirectory}
            className="text-[11px] font-bold text-slate-300 hover:text-[#ffb800] transition-colors cursor-pointer flex items-center gap-1"
          >
            <Users className="w-3.5 h-3.5" />
            <span>{isAr ? 'عرض الكل' : 'View All'}</span>
          </button>
        </div>

        <div className="space-y-3">
          {/* Owner: Khalid */}
          <div className="p-3.5 bg-[#0c0d12] border border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-white">{owner.nameAr}</span>
              <span className="text-[10px] font-bold text-[#ffb800]">
                {isAr ? 'المالك' : 'Owner'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">{owner.roleAr}</p>
            <a
              href={`tel:${owner.phone}`}
              dir="ltr"
              className="font-mono text-xs font-bold text-[#ffb800] hover:underline block"
            >
              {owner.phone}
            </a>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <a
                href={`https://wa.me/966${owner.whatsapp.replace(/^0/, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-1.5 px-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-extrabold text-center flex items-center justify-center gap-1 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
              </a>
              <a
                href={`tel:${owner.phone}`}
                className="py-1.5 px-2 bg-[#14161f] hover:bg-slate-800 border border-white/10 text-slate-200 text-[11px] font-bold text-center flex items-center justify-center gap-1 transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#ffb800]" />
                <span>{isAr ? 'اتصال' : 'Call'}</span>
              </a>
            </div>
          </div>

          {/* Inquiries: Murad */}
          <div className="p-3.5 bg-[#0c0d12] border border-emerald-500/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-white">{inquiryLead.nameAr}</span>
              <span className="text-[10px] font-bold text-emerald-400">
                {isAr ? 'الاستعلامات' : 'Inquiries'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">{inquiryLead.roleAr}</p>
            <a
              href={`tel:${inquiryLead.phone}`}
              dir="ltr"
              className="font-mono text-xs font-bold text-emerald-400 hover:underline block"
            >
              {inquiryLead.phone}
            </a>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <a
                href={`https://wa.me/966${inquiryLead.whatsapp.replace(/^0/, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-1.5 px-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-extrabold text-center flex items-center justify-center gap-1 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
              </a>
              <a
                href={`tel:${inquiryLead.phone}`}
                className="py-1.5 px-2 bg-[#14161f] hover:bg-slate-800 border border-white/10 text-slate-200 text-[11px] font-bold text-center flex items-center justify-center gap-1 transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-400" />
                <span>{isAr ? 'اتصال' : 'Call'}</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Regional Hubs & Rescue Compass */}
      <div className="pt-2 border-t border-white/10">
        <div className="font-mono text-[11px] font-bold tracking-wider text-[#ffb800] mb-2.5">
          {isAr ? 'مناطق التشاليح والبوصلة' : 'REGIONAL YARD HUBS'}
        </div>
        <div className="bg-[#0c0d12] border border-white/10 divide-y divide-white/10">
          {hubs.map((hub) => (
            <button
              key={hub.city}
              type="button"
              onClick={() => onFilterByCity(hub.city)}
              className="w-full px-3 py-2 flex items-center justify-between text-xs font-semibold text-slate-200 hover:text-[#ffb800] hover:bg-[#14161f] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#ffb800] shrink-0" />
                <span>{isAr ? hub.labelAr : hub.labelEn}</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {isAr ? 'تصفية' : 'Filter'}
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onNavigateSection('rescue-compass')}
          className="mt-2.5 w-full py-2 px-3 bg-[#0c0d12] hover:bg-rose-500/10 border border-rose-500/40 text-rose-400 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <LifeBuoy className="w-3.5 h-3.5" />
          <span>{isAr ? 'خريطة أسعفني والبوصلة' : 'Open Live Rescue Map'}</span>
        </button>
      </div>

      {/* Primary Dispatch CTA */}
      <div className="pt-2 mt-auto">
        <button
          type="button"
          onClick={onOpenDispatch}
          className="w-full py-3 px-4 bg-[#ffb800] hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span>{isAr ? 'طلب تسعيرة لـ 350+ تشليح' : 'Request Quote (350+ Yards)'}</span>
        </button>
      </div>
    </aside>
  );
};
