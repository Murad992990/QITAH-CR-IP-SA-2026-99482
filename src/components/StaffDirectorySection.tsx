import React from 'react';
import { 
  Users, 
  Phone, 
  MessageCircle, 
  ShieldCheck, 
  Crown, 
  Headphones, 
  CheckCircle2, 
  Clock, 
  Briefcase, 
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { STAFF_MEMBERS } from '../data/staffData';
import { StaffMember } from '../types';

interface StaffDirectorySectionProps {
  lang: 'ar' | 'en';
}

export const StaffDirectorySection: React.FC<StaffDirectorySectionProps> = ({ lang }) => {
  return (
    <section id="staff-team" className="py-16 bg-slate-950 border-t border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
          <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold ${lang === 'en' ? 'uppercase tracking-wider' : ''}`}>
            <Users className="w-4 h-4" />
            <span>{lang === 'ar' ? 'فريق العمل ومسؤولو الاستعلامات المعتمدون (6 موظفين)' : 'Verified Staff & Inquiry Officers (6 Members)'}</span>
          </div>

          <h2 className={`text-2xl sm:text-3xl font-extrabold text-white ${lang === 'en' ? 'tracking-tight' : ''}`}>
            {lang === 'ar' ? 'تواصل مباشر مع المالك ومسؤولي الاستعلامات عبر الواتساب والاتصال' : 'Direct Inquiry Contact: WhatsApp & Phone'}
          </h2>

          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            {lang === 'ar' ? (
              'فريق عمل متكامل بإشراف مباشر من المالك خالد الزهراني، ومسؤول الاستعلامات مراد الزهراني لتلقي طلبات واستفسارات قطع الغيار، الديزل، التريلات، الشيولات وسكراب المعادن فوراً.'
            ) : (
              'Dedicated management & inquiry team ready 24/7 to answer parts inquiries, commercial quotes, and salvage yard services.'
            )}
          </p>
        </div>

        {/* Highlight Banner: 2 Primary Inquiry & Ownership Hotlines */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
          
          {/* 1. The Owner: Khalid Al-Zahrani */}
          <div className="p-6 bg-gradient-to-br from-amber-500/15 via-slate-900 to-slate-950 border-2 border-amber-500/50 rounded-2xl flex flex-col sm:flex-row items-center sm:items-start justify-between gap-5 shadow-2xl relative overflow-hidden group">
            <div className="flex items-center sm:items-start gap-4 text-center sm:text-right rtl:sm:text-right ltr:sm:text-left">
              <div className="relative">
                <img
                  src={STAFF_MEMBERS[0].avatar}
                  alt={STAFF_MEMBERS[0].nameAr}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-500 shadow-lg"
                />
                <div className="absolute -bottom-2 -right-2 bg-amber-500 text-slate-950 p-1 rounded-full shadow">
                  <Crown className="w-4 h-4" />
                </div>
              </div>

              <div className="space-y-1">
                <span className="px-2.5 py-0.5 rounded text-[10px] font-extrabold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  {STAFF_MEMBERS[0].badgeLabelAr}
                </span>
                <h3 className="text-lg font-black text-white">{STAFF_MEMBERS[0].nameAr}</h3>
                <p className="text-xs text-amber-300 font-medium">{STAFF_MEMBERS[0].roleAr}</p>
                <div className="flex items-center justify-center sm:justify-start gap-1 text-[11px] text-slate-400 pt-1 font-mono">
                  <Phone className="w-3.5 h-3.5 text-amber-500" />
                  <span dir="ltr" className="font-bold text-white tracking-wider">{STAFF_MEMBERS[0].phone}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col gap-2 w-full sm:w-auto shrink-0">
              <a
                href={`https://wa.me/966${STAFF_MEMBERS[0].whatsapp.replace(/^0/, '')}?text=${encodeURIComponent('السلام عليكم، استفسار موجه للمالك خالد الزهراني بخصوص منصة وتطبيق قطعة:')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 transition-colors shadow-md cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>واتساب المالك (0500606601)</span>
              </a>

              <a
                href={`tel:${STAFF_MEMBERS[0].phone}`}
                className="py-2.5 px-4 rounded-xl bg-slate-950 hover:bg-slate-800 border border-amber-500/40 text-amber-400 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Phone className="w-4 h-4" />
                <span>اتصال مباشر</span>
              </a>
            </div>
          </div>

          {/* 2. Customer Inquiries Lead: Murad Al-Zahrani */}
          <div className="p-6 bg-gradient-to-br from-emerald-500/15 via-slate-900 to-slate-950 border-2 border-emerald-500/50 rounded-2xl flex flex-col sm:flex-row items-center sm:items-start justify-between gap-5 shadow-2xl relative overflow-hidden group">
            <div className="flex items-center sm:items-start gap-4 text-center sm:text-right rtl:sm:text-right ltr:sm:text-left">
              <div className="relative">
                <img
                  src={STAFF_MEMBERS[1].avatar}
                  alt={STAFF_MEMBERS[1].nameAr}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-500 shadow-lg"
                />
                <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-slate-950 p-1 rounded-full shadow">
                  <Headphones className="w-4 h-4" />
                </div>
              </div>

              <div className="space-y-1">
                <span className="px-2.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  {STAFF_MEMBERS[1].badgeLabelAr}
                </span>
                <h3 className="text-lg font-black text-white">{STAFF_MEMBERS[1].nameAr}</h3>
                <p className="text-xs text-emerald-300 font-medium">{STAFF_MEMBERS[1].roleAr}</p>
                <div className="flex items-center justify-center sm:justify-start gap-1 text-[11px] text-slate-400 pt-1 font-mono">
                  <Phone className="w-3.5 h-3.5 text-emerald-400" />
                  <span dir="ltr" className="font-bold text-white tracking-wider">{STAFF_MEMBERS[1].phone}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col gap-2 w-full sm:w-auto shrink-0">
              <a
                href={`https://wa.me/966${STAFF_MEMBERS[1].whatsapp.replace(/^0/, '')}?text=${encodeURIComponent('السلام عليكم، أود الاستعلام عن قطعة غيار عبر مسؤول الاستعلامات مراد الزهراني:')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 transition-colors shadow-md cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>واتساب الاستعلامات (0507738454)</span>
              </a>

              <a
                href={`tel:${STAFF_MEMBERS[1].phone}`}
                className="py-2.5 px-4 rounded-xl bg-slate-950 hover:bg-slate-800 border border-emerald-500/40 text-emerald-400 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Phone className="w-4 h-4" />
                <span>اتصال مباشر</span>
              </a>
            </div>
          </div>

        </div>

        {/* The 6 Staff Members Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {STAFF_MEMBERS.map((staff, idx) => {
            const whatsappUrl = `https://wa.me/966${staff.whatsapp.replace(/^0/, '')}?text=${encodeURIComponent(`السلام عليكم، استفسار موجه لـ (${staff.nameAr} - ${staff.roleAr}) بخصوص منصة وتطبيق قطعة:`)}`;

            return (
              <div
                key={staff.id}
                className={`bg-slate-900 border rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-xl transition-all duration-200 group ${
                  staff.isOwner 
                    ? 'border-amber-500/50 bg-gradient-to-b from-amber-500/5 to-slate-900' 
                    : staff.isInquiryDesk 
                    ? 'border-emerald-500/40 bg-gradient-to-b from-emerald-500/5 to-slate-900'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Card Top: Photo & Bio */}
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={staff.avatar}
                        alt={staff.nameAr}
                        className="w-12 h-12 rounded-xl object-cover border border-slate-700"
                      />
                      <div>
                        <span className="text-[10px] font-bold text-amber-500 block mb-0.5">
                          خانة رقم {idx + 1}
                        </span>
                        <h4 className="text-base font-extrabold text-white group-hover:text-amber-400 transition-colors">
                          {staff.nameAr}
                        </h4>
                      </div>
                    </div>

                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md ${
                      staff.isOwner 
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' 
                        : staff.isInquiryDesk 
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                        : 'bg-slate-800 text-slate-300 border border-slate-700'
                    }`}>
                      {staff.badgeLabelAr}
                    </span>
                  </div>

                  {/* Role & Department */}
                  <div className="space-y-1 mb-3">
                    <p className="text-xs font-semibold text-slate-200 leading-snug">
                      {staff.roleAr}
                    </p>
                    <span className="text-[11px] text-slate-400 block">
                      القسم: <strong className="text-slate-300">{staff.departmentAr}</strong>
                    </span>
                  </div>

                  {/* Active Hours */}
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400 bg-slate-950/60 p-2 rounded-lg border border-slate-800/80 mb-3">
                    <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{staff.availableHoursAr}</span>
                  </div>

                  {/* Responsibilities list */}
                  <div className="space-y-1 pt-1 border-t border-slate-800/80">
                    <span className="text-[10px] text-slate-400 font-bold block mb-1">المهام والاختصاص:</span>
                    {staff.responsibilitiesAr.map((resp, rIdx) => (
                      <div key={rIdx} className="flex items-start gap-1.5 text-[11px] text-slate-300">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{resp}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Card Actions: WhatsApp & Call */}
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                    <span>الهاتف:</span>
                    <span className="text-white font-bold">{staff.phone}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 text-xs font-bold text-emerald-400 hover:text-slate-950 bg-emerald-500/10 hover:bg-emerald-400 border border-emerald-500/30 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>واتساب</span>
                    </a>

                    <a
                      href={`tel:${staff.phone}`}
                      className="py-2 px-3 text-xs font-bold text-amber-400 hover:text-slate-950 bg-amber-500/10 hover:bg-amber-400 border border-amber-500/30 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>اتصال</span>
                    </a>
                  </div>
                </div>

              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
