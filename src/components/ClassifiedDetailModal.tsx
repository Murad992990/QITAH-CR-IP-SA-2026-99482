import React, { useState } from 'react';
import { 
  X, 
  MapPin, 
  ShieldCheck, 
  Phone, 
  MessageCircle, 
  Building2, 
  User, 
  Clock, 
  CheckCircle2, 
  Car, 
  Wrench,
  AlertTriangle,
  Scale,
  Lock,
  Trash2,
  Heart
} from 'lucide-react';
import { ClassifiedAd } from '../types';
import { OwnershipBadgeStrip } from './OwnershipBadgeStrip';

interface ClassifiedDetailModalProps {
  ad: ClassifiedAd | null;
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
  onDeleteAd?: (adId: string) => void;
  isFavorited?: boolean;
  onToggleFavoriteAd?: (ad: ClassifiedAd) => void;
}

export const ClassifiedDetailModal: React.FC<ClassifiedDetailModalProps> = ({
  ad,
  isOpen,
  onClose,
  lang,
  onDeleteAd,
  isFavorited = false,
  onToggleFavoriteAd
}) => {
  const [deleteMsg, setDeleteMsg] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  if (!isOpen || !ad) return null;

  const now = Date.now();
  const canDelete = now >= ad.canDeleteAfterTimestamp;
  const hoursLeftToDelete = Math.max(1, Math.ceil((ad.canDeleteAfterTimestamp - now) / (1000 * 60 * 60)));

  const whatsappLink = `https://wa.me/${ad.sellerPhone.replace(/^0/, '966')}?text=${encodeURIComponent(
    `السلام عليكم، بخصوص إعلانك في منصة قطعة: ${ad.titleAr} المعروض بسعر ${ad.price} ${ad.priceUnitAr || 'ر.س'}`
  )}`;

  const handleDelete = () => {
    if (!canDelete) {
      setDeleteMsg(lang === 'ar' 
        ? `وفق نظام النزاهة، لا يمكن حذف الإعلان إلا بعد مرور 24 ساعة من نشره. متبقي: ${hoursLeftToDelete} ساعة.` 
        : `This ad cannot be deleted until 24 hours have passed. Remaining: ${hoursLeftToDelete}h.`);
      return;
    }

    setConfirmingDelete(true);
  };

  const handleConfirmDelete = () => {
    setConfirmingDelete(false);
    onDeleteAd?.(ad.id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            <span className="text-xs font-semibold text-slate-300">
              {lang === 'ar' ? 'تفاصيل الإعلان وضمان النظافة' : 'Ad Details & Quality Certificate'}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-xs text-amber-500 font-bold">{ad.city}</span>
          </div>

          <div className="flex items-center gap-2">
            {onToggleFavoriteAd && (
              <button
                type="button"
                onClick={() => onToggleFavoriteAd(ad)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                  isFavorited
                    ? 'bg-rose-500/15 text-rose-400 border-rose-500/40'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-rose-400'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFavorited ? 'fill-rose-500 text-rose-500' : ''}`} />
                <span>
                  {isFavorited
                    ? lang === 'ar'
                      ? 'في المفضلة'
                      : 'Saved'
                    : lang === 'ar'
                    ? 'حفظ بالمفضلة'
                    : 'Save'}
                </span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          
          {/* Main Photo Gallery & Price */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8 aspect-[16/10] bg-slate-950 rounded-xl overflow-hidden border border-slate-800 relative">
              <img
                src={ad.images[0]}
                alt={ad.titleAr}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 right-3 rtl:right-3 rtl:left-auto ltr:left-3 ltr:right-auto bg-slate-950/90 backdrop-blur-md border border-amber-500/30 text-amber-400 text-xs font-bold px-3 py-1 rounded-lg">
                {ad.priceType === 'per_weight' ? 'بالوزن والميزان' : (ad.priceType === 'negotiable' ? 'قابل للتفاوض' : 'سعر نهائي')}
              </div>

              {ad.isMultiCarListing && (
                <div className="absolute top-3 left-3 rtl:left-3 rtl:right-auto ltr:right-3 ltr:left-auto bg-amber-500 text-slate-950 text-xs font-bold px-3 py-1 rounded-lg">
                  تشليح أكثر من سيارة
                </div>
              )}
            </div>

            {/* Price & Summary Box (4 Cols) */}
            <div className="md:col-span-4 bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div>
                <span className="text-xs text-slate-400 block mb-1">{lang === 'ar' ? 'السعر المطلوب:' : 'Price:'}</span>
                <div className="flex items-baseline gap-1">
                  <span className="font-mono text-3xl font-extrabold text-amber-400 tabular-nums">
                    {ad.price.toLocaleString()}
                  </span>
                  <span className="text-xs font-bold text-slate-300">
                    {ad.priceUnitAr || 'ر.س'}
                  </span>
                </div>

                {/* Seller Badge */}
                <div className="mt-4 p-3 bg-slate-900 rounded-lg space-y-2 border border-slate-800">
                  <div className="flex items-center gap-2">
                    {ad.sellerType === 'yard_store' ? (
                      <Building2 className="w-4 h-4 text-amber-500" />
                    ) : (
                      <User className="w-4 h-4 text-emerald-400" />
                    )}
                    <span className="text-xs font-bold text-white line-clamp-1">{ad.sellerName}</span>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>{ad.city} - {ad.district}</span>
                  </div>

                  {ad.phoneVerified && (
                    <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-semibold pt-1 border-t border-slate-800">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'رقم جوال موثق ومفعل' : 'Verified Phone'}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2">
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-3 text-xs font-bold text-slate-950 bg-emerald-500 hover:bg-emerald-400 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'مراسلة عبر واتساب' : 'Chat on WhatsApp'}</span>
                </a>

                <a
                  href={`tel:${ad.sellerPhone}`}
                  className="w-full py-2.5 px-3 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Phone className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'اتصال بالمعلن' : 'Direct Call'}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Oath Pledge Display */}
          <div className="p-3 bg-gradient-to-r from-slate-950 to-slate-900 border border-amber-500/40 rounded-xl flex items-center gap-2.5 text-xs text-amber-300">
            <Scale className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="flex-1">
              <span className="font-bold text-white block mb-0.5">
                {lang === 'ar' ? 'تعهد وقسم معلن الإعلان:' : 'Seller Solemn Oath:'}
              </span>
              <p className="font-serif text-[11px] text-amber-200">
                "{ad.oathTextAr || 'أقسم بالله العظيم أن أدفع العمولة المستحقة في ذمتي عند بيع القطعة'}"
              </p>
            </div>
          </div>

          {/* Multi-car donor list if present */}
          {ad.includedCars && ad.includedCars.length > 0 && (
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
              <span className="text-xs font-bold text-white block">
                {lang === 'ar' ? 'السيارات المشمولة في هذا الإعلان للتفكيك والقطع:' : 'Donor Vehicles Included in this Ad:'}
              </span>
              <div className="flex flex-wrap gap-2">
                {ad.includedCars.map((car, idx) => (
                  <span key={idx} className="text-xs font-semibold bg-slate-900 border border-slate-700 text-amber-400 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5" />
                    <span>{car}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Title & Location details */}
          <div>
            <h2 className="text-xl font-extrabold text-white leading-snug">
              {ad.titleAr}
            </h2>

            {ad.locationDetails && (
              <div className="mt-3 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  <strong className="text-white">{lang === 'ar' ? 'مكان تركيب وموقع القطعة بالتحديد: ' : 'Exact Part Location: '}</strong>
                  {ad.locationDetails}
                </span>
              </div>
            )}
          </div>

          {/* Cleanliness & Warranty Terms */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2.5 text-xs">
            <div className="flex items-center gap-2 text-emerald-400 font-bold">
              <ShieldCheck className="w-4 h-4" />
              <span>{lang === 'ar' ? 'شروط نظافة القطعة والضمان المعتمد للمشتري:' : 'Quality & Warranty Guarantee:'}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[10px]">{lang === 'ar' ? 'تعهد النظافة:' : 'Cleanliness Pledge:'}</span>
                <span className="text-slate-200 font-medium">
                  {lang === 'ar' ? 'مفحوصة وخالية من العيوب والشروخ والتهريب' : 'Certified clean and defect-free'}
                </span>
              </div>

              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="text-slate-500 block text-[10px]">{lang === 'ar' ? 'فترة الضمان:' : 'Warranty Duration:'}</span>
                <span className="font-bold text-amber-400 font-mono">
                  {ad.warrantyDays > 0 ? `${ad.warrantyDays} يوماً فحص وتشغيل` : 'بدون ضمان (سكراب خردة)'}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 pt-1">
              <strong className="text-slate-300">{lang === 'ar' ? 'شروط الضمان: ' : 'Terms: '}</strong>
              {ad.warrantyTermsAr}
            </p>
          </div>

          {/* Description */}
          <div>
            <h3 className={`text-xs font-bold text-slate-300 mb-2 ${lang === 'en' ? 'uppercase tracking-wider' : ''}`}>
              {lang === 'ar' ? 'الوصف وملاحظات الفحص:' : 'Description & Inspection Notes:'}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-4 rounded-xl border border-slate-800">
              {ad.descriptionAr}
            </p>
          </div>

          {/* Delete Ad with 24-Hour Cooldown Protection */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Clock className="w-4 h-4 text-amber-400" />
                <span>
                  {canDelete 
                    ? (lang === 'ar' ? 'مضت 24 ساعة على النشر: يمكنك إدارة أو حذف الإعلان الآن' : '24 hours have elapsed: deletion available') 
                    : (lang === 'ar' ? `مقفل الحذف: يتاح بعد ${hoursLeftToDelete} ساعة (نظام منع التكرار)` : `Delete locked for ${hoursLeftToDelete} more hours`)}
                </span>
              </div>

              {confirmingDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    className="px-3 py-1.5 text-xs font-bold rounded-lg bg-rose-500 text-white hover:bg-rose-400 transition-colors cursor-pointer"
                  >
                    {lang === 'ar' ? 'نعم، احذف الإعلان' : 'Confirm Delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="px-3 py-1.5 text-xs font-bold rounded-lg bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleDelete}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                    canDelete 
                      ? 'bg-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white' 
                      : 'bg-slate-900 text-slate-600 cursor-not-allowed'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'حذف الإعلان' : 'Delete Ad'}</span>
                </button>
              )}
            </div>

            {deleteMsg && (
              <p className="text-xs text-amber-400 font-medium">{deleteMsg}</p>
            )}
          </div>

          <OwnershipBadgeStrip lang={lang} />
        </div>

      </div>
    </div>
  );
};
