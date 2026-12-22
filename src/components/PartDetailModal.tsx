import React, { useState } from 'react';
import { 
  X, 
  ShieldCheck, 
  CheckCircle2, 
  MapPin, 
  Truck, 
  Clock, 
  ShoppingBag, 
  Check, 
  Car, 
  FileText,
  AlertCircle,
  Heart,
  Box
} from 'lucide-react';
import { AutoPart } from '../types';
import { OwnershipBadgeStrip } from './OwnershipBadgeStrip';

interface PartDetailModalProps {
  part: AutoPart | null;
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
  onAddToCart: (part: AutoPart, warrantyExtra: boolean) => void;
  onOpenPart3D?: (part: AutoPart) => void;
  isFavorited?: boolean;
  onToggleFavoritePart?: (part: AutoPart) => void;
}

export const PartDetailModal: React.FC<PartDetailModalProps> = ({
  part,
  isOpen,
  onClose,
  lang,
  onAddToCart,
  onOpenPart3D,
  isFavorited = false,
  onToggleFavoritePart
}) => {
  const [extendedWarranty, setExtendedWarranty] = useState(false);
  const [isAdded, setIsAdded] = useState(false);

  if (!isOpen || !part) return null;

  const warrantyDaysTotal = extendedWarranty ? part.warrantyDays + 30 : part.warrantyDays;
  const warrantyExtraCost = extendedWarranty ? 120 : 0;
  const finalPrice = part.price + warrantyExtraCost;

  const handleAdd = () => {
    onAddToCart(part, extendedWarranty);
    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
      onClose();
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div 
        className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header Bar */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            <span className="text-xs font-semibold text-slate-400">
              {lang === 'ar' ? 'تقرير الفحص الرقمي المعتمد' : 'Verified Inspection & Fitment Certificate'}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="font-mono text-xs text-amber-400">{part.oemNumber}</span>
          </div>

          <div className="flex items-center gap-2">
            {onToggleFavoritePart && (
              <button
                type="button"
                onClick={() => onToggleFavoritePart(part)}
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
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: Split PDP Layout */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6">
          
          {/* Left / Gallery Column (5 Cols) */}
          <div className="md:col-span-5 space-y-4">
            
            <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
              <img
                src={part.image}
                alt={lang === 'ar' ? part.nameAr : part.nameEn}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 right-3 rtl:right-3 rtl:left-auto ltr:left-3 ltr:right-auto bg-slate-950/85 backdrop-blur-md border border-amber-500/30 text-amber-400 text-xs font-bold px-2.5 py-1 rounded">
                {part.grade}
              </div>
            </div>

            {onOpenPart3D && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPart3D(part);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-950 hover:bg-slate-800 border border-sky-500/40 text-sky-400 text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Box className="w-4 h-4" />
                <span>{lang === 'ar' ? 'مشاهدة وتفكيك ثلاثي الأبعاد 360°' : 'Inspect in Interactive 3D (360°)'}</span>
              </button>
            )}

            {/* Donor Vehicle Card if Salvaged */}
            {part.donorVehicle && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2.5 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-amber-400">
                  <Car className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'بيانات سيارة التشليح المانحة:' : 'Donor Salvage Vehicle:'}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                  <div>
                    <span className="text-slate-500 block">{lang === 'ar' ? 'السيارة:' : 'Vehicle:'}</span>
                    <span className="font-semibold">{part.donorVehicle.make} {part.donorVehicle.model} ({part.donorVehicle.year})</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">{lang === 'ar' ? 'الممشى الحقيقي:' : 'Odometer:'}</span>
                    <span className="font-mono text-emerald-400 font-semibold">{part.donorVehicle.odometerKm.toLocaleString()} كم</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500 block">{lang === 'ar' ? 'سبب التفكيك والفحص:' : 'Salvage Reason:'}</span>
                    <span className="text-slate-300">{part.donorVehicle.conditionNotesAr}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Sourced Yard Location */}
            <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-lg flex items-center justify-between text-xs text-slate-400">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="text-slate-300">{lang === 'ar' ? part.yardNameAr : part.yardNameEn}</span>
              </div>
              <span className="font-semibold text-slate-200">{lang === 'ar' ? part.yardCityAr : part.yardCityEn}</span>
            </div>

          </div>

          {/* Right / Contiguous Purchase & Technical Specs (7 Cols) */}
          <div className="md:col-span-7 flex flex-col justify-between space-y-5">
            
            <div>
              {/* Quiet unboxed kicker */}
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                <span>{part.make}</span>
                <span aria-hidden="true">·</span>
                <span>{part.model}</span>
                <span aria-hidden="true">·</span>
                <span>{part.years.join(', ')}</span>
              </div>

              {/* Title */}
              <h2 className="text-xl sm:text-2xl font-extrabold text-white leading-tight">
                {lang === 'ar' ? part.nameAr : part.nameEn}
              </h2>

              {/* Fitment Notes */}
              <div className="mt-3 p-3 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-300 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-white block mb-0.5">
                    {lang === 'ar' ? 'مطابقة التوافق التام (100% Guaranteed Fitment):' : '100% Guaranteed Fitment:'}
                  </span>
                  <span className="text-slate-400">{lang === 'ar' ? part.compatibilityNotesAr : part.compatibilityNotesEn}</span>
                </div>
              </div>

              {/* Technical Inspection Checklist */}
              <div className="mt-4">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-500" />
                  <span>{lang === 'ar' ? 'نتائج الفحص المخبري والميكانيكي للقطعة:' : 'Laboratory & Mechanical Inspection Points:'}</span>
                </h3>

                <div className="space-y-2">
                  {part.inspectionPoints.map((point, index) => (
                    <div key={index} className="flex items-start gap-2 text-xs bg-slate-950/70 p-2.5 rounded-lg border border-slate-800/80">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span className="text-slate-200">
                        {lang === 'ar' ? point.pointAr : point.pointEn}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Extended Warranty Addon Toggle */}
              <div className="mt-4 p-3 bg-slate-950 border border-slate-800 rounded-lg">
                <label className="flex items-center justify-between cursor-pointer">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={extendedWarranty}
                      onChange={(e) => setExtendedWarranty(e.target.checked)}
                      className="w-4 h-4 text-amber-500 bg-slate-900 border-slate-700 rounded focus:ring-0 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-white block">
                        {lang === 'ar' ? 'ترقية فترة الضمان إلى 60 يوماً (+120 ر.س)' : 'Extend Testing Warranty to 60 Days (+120 SAR)'}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {lang === 'ar' ? 'يشمل تعويض تكلفة فك وتركيب القطعة في حال أي عيب' : 'Covers workshop labor re-installation costs if defective'}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-amber-400 tabular-nums">+120 ر.س</span>
                </label>
              </div>
            </div>

            {/* Sticky Buy Strip inside modal */}
            <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
              
              <div>
                <span className="text-[11px] text-slate-400 block">{lang === 'ar' ? 'السعر النهائي مع الضريبة:' : 'Total Price with Tax:'}</span>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono text-2xl font-extrabold text-amber-400 tabular-nums">
                    {finalPrice.toLocaleString()}
                  </span>
                  <span className="text-xs font-bold text-slate-200">
                    {lang === 'ar' ? 'ر.س' : 'SAR'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  onClick={handleAdd}
                  disabled={part.stockCount === 0}
                  className={`w-full sm:w-auto px-6 py-3 text-xs sm:text-sm font-extrabold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg ${
                    isAdded
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  {isAdded ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{lang === 'ar' ? 'تمت الإضافة للسلة بنجاح' : 'Added to Cart'}</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>{lang === 'ar' ? 'إضافة للسلة وإتمام الشراء' : 'Add to Cart & Checkout'}</span>
                    </>
                  )}
                </button>
              </div>

            </div>

            <OwnershipBadgeStrip lang={lang} />
          </div>

        </div>

      </div>
    </div>
  );
};
