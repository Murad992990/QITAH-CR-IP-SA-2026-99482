import React, { useState } from 'react';
import { 
  X, 
  Calculator, 
  CheckCircle2, 
  ShieldCheck, 
  CreditCard, 
  Building2,
  User,
  Scale,
  Clock,
  Lock
} from 'lucide-react';

interface CommissionCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
}

export const CommissionCalculatorModal: React.FC<CommissionCalculatorModalProps> = ({
  isOpen,
  onClose,
  lang
}) => {
  const [sellerRole, setSellerRole] = useState<'yard_store' | 'individual'>('yard_store');
  const [soldPrice, setSoldPrice] = useState<number | ''>(2500);
  const [paidSuccess, setPaidSuccess] = useState(false);

  if (!isOpen) return null;

  const rate = sellerRole === 'yard_store' ? 0.03 : 0.015;
  const rateLabel = sellerRole === 'yard_store' ? '3%' : '1.5% (فوق 1%)';
  const commission = typeof soldPrice === 'number' ? soldPrice * rate : 0;

  const handlePay = () => {
    setPaidSuccess(true);
    setTimeout(() => {
      setPaidSuccess(false);
      onClose();
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div 
        className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">
                {lang === 'ar' ? 'حاسبة عمولة المنصة والقسم الشرعي' : 'Commission Calculator & Solemn Oath'}
              </h2>
              <span className="text-[11px] text-slate-400">
                {lang === 'ar' ? 'التشاليح 3% · الأفراد 1.5% · النشر مجاني للجميع' : '3% for yards · 1.5% for individuals · Free posting'}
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

        {/* Content */}
        <div className="p-6 space-y-5">
          
          {/* Role Segmented Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setSellerRole('yard_store')}
              className={`py-2 px-3 rounded-lg font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                sellerRole === 'yard_store' ? 'bg-amber-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>متاجر التشاليح (3%)</span>
            </button>

            <button
              onClick={() => setSellerRole('individual')}
              className={`py-2 px-3 rounded-lg font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                sellerRole === 'individual' ? 'bg-amber-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              <User className="w-4 h-4" />
              <span>الأفراد (1.5%)</span>
            </button>
          </div>

          {/* Oath Card */}
          <div className="p-4 bg-slate-950 border border-amber-500/40 rounded-xl text-center space-y-2">
            <div className="flex items-center justify-center gap-1.5 text-amber-500 text-xs font-bold">
              <Scale className="w-4 h-4" />
              <span>{lang === 'ar' ? 'القسم الشرعي الملزم:' : 'Binding Oath:'}</span>
            </div>
            
            <p className="text-sm sm:text-base font-bold text-white font-serif leading-relaxed">
              {sellerRole === 'yard_store' ? (
                `"أُقْسِمُ بِاللهِ العَظِيمِ، أَي شَيْءٍ يَنْبَاعُ أَنْ يَتِمَّ تَحْوِيلُ المَبْلَغِ ٣ فِي المِئَةِ (3%) لِلْمَنَصَّةِ"`
              ) : (
                `"أُقْسِمُ بِاللهِ العَظِيمِ، أَنْ أَصْدُقَ فِي وَصْفِ القِطْعَةِ، وَأَنْ أَدْفَعَ نِسْبَةَ المَنَصَّةِ (1.5%) أَمَانَةً فِي ذِمَّتِي عِنْدَ البَيْعِ"`
              )}
            </p>

            <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80">
              {sellerRole === 'yard_store' ? (
                <span>الاشتراك مجاني بالكامل · إعلان أكثر من سيارة تشليح متاح دون قيود</span>
              ) : (
                <div className="flex items-center justify-center gap-3 text-amber-400">
                  <span className="flex items-center gap-1"><Lock className="w-3 h-3" /> إعلان واحد كل 24 ساعة</span>
                  <span>·</span>
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> الحذف متاح بعد 24 ساعة</span>
                </div>
              )}
            </div>
          </div>

          {/* Calculator Input */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                {lang === 'ar' ? 'أدخل قيمة القطعة أو السيارة المباعة (ر.س):' : 'Enter Sold Price (SAR):'}
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={soldPrice}
                  onChange={(e) => setSoldPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="2500"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2.5 text-lg text-white font-mono focus:outline-none focus:border-amber-500"
                />
                <span className="absolute left-3.5 rtl:left-3.5 rtl:right-auto ltr:right-3.5 ltr:left-auto top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">
                  {lang === 'ar' ? 'ر.س' : 'SAR'}
                </span>
              </div>
            </div>

            {/* Calculated Fee Result */}
            <div className="p-3.5 bg-slate-900 rounded-lg flex items-center justify-between">
              <div>
                <span className="text-[11px] text-slate-400 block">
                  {lang === 'ar' ? `العمولة المستحقة (${rateLabel}):` : `Commission Due (${rateLabel}):`}
                </span>
                <span className="font-mono text-2xl font-extrabold text-amber-400 tabular-nums">
                  {commission.toFixed(2)}
                </span>
                <span className="text-xs font-bold text-slate-300 mr-1 ml-1">
                  {lang === 'ar' ? 'ر.س' : 'SAR'}
                </span>
              </div>

              <div className="text-left rtl:text-right text-[11px] text-slate-400">
                <span className="block text-emerald-400 font-semibold">{lang === 'ar' ? 'أمانة في الذمة' : 'Due upon sale'}</span>
                <span>{lang === 'ar' ? 'الدفع بعد استلام الثمن' : 'Payable after receipt'}</span>
              </div>
            </div>

            {/* Preset values */}
            <div className="flex gap-2">
              {[500, 2000, 8000, 25000].map(val => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setSoldPrice(val)}
                  className="flex-1 py-1 text-[11px] bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded font-mono text-slate-300 cursor-pointer"
                >
                  {val.toLocaleString()} ر.س
                </button>
              ))}
            </div>
          </div>

          {/* Payment Action */}
          <div>
            <button
              onClick={handlePay}
              disabled={commission <= 0 || paidSuccess}
              className="w-full py-3.5 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
            >
              {paidSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-slate-950" />
                  <span>{lang === 'ar' ? 'تم استلام وتأكيد سداد العمولة بنجاح' : 'Payment Received!'}</span>
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4" />
                  <span>{lang === 'ar' ? `سداد العمولة (${commission.toFixed(2)} ر.س) عبر مدى / Apple Pay` : `Pay Fee (${commission.toFixed(2)} SAR)`}</span>
                </>
              )}
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
