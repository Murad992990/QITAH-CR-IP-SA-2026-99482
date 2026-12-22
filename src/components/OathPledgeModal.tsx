import React, { useState } from 'react';
import { 
  X, 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle, 
  Building2, 
  User, 
  Clock, 
  Scale,
  Sparkles,
  Lock
} from 'lucide-react';
import { SellerType } from '../types';

interface OathPledgeModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
  sellerType: SellerType;
  onConfirmOath: () => void;
}

export const OathPledgeModal: React.FC<OathPledgeModalProps> = ({
  isOpen,
  onClose,
  lang,
  sellerType,
  onConfirmOath
}) => {
  const [hasAgreed, setHasAgreed] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md overflow-y-auto">
      <div 
        className="relative w-full max-w-xl bg-slate-900 border-2 border-amber-500/50 rounded-2xl overflow-hidden shadow-2xl my-8 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Religious/Ethical Pledge Header */}
        <div className="p-6 bg-slate-950 border-b border-slate-800 text-center space-y-2">
          <div className="w-14 h-14 rounded-full bg-amber-500/10 border-2 border-amber-500/40 flex items-center justify-center text-amber-500 mx-auto">
            <Scale className="w-7 h-7" />
          </div>
          <h2 className={`text-xl font-extrabold text-white ${lang === 'en' ? 'tracking-tight' : ''}`}>
            {lang === 'ar' ? 'عهد وقسم أمانة البيع والعمولة' : 'Solemn Oath & Commission Covenant'}
          </h2>
          <p className="text-xs text-amber-400 font-semibold">
            {sellerType === 'yard_store' 
              ? (lang === 'ar' ? 'خاص بأصحاب متاجر التشاليح والساحات (نسبة 3% عند البيع)' : 'Certified Yard Stores Covenant (3% Success Fee)')
              : (lang === 'ar' ? 'خاص بالمعلنين الأفراد (نسبة 1.5% - إعلان واحد كل 24 ساعة)' : 'Individual Seller Covenant (1 Ad / 24 Hours)')}
          </p>
        </div>

        {/* Oath Content Card */}
        <div className="p-6 space-y-6">
          
          {/* Prominent Oath Text Box */}
          <div className="p-5 bg-gradient-to-b from-slate-950 to-slate-900 border-2 border-amber-500 rounded-xl text-center space-y-3 shadow-inner">
            <span className={`text-[11px] font-bold text-amber-500 block ${lang === 'en' ? 'uppercase tracking-widest' : ''}`}>
              {lang === 'ar' ? 'نص القسم الشرعي الملزم قبل المتابعة' : 'Mandatory Solemn Oath'}
            </span>
            
            <p className="text-lg sm:text-xl font-extrabold text-white leading-relaxed font-serif">
              {sellerType === 'yard_store' ? (
                <>
                  "أُقْسِمُ بِاللهِ العَظِيمِ، أَي شَيْءٍ يَنْبَاعُ أَنْ يَتِمَّ تَحْوِيلُ المَبْلَغِ <span className="text-amber-400 underline decoration-amber-500 font-black">٣ فِي المِئَةِ (3%)</span> لِلْمَنَصَّةِ دُونَ تَأْخِيرٍ"
                </>
              ) : (
                <>
                  "أُقْسِمُ بِاللهِ العَظِيمِ، أَنْ أَصْدُقَ فِي وَصْفِ القِطْعَةِ وَنَظَافَتِهَا، وَأَنْ أَدْفَعَ نِسْبَةَ المَنَصَّةِ <span className="text-amber-400 underline decoration-amber-500 font-black">(1.5% - فَوْقَ 1%)</span> أَمَانَةً فِي ذِمَّتِي فَوْرَ إِتْمَامِ البَيْعِ"
                </>
              )}
            </p>

            <span className="text-[11px] text-slate-400 block pt-1 border-t border-slate-800">
              {lang === 'ar' ? '«وَأَوْفُوا بِعَهْدِ اللَّهِ إِذَا عَاهَدْتُمْ»' : 'A binding ethical and moral covenant upon sale'}
            </span>
          </div>

          {/* Detailed Policy Conditions */}
          <div className="space-y-3 text-xs bg-slate-950 p-4 rounded-xl border border-slate-800">
            <div className="flex items-center gap-2 text-white font-bold pb-2 border-b border-slate-800">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>{lang === 'ar' ? 'الشروط والضوابط الصريحة المعتمدة:' : 'Terms & Binding Rules:'}</span>
            </div>

            {sellerType === 'yard_store' ? (
              <ul className="space-y-2 text-slate-300">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">رسوم اشتراك مجانية 100%:</strong> لا توجد أي رسوم تسجيل أو اشتراك شهري على متجرك في التطبيق.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">إعلان أكثر من سيارة تشليح:</strong> يتاح لمتجرك إدراج سيارات تشليح كاملة للقطع وقوائم متعددة دون قيود يومية.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">نسبة 3% عند البيع فقط:</strong> تحويل نسبة 3% من قيمة أي قطعة أو سيارة يتم بيعها بنجاح عبر المنصة.
                  </span>
                </li>
              </ul>
            ) : (
              <ul className="space-y-2 text-slate-300">
                <li className="flex items-start gap-2">
                  <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">إعلان واحد فقط كل 24 ساعة:</strong> لا يمكن للمعلن المفرد إضافة أكثر من إعلان واحد في اليوم الواحد.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">قفل الحذف لمدة 24 ساعة:</strong> عند نشر الإعلان لا يتم حذفه إلا بعد مرور 24 ساعة كاملة منعاً لتكرار الإعلانات.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">النشر مجاني تماماً:</strong> الإعلان مجاني لأي شخص، والدفع بنسبة فوق 1% (1.5%) تكون في ذمتك فقط عند إتمام البيع.
                  </span>
                </li>
              </ul>
            )}
          </div>

          {/* Mandatory Agreement Checkbox */}
          <label className="flex items-start gap-3 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl cursor-pointer">
            <input
              type="checkbox"
              checked={hasAgreed}
              onChange={(e) => setHasAgreed(e.target.checked)}
              className="mt-1 w-5 h-5 text-amber-500 bg-slate-900 border-slate-700 rounded cursor-pointer"
            />
            <span className="text-xs text-slate-200 leading-relaxed">
              <strong className="text-amber-400 block mb-0.5">
                {lang === 'ar' ? 'قرأتُ القَسَمَ أَعْلَاهُ، وَأُقْسِمُ بِاللهِ العَظِيمِ عَلَيْهِ وَأَتَعَهَّدُ بِالِالْتِزَامِ التَّامِّ' : 'I have read the oath, swear upon it, and commit to fulfill it'}
              </strong>
              {lang === 'ar' ? 'أعلم أن هذا القسم أمانة شرعية في ذمتي وأن النسبة مستحقة للمنصة عند تمام البيع.' : 'I understand this is a moral covenant and the fee is due upon sale.'}
            </span>
          </label>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 text-xs text-slate-400 hover:text-white bg-slate-800 rounded-xl cursor-pointer"
            >
              {lang === 'ar' ? 'إلغاء وتراجع' : 'Cancel'}
            </button>

            <button
              type="button"
              disabled={!hasAgreed}
              onClick={() => {
                onConfirmOath();
                onClose();
              }}
              className="flex-1 py-3 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-colors cursor-pointer shadow-lg flex items-center justify-center gap-2"
            >
              <span>{lang === 'ar' ? 'تأكيد القسم والمتابعة للإعلان / المتجر' : 'Confirm Oath & Proceed'}</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
