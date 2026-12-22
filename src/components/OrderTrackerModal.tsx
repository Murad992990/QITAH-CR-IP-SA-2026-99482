import React, { useState, useEffect } from 'react';
import { 
  X, 
  Truck, 
  Search, 
  CheckCircle2, 
  Clock, 
  ShieldCheck, 
  Package, 
  PhoneCall, 
  MapPin, 
  Calendar,
  AlertCircle
} from 'lucide-react';
import { OrderDetails } from '../types';

interface OrderTrackerModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
  latestOrder?: OrderDetails | null;
  onSimulateStatusUpdate?: (status: OrderDetails['status'], step: number) => void;
}

const DEFAULT_SAMPLE_ORDER: OrderDetails = {
  orderNumber: 'QC-88421',
  createdAt: '2026-11-10',
  customerName: 'فهد العتيبي',
  phone: '+966 50 123 4567',
  city: 'الرياض',
  address: 'حي الياسمين، شارع أنس بن مالك',
  items: [
    {
      id: 'item-1',
      partName: 'طقم هوبات رياضية مهواة مع كليبرات بريمبو',
      oemNumber: '04465-AZ201-BR',
      price: 1850,
      quantity: 1,
      grade: 'Grade A+',
      yardName: 'تشليح الوفاء الذهبي - الحائر'
    }
  ],
  subtotal: 1850,
  shipping: 65,
  total: 1915,
  paymentMethod: 'mada',
  status: 'in_transit',
  currentStep: 3,
  trackingCompany: 'Alma Express / ألما إكسبريس السريع',
  trackingCode: 'QC-88421'
};

export const OrderTrackerModal: React.FC<OrderTrackerModalProps> = ({
  isOpen,
  onClose,
  lang,
  latestOrder,
  onSimulateStatusUpdate
}) => {
  const [trackingInput, setTrackingInput] = useState(latestOrder?.trackingCode || DEFAULT_SAMPLE_ORDER.trackingCode);
  const [activeOrder, setActiveOrder] = useState<OrderDetails>(latestOrder || DEFAULT_SAMPLE_ORDER);
  const [trackingError, setTrackingError] = useState('');

  useEffect(() => {
    if (latestOrder) {
      setActiveOrder(latestOrder);
      setTrackingInput(latestOrder.trackingCode);
      setTrackingError('');
    }
  }, [latestOrder]);

  if (!isOpen) return null;

  const steps = [
    {
      titleAr: 'فحص القطعة واعتماد الباركود',
      titleEn: 'Inspected & Barcode Tagged',
      descAr: 'تم اجتياز اختبار الضغط والميكروميتر واعتماد تقرير الفحص في تشليح الحائر - الرياض',
      descEn: 'Micrometer & pressure test passed at Al-Ha\'ir Yard, Riyadh',
      timeAr: 'اليوم، 09:30 ص',
      timeEn: 'Today, 09:30 AM'
    },
    {
      titleAr: 'التغليف الصناعي المقاوم للصدمات',
      titleEn: 'Shockproof Industrial Crating',
      descAr: 'تم تغليف القطعة بالبلاستيك الحراري وتثبيتها داخل صندوق خشبي مبطن لحمايتها',
      descEn: 'Crated in shock-absorbent thermal wrapped container',
      timeAr: 'اليوم، 11:45 ص',
      timeEn: 'Today, 11:45 AM'
    },
    {
      titleAr: 'انطلاق الشاحنة السريعة (في الطريق)',
      titleEn: 'In-Transit via Express Cargo',
      descAr: 'الشحنة غادرت المركز اللوجستي المركزي متجهة إلى عنوان العميل',
      descEn: 'Dispatched from central transit hub to delivery address',
      timeAr: 'اليوم، 02:15 م',
      timeEn: 'Today, 02:15 PM'
    },
    {
      titleAr: 'التسليم لباب المنزل أو الورشة',
      titleEn: 'Delivered to Doorstep / Workshop',
      descAr: 'مندوب التوصيل يتواصل للتسليم وتفعيل فترة ضمان التجربة 30 يوماً',
      descEn: 'Driver will contact for handoff & 30-day testing warranty starts',
      timeAr: 'متوقع اليوم، 05:30 م',
      timeEn: 'Expected Today, 05:30 PM'
    }
  ];

  const handleSearchTracking = () => {
    const query = trackingInput.trim().toUpperCase();
    if (!query) return;

    if (latestOrder && latestOrder.trackingCode.toUpperCase() === query) {
      setActiveOrder(latestOrder);
      setTrackingError('');
      return;
    }

    if (DEFAULT_SAMPLE_ORDER.trackingCode.toUpperCase() === query) {
      setActiveOrder(DEFAULT_SAMPLE_ORDER);
      setTrackingError('');
      return;
    }

    setTrackingError(
      lang === 'ar'
        ? `لم يتم العثور على شحنة بالرقم ${query}. جرب ${latestOrder ? `${latestOrder.trackingCode} أو ` : ''}QC-88421.`
        : `No shipment found for ${query}. Try ${latestOrder ? `${latestOrder.trackingCode} or ` : ''}QC-88421.`
    );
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
            <Truck className="w-5 h-5 text-amber-500" />
            <div>
              <h2 className="text-base font-extrabold text-white">
                {lang === 'ar' ? 'تتبع شحنة بوصلة قطع الغيار' : 'Parts Compass Live Tracking'}
              </h2>
              <span className="text-[11px] text-slate-400">
                {lang === 'ar' ? 'متابعة لحظية لحالة فحص وتغليف وتوصيل القطعة' : 'Real-time updates from salvage yard to your workshop'}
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

        {/* Tracking Input Bar */}
        <div className="p-4 sm:p-5 bg-slate-950/60 border-b border-slate-800">
          <div className="flex gap-2">
            <input
              type="text"
              dir="ltr"
              value={trackingInput}
              onChange={(e) => setTrackingInput(e.target.value.toUpperCase())}
              placeholder="e.g. QC-88421"
              className="flex-1 h-10 bg-slate-900 border border-slate-700 rounded-lg px-3.5 text-xs sm:text-sm text-white font-mono uppercase leading-normal focus:outline-none focus:border-amber-500"
            />
            <button
              onClick={handleSearchTracking}
              className="px-4 py-2 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'تتبع' : 'Track'}</span>
            </button>
          </div>
          {trackingError && (
            <p className="text-xs text-rose-400 mt-2 font-medium flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{trackingError}</span>
            </p>
          )}
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6">
          
          {/* Order Snapshot Card */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="text-slate-500 block">{lang === 'ar' ? 'رقم الشحنة والمطابقة:' : 'Tracking Code:'}</span>
                <span className="font-mono font-bold text-amber-400 text-sm">{activeOrder.trackingCode}</span>
              </div>
              <div>
                <span className="text-slate-500 block">{lang === 'ar' ? 'الناقل اللوجستي:' : 'Carrier:'}</span>
                <span className="font-semibold text-slate-200">{activeOrder.trackingCompany}</span>
              </div>
              <div>
                <span className="text-slate-500 block">{lang === 'ar' ? 'وجهة التسليم:' : 'Destination:'}</span>
                <span className="font-semibold text-slate-200">{activeOrder.city}</span>
              </div>
            </div>

            {/* Item Mini Card */}
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-amber-500" />
                <span className="text-slate-200 font-medium">{activeOrder.items[0]?.partName}</span>
              </div>
              <span className="font-mono text-amber-400 font-bold">{activeOrder.total.toLocaleString()} ر.س</span>
            </div>
          </div>

          {/* Stepper Timeline */}
          <div className="space-y-4">
            <h3 className={`text-xs font-bold text-slate-300 ${lang === 'en' ? 'uppercase tracking-wider' : ''}`}>
              {lang === 'ar' ? 'مسار الشحنة خطوة بخطوة:' : 'Live Milestones:'}
            </h3>

            <div className="space-y-4 relative before:absolute before:top-2 before:bottom-2 before:right-3.5 rtl:before:right-3.5 rtl:before:left-auto ltr:before:left-3.5 ltr:before:right-auto before:w-0.5 before:bg-slate-800">
              {steps.map((st, idx) => {
                const isCompleted = idx < activeOrder.currentStep;
                const isCurrent = idx === activeOrder.currentStep - 1;

                return (
                  <div key={idx} className="relative flex items-start gap-4">
                    
                    {/* Step Icon */}
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 z-10 font-mono text-xs font-bold ${
                      isCompleted 
                        ? 'bg-emerald-500 text-slate-950' 
                        : isCurrent
                        ? 'bg-amber-500 text-slate-950 animate-pulse'
                        : 'bg-slate-800 text-slate-500 border border-slate-700'
                    }`}>
                      {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                    </div>

                    {/* Step Details */}
                    <div className="flex-1 bg-slate-950/80 border border-slate-800/80 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className={`text-xs font-bold ${isCompleted || isCurrent ? 'text-white' : 'text-slate-500'}`}>
                          {lang === 'ar' ? st.titleAr : st.titleEn}
                        </h4>
                        <span className="text-[10px] font-mono text-slate-400">
                          {lang === 'ar' ? st.timeAr : st.timeEn}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {lang === 'ar' ? st.descAr : st.descEn}
                      </p>
                    </div>

                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Live Push Simulation Strip */}
          {onSimulateStatusUpdate && (
            <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
              <span className="text-[11px] font-bold text-slate-300 block">
                {lang === 'ar' ? 'تحديث ومحاكاة حالة الشحنة الآن (يرسل إشعار دفع فوري):' : 'Simulate Live Status Push Update:'}
              </span>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => onSimulateStatusUpdate('dispatched', 2)}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 font-bold cursor-pointer transition-colors"
                >
                  {lang === 'ar' ? 'تم شحن الطلب 📦' : 'Dispatched'}
                </button>
                <button
                  type="button"
                  onClick={() => onSimulateStatusUpdate('in_transit', 3)}
                  className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500 text-sky-300 hover:text-slate-950 border border-sky-500/30 font-bold cursor-pointer transition-colors"
                >
                  {lang === 'ar' ? 'الشحنة في الطريق 🚚' : 'In Transit'}
                </button>
                <button
                  type="button"
                  onClick={() => onSimulateStatusUpdate('delivered', 4)}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/30 font-bold cursor-pointer transition-colors"
                >
                  {lang === 'ar' ? 'تم التسليم ✅' : 'Delivered'}
                </button>
              </div>
            </div>
          )}

          {/* Guarantee Note */}
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-300 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 text-amber-400" />
            <span>
              {lang === 'ar' ? (
                'يبدأ احتساب فترة ضمان التجربة (30 يوماً) تلقائياً عند استلامك للقطعة والتوقيع للمندوب.'
              ) : (
                'Your 30-day testing warranty counter begins upon physical receipt and signature.'
              )}
            </span>
          </div>

        </div>

      </div>
    </div>
  );
};
