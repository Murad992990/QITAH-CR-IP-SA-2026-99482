import React from 'react';
import { 
  X, 
  Users, 
  Phone, 
  MessageCircle, 
  Crown, 
  Headphones, 
  CheckCircle2, 
  Clock, 
  ShieldCheck 
} from 'lucide-react';
import { STAFF_MEMBERS } from '../data/staffData';

interface StaffDirectoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
}

export const StaffDirectoryModal: React.FC<StaffDirectoryModalProps> = ({
  isOpen,
  onClose,
  lang
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md overflow-y-auto">
      <div 
        className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl my-8 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500 shadow-lg">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  خانات الموظفين الستة 6
                </span>
                <span className="text-[11px] text-slate-400 font-mono">24/7 Hotline</span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white">
                {lang === 'ar' ? 'فريق العمل ومسؤولو الاستعلامات المباشرة' : 'Staff Members & Direct Inquiries'}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Primary Contacts Highlight: Khalid (Owner) & Murad (Inquiries) */}
        <div className="p-6 bg-slate-950 border-b border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* Owner Box */}
          <div className="p-4 bg-slate-900 border border-amber-500/40 rounded-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src={STAFF_MEMBERS[0].avatar}
                alt={STAFF_MEMBERS[0].nameAr}
                className="w-12 h-12 rounded-xl object-cover border border-amber-500"
              />
              <div>
                <span className="text-[10px] font-bold text-amber-400 flex items-center gap-1">
                  <Crown className="w-3 h-3" /> المالك والمشرف العام
                </span>
                <strong className="text-white text-sm block">{STAFF_MEMBERS[0].nameAr}</strong>
                <span className="text-slate-400 font-mono text-xs">{STAFF_MEMBERS[0].phone}</span>
              </div>
            </div>

            <div className="flex gap-1.5">
              <a
                href={`https://wa.me/966${STAFF_MEMBERS[0].whatsapp.replace(/^0/, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 border border-emerald-500/30 transition-colors"
                title="واتساب المالك"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
              <a
                href={`tel:${STAFF_MEMBERS[0].phone}`}
                className="p-2 rounded-xl bg-amber-500/10 hover:bg-amber-500 text-amber-400 hover:text-slate-950 border border-amber-500/30 transition-colors"
                title="اتصال بالمالك"
              >
                <Phone className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Inquiries Lead Box */}
          <div className="p-4 bg-slate-900 border border-emerald-500/40 rounded-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src={STAFF_MEMBERS[1].avatar}
                alt={STAFF_MEMBERS[1].nameAr}
                className="w-12 h-12 rounded-xl object-cover border border-emerald-500"
              />
              <div>
                <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                  <Headphones className="w-3 h-3" /> مسؤول الاستعلامات والطلبات
                </span>
                <strong className="text-white text-sm block">{STAFF_MEMBERS[1].nameAr}</strong>
                <span className="text-slate-400 font-mono text-xs">{STAFF_MEMBERS[1].phone}</span>
              </div>
            </div>

            <div className="flex gap-1.5">
              <a
                href={`https://wa.me/966${STAFF_MEMBERS[1].whatsapp.replace(/^0/, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 border border-emerald-500/30 transition-colors"
                title="واتساب الاستعلامات"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
              <a
                href={`tel:${STAFF_MEMBERS[1].phone}`}
                className="p-2 rounded-xl bg-amber-500/10 hover:bg-amber-500 text-amber-400 hover:text-slate-950 border border-amber-500/30 transition-colors"
                title="اتصال بالاستعلامات"
              >
                <Phone className="w-4 h-4" />
              </a>
            </div>
          </div>

        </div>

        {/* 6 Staff Grid in Modal */}
        <div className="p-6 max-h-[60vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {STAFF_MEMBERS.map((staff, idx) => {
            const whatsappUrl = `https://wa.me/966${staff.whatsapp.replace(/^0/, '')}?text=${encodeURIComponent(`السلام عليكم، استفسار موجه لـ (${staff.nameAr}) في منصة قطعة:`)}`;

            return (
              <div
                key={staff.id}
                className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <img
                      src={staff.avatar}
                      alt={staff.nameAr}
                      className="w-10 h-10 rounded-xl object-cover border border-slate-700"
                    />
                    <div>
                      <span className="text-[10px] text-amber-500 font-bold block">
                        خانة {idx + 1}: {staff.badgeLabelAr}
                      </span>
                      <h4 className="text-sm font-bold text-white">{staff.nameAr}</h4>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-snug mb-2">{staff.roleAr}</p>
                  
                  <div className="text-[11px] text-slate-400 bg-slate-900 p-2 rounded-lg border border-slate-800/80 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-amber-400" />
                      <span>{staff.availableHoursAr}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-1.5 px-2 text-xs font-bold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-400 hover:text-slate-950 border border-emerald-500/30 rounded-lg flex items-center justify-center gap-1 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>واتساب</span>
                  </a>

                  <a
                    href={`tel:${staff.phone}`}
                    className="py-1.5 px-2 text-xs font-bold text-amber-400 bg-amber-500/10 hover:bg-amber-400 hover:text-slate-950 border border-amber-500/30 rounded-lg flex items-center justify-center gap-1 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>اتصال</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </div>
  );
};
