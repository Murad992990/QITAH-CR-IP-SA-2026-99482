import React, { useState } from 'react';
import { 
  X, 
  Send, 
  Radio, 
  CheckCircle2, 
  ShieldCheck, 
  MapPin, 
  Clock, 
  ShoppingBag, 
  Camera, 
  Sparkles, 
  Car,
  Check
} from 'lucide-react';
import { CAR_MAKES, YEARS_LIST } from '../data/partsData';
import { AutoPart, YardOfferBid } from '../types';

interface DispatchQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
  onAcceptBidAsPart: (part: AutoPart) => void;
}

export const DispatchQuoteModal: React.FC<DispatchQuoteModalProps> = ({
  isOpen,
  onClose,
  lang,
  onAcceptBidAsPart
}) => {
  const [step, setStep] = useState<'form' | 'broadcasting' | 'offers'>('form');
  const [make, setMake] = useState('toyota');
  const [model, setModel] = useState('لاند كروزر');
  const [year, setYear] = useState('2023');
  const [partName, setPartName] = useState('');
  const [vinNumber, setVinNumber] = useState('');
  const [city, setCity] = useState('الرياض');
  const [phone, setPhone] = useState('');
  const [receivedOffers, setReceivedOffers] = useState<YardOfferBid[]>([]);

  if (!isOpen) return null;

  const currentMakeObj = CAR_MAKES.find(m => m.id === make);

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    setStep('broadcasting');

    // Simulate real-time supplier bidding in Al-Ha'ir and Briman
    setTimeout(() => {
      const simulatedBids: YardOfferBid[] = [
        {
          id: 'bid-1',
          yardName: lang === 'ar' ? 'تشليح الوفاء الذهبي - الحائر' : 'Al-Wafa Golden Salvage - Al-Ha\'ir',
          yardCity: lang === 'ar' ? 'الرياض' : 'Riyadh',
          price: 1450,
          grade: 'Grade A+',
          warrantyDays: 30,
          deliveryHours: 3,
          notes: lang === 'ar' ? 'مفحوص كمبرشن وسلامة القواعد، مفكوك من سيارة وارد عبد اللطيف جميل ممشى 32,000 كم' : 'Compression verified, 32k km donor vehicle, flawless tabs',
          rating: 4.9,
          reviewsCount: 380
        },
        {
          id: 'bid-2',
          yardName: lang === 'ar' ? 'تشليح بريمان المركزي للدفع الرباعي' : 'Briman Central Dismantlers',
          yardCity: lang === 'ar' ? 'جدة' : 'Jeddah',
          price: 1320,
          grade: 'Grade A',
          warrantyDays: 30,
          deliveryHours: 5,
          notes: lang === 'ar' ? 'قطعة نظيفة جداً صبغ وكالة، تم اختبارها بالكامل ومطابقة لرقم الهيكل' : 'OEM verified condition, tested on electrical jig',
          rating: 4.8,
          reviewsCount: 295
        },
        {
          id: 'bid-3',
          yardName: lang === 'ar' ? 'مستودع الخليج لقطع السيارات' : 'Gulf Auto Central Depot',
          yardCity: lang === 'ar' ? 'الدمام' : 'Dammam',
          price: 1680,
          grade: 'New OEM',
          warrantyDays: 90,
          deliveryHours: 24,
          notes: lang === 'ar' ? 'جديد أصلي وكالة بالكرتون والباركود المعتمد' : 'Brand new OEM sealed in manufacturer packaging',
          rating: 5.0,
          reviewsCount: 512
        }
      ];

      setReceivedOffers(simulatedBids);
      setStep('offers');
    }, 2200);
  };

  const handleAcceptBid = (bid: YardOfferBid) => {
    // Convert bid into full AutoPart for cart checkout
    const convertedPart: AutoPart = {
      id: `bid-part-${bid.id}-${Date.now()}`,
      nameAr: `${partName || 'قطعة مطلوبة'} (${bid.yardName})`,
      nameEn: `${partName || 'Requested Part'} (${bid.yardName})`,
      oemNumber: 'OEM-SPEC-MATCH',
      category: 'engine',
      make: make,
      model: model,
      years: [parseInt(year, 10) || 2023],
      condition: bid.grade === 'New OEM' ? 'oem_new' : 'used_tashlih',
      grade: bid.grade,
      price: bid.price,
      stockCount: 1,
      yardNameAr: bid.yardName,
      yardNameEn: bid.yardName,
      yardCityAr: bid.yardCity,
      yardCityEn: bid.yardCity,
      warrantyDays: bid.warrantyDays,
      image: '/src/assets/images/part_brake_rotor_caliper_1794311278726.jpg',
      inspectionPoints: [
        { pointAr: 'اجتياز فحص السلامة الميكانيكية بالتشليح', pointEn: 'Passed dismantler yard safety check', passed: true },
        { pointAr: 'ضمان تشغيل واسترجاع فوري', pointEn: 'Full testing warranty & refund guarantee', passed: true }
      ],
      compatibilityNotesAr: `مطابق لسيارة ${make} ${model} موديل ${year}`,
      compatibilityNotesEn: `Guaranteed fit for ${make} ${model} (${year})`
    };

    onAcceptBidAsPart(convertedPart);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-amber-500 animate-pulse" />
            <div>
              <h2 className="text-base font-extrabold text-white">
                {lang === 'ar' ? 'بوصلة الطلب المباشر للتشاليح' : 'Parts Compass Dispatch'}
              </h2>
              <span className="text-[11px] text-slate-400">
                {lang === 'ar' ? 'بث طلبك فوراً لأكثر من 350+ تشليح ومورد معتمد' : 'Broadcast direct request to 350+ certified dismantlers'}
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 1: Form Input */}
        {step === 'form' && (
          <form onSubmit={handleSubmitRequest} className="p-6 space-y-4">
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {lang === 'ar' ? 'الشركة الصانعة' : 'Make'}
                </label>
                <select
                  value={make}
                  onChange={(e) => {
                    setMake(e.target.value);
                    const found = CAR_MAKES.find(m => m.id === e.target.value);
                    if (found && found.models.length > 0) setModel(found.models[0]);
                  }}
                  className="w-full h-10 bg-slate-950 border border-slate-700 rounded-lg px-3 text-xs sm:text-sm text-white leading-normal focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  {CAR_MAKES.map(m => (
                    <option key={m.id} value={m.id}>{lang === 'ar' ? m.nameAr : m.nameEn}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {lang === 'ar' ? 'الموديل' : 'Model'}
                </label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full h-10 bg-slate-950 border border-slate-700 rounded-lg px-3 text-xs sm:text-sm text-white leading-normal focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  {currentMakeObj?.models.map(mod => (
                    <option key={mod} value={mod}>{mod}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {lang === 'ar' ? 'السنة' : 'Year'}
                </label>
                <select
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full h-10 bg-slate-950 border border-slate-700 rounded-lg px-3 text-xs sm:text-sm text-white leading-normal focus:outline-none focus:border-amber-500 cursor-pointer font-mono"
                >
                  {YEARS_LIST.map(y => (
                    <option key={y} value={y.toString()}>{y}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                {lang === 'ar' ? 'اسم أو وصف القطعة المطلوبة بالتحديد *' : 'Part Name or Description *'}
              </label>
              <input
                type="text"
                required
                value={partName}
                onChange={(e) => setPartName(e.target.value)}
                placeholder={lang === 'ar' ? 'مثال: كمبروسر مكيف، مقص أمامي يمين، قير أوتوماتيك، شمعة ليد...' : 'e.g. A/C Compressor, Front Right Control Arm, Transmission...'}
                className="w-full h-10 bg-slate-950 border border-slate-700 rounded-lg px-3.5 text-xs sm:text-sm text-white leading-normal focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {lang === 'ar' ? 'رقم الهيكل VIN (اختياري لضمان التطابق 100%)' : 'VIN (Optional, guarantees 100% fit)'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={vinNumber}
                  onChange={(e) => setVinNumber(e.target.value.toUpperCase())}
                  placeholder="17-Digit VIN"
                  maxLength={17}
                  className="w-full h-10 bg-slate-950 border border-slate-700 rounded-lg px-3 text-xs sm:text-sm text-white font-mono uppercase leading-normal focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {lang === 'ar' ? 'المدينة لتحديد أقرب تشليح' : 'Your City'}
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-10 bg-slate-950 border border-slate-700 rounded-lg px-3 text-xs sm:text-sm text-white leading-normal focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  <option value="الرياض">الرياض (تشاليح الحائر)</option>
                  <option value="جدة">جدة (تشاليح بريمان)</option>
                  <option value="الدمام">الدمام والمنطقة الشرقية</option>
                  <option value="القصيم">القصيم وبريدة</option>
                  <option value="مكة المكرمة">مكة المكرمة</option>
                  <option value="المدينة المنورة">المدينة المنورة</option>
                </select>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-3 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <Send className="w-4 h-4" />
                <span>{lang === 'ar' ? 'بث الطلب فوراً لشبكة التشاليح والموردين' : 'Broadcast Request to 350+ Yards'}</span>
              </button>
            </div>

          </form>
        )}

        {/* Step 2: Animated Broadcasting Loader */}
        {step === 'broadcasting' && (
          <div className="p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-amber-500/10 border-2 border-amber-500 flex items-center justify-center text-amber-500 mx-auto animate-spin">
              <Radio className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-extrabold text-white">
              {lang === 'ar' ? 'جاري بث طلبك لـ 350+ تشليح في الحائر وبريمان...' : 'Broadcasting request to 350+ scrap yards...'}
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {lang === 'ar' ? 'يتم فحص مخزون المستودعات ومطابقة كود القطعة ورقم الشاصي لاستقبال العروض بالأسعار والضمان.' : 'Checking warehouse inventories and cross-referencing VIN specifications.'}
            </p>
          </div>
        )}

        {/* Step 3: Incoming Offers List */}
        {step === 'offers' && (
          <div className="p-6 space-y-4">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <span className="text-xs font-bold text-white">
                  {lang === 'ar' ? `تم استلام ${receivedOffers.length} عروض متطابقة مع طلبك!` : `${receivedOffers.length} Verified Yard Offers Received!`}
                </span>
              </div>
              <button
                onClick={() => setStep('form')}
                className="text-xs text-amber-400 hover:underline cursor-pointer"
              >
                {lang === 'ar' ? 'تعديل الطلب' : 'Edit Request'}
              </button>
            </div>

            <div className="space-y-3">
              {receivedOffers.map((bid) => (
                <div 
                  key={bid.id}
                  className="bg-slate-950 border border-slate-800 hover:border-amber-500/50 rounded-xl p-4 transition-all duration-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{bid.yardName}</span>
                      <span className="text-[11px] text-slate-400">· {bid.yardCity}</span>
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-slate-900 border border-amber-500/30 text-amber-400">
                        {bid.grade}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{bid.notes}</p>

                    <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-1">
                      <span className="flex items-center gap-1 text-emerald-400">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{bid.warrantyDays} {lang === 'ar' ? 'يوماً ضمان فحص' : 'Days Warranty'}</span>
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? `جاهز للشحن خلال ${bid.deliveryHours} ساعات` : `Ready in ${bid.deliveryHours}h`}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center sm:flex-col items-end gap-2 w-full sm:w-auto shrink-0 justify-between sm:justify-center">
                    <div className="text-left rtl:text-right">
                      <span className="font-mono text-xl font-extrabold text-amber-400 tabular-nums">
                        {bid.price.toLocaleString()}
                      </span>
                      <span className="text-xs font-bold text-slate-300 mr-1 ml-1">
                        {lang === 'ar' ? 'ر.س' : 'SAR'}
                      </span>
                    </div>

                    <button
                      onClick={() => handleAcceptBid(bid)}
                      className="px-4 py-2 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'قبول العرض والشراء' : 'Accept & Buy'}</span>
                    </button>
                  </div>

                </div>
              ))}
            </div>

          </div>
        )}

      </div>
    </div>
  );
};
