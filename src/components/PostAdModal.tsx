import React, { useState, useEffect } from 'react';
import { 
  X, 
  Plus, 
  Upload, 
  ShieldCheck, 
  CheckCircle2, 
  Phone, 
  Sparkles, 
  AlertCircle, 
  Calculator,
  Camera,
  Check,
  Scale,
  Clock,
  Lock,
  Car
} from 'lucide-react';
import { ClassifiedAd, MainCategory, SellerType, YardStore } from '../types';

interface PostAdModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
  stores: YardStore[];
  lastIndividualPostTimestamp?: number;
  onAdCreated: (ad: ClassifiedAd) => void;
  onOpenCreateStore: () => void;
}

export const PostAdModal: React.FC<PostAdModalProps> = ({
  isOpen,
  onClose,
  lang,
  stores,
  lastIndividualPostTimestamp,
  onAdCreated,
  onOpenCreateStore
}) => {
  const [sellerType, setSellerType] = useState<SellerType>('individual');
  const [selectedStoreId, setSelectedStoreId] = useState<string>(stores[0]?.id || '');
  const [category, setCategory] = useState<MainCategory>('cars');
  const [titleAr, setTitleAr] = useState('');
  const [price, setPrice] = useState<number | ''>('');
  const [priceType, setPriceType] = useState<'fixed' | 'negotiable' | 'per_weight'>('fixed');
  const [priceUnitAr, setPriceUnitAr] = useState('ر.س');
  const [city, setCity] = useState('الرياض');
  const [district, setDistrict] = useState('');
  const [sellerName, setSellerName] = useState('');
  const [sellerPhone, setSellerPhone] = useState('');
  const [vehicleCompatible, setVehicleCompatible] = useState('');
  const [locationDetails, setLocationDetails] = useState('');
  const [descriptionAr, setDescriptionAr] = useState('');
  
  // Multi-car option for yards
  const [isMultiCar, setIsMultiCar] = useState(false);
  const [multiCarsList, setMultiCarsList] = useState<string[]>(['لاندكروزر 2023 تشليح']);
  const [newCarEntry, setNewCarEntry] = useState('');

  // Mandatory pledges
  const [cleanlinessPledge, setCleanlinessPledge] = useState(false);
  const [oathPledge, setOathPledge] = useState(false);
  const [warrantyDays, setWarrantyDays] = useState(30);
  const [warrantyTerms, setWarrantyTerms] = useState('ضمان تشغيل وفحص لمدة 30 يوماً واسترجاع كامل المبلغ في حال وجود أي عيب');

  // Phone verification OTP step
  const [otpStep, setOtpStep] = useState<'idle' | 'sent' | 'verified'>('idle');
  const [otpCode, setOtpCode] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [formError, setFormError] = useState('');

  // Image uploads preview
  const [uploadedImages, setUploadedImages] = useState<string[]>([
    '/src/assets/images/part_brake_rotor_caliper_1794311278726.jpg'
  ]);

  useEffect(() => {
    if (stores.length > 0 && !stores.some(s => s.id === selectedStoreId)) {
      setSelectedStoreId(stores[0].id);
    }
  }, [stores, selectedStoreId]);

  if (!isOpen) return null;

  // 24-hour limit check for individual sellers
  const now = Date.now();
  const timeSinceLastPost = lastIndividualPostTimestamp ? now - lastIndividualPostTimestamp : 86400000;
  const isIndividualLocked = sellerType === 'individual' && timeSinceLastPost < 86400000;
  const hoursRemaining = Math.max(1, Math.ceil((86400000 - timeSinceLastPost) / (1000 * 60 * 60)));

  // Commission rates: 3% for yards, 1.5% for individuals ("فوق 1 في الميه")
  const commissionRate = sellerType === 'yard_store' ? 0.03 : 0.015;
  const commissionRatePercent = sellerType === 'yard_store' ? '3%' : '1.5%';
  const commissionDue = price && typeof price === 'number' ? (price * commissionRate) : 0;

  const oathText = sellerType === 'yard_store'
    ? 'أُقْسِمُ بِاللهِ العَظِيمِ، أَي شَيْءٍ يَنْبَاعُ أَنْ يَتِمَّ تَحْوِيلُ المَبْلَغِ ٣ فِي المِئَةِ (3%) لِلْمَنَصَّةِ'
    : 'أُقْسِمُ بِاللهِ العَظِيمِ، أَنْ أَصْدُقَ فِي وَصْفِ القِطْعَةِ وَنَظَافَتِهَا، وَأَنْ أَدْفَعَ نِسْبَةَ المَنَصَّةِ (1.5%) أَمَانَةً فِي ذِمَّتِي فَوْرَ إِتْمَامِ البَيْعِ';

  const handleAddMultiCar = () => {
    if (newCarEntry.trim()) {
      setMultiCarsList(prev => [...prev, newCarEntry.trim()]);
      setNewCarEntry('');
    }
  };

  const handleSendOtp = () => {
    if (!sellerPhone || sellerPhone.length < 9) {
      setOtpError(lang === 'ar' ? 'يرجى إدخال رقم جوال صحيح (مثال: 05XXXXXXXX)' : 'Please enter valid phone number');
      return;
    }
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    setGeneratedCode(code);
    setOtpStep('sent');
    setOtpError('');
  };

  const handleVerifyOtp = () => {
    if (otpCode === generatedCode || otpCode === '1234') {
      setOtpStep('verified');
      setOtpError('');
    } else {
      setOtpError(lang === 'ar' ? 'رمز التحقق غير صحيح، حاول مرة أخرى' : 'Invalid code, try again');
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) {
          setUploadedImages(prev => [reader.result as string, ...prev]);
        }
      };
      reader.readAsDataURL(files[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (isIndividualLocked) {
      setFormError(lang === 'ar' ? `نظام الإعلانات الفردية يتيح إعلاناً واحداً فقط كل 24 ساعة. يمكنك النشر بعد ${hoursRemaining} ساعة.` : `1 ad per 24 hours allowed for individuals (${hoursRemaining}h remaining).`);
      return;
    }

    if (!cleanlinessPledge) {
      setFormError(lang === 'ar' ? 'يرجى التعهد بنظافة القطعة وفق شروط المنصة للمتابعة.' : 'Please pledge part cleanliness to proceed.');
      return;
    }

    if (!oathPledge) {
      setFormError(lang === 'ar' ? 'يرجى قراءة وتأكيد القسم الشرعي للمتابعة.' : 'Please accept the mandatory solemn oath.');
      return;
    }

    if (otpStep !== 'verified') {
      setFormError(lang === 'ar' ? 'يرجى إرسال وتأكيد رمز التحقق (OTP) لرقم الجوال قبل نشر الإعلان.' : 'Please verify your phone number via OTP before publishing.');
      return;
    }

    const currentStore = stores.find(s => s.id === selectedStoreId);
    const postTime = Date.now();

    const newAd: ClassifiedAd = {
      id: `ad-${postTime}`,
      titleAr: titleAr || 'قطعة غيار معلنة',
      titleEn: titleAr,
      category,
      sellerType,
      sellerName: sellerType === 'yard_store' ? (currentStore?.nameAr || sellerName) : sellerName,
      sellerPhone,
      phoneVerified: true,
      city,
      district: district || (sellerType === 'yard_store' ? (currentStore?.district || '') : 'المنطقة الصناعية'),
      price: Number(price) || 0,
      priceUnitAr: category === 'scrap_metals' ? priceUnitAr : 'ر.س',
      priceType,
      cleanlinessPledgeAccepted: true,
      warrantyDays: Number(warrantyDays) || 0,
      warrantyTermsAr: warrantyTerms,
      images: uploadedImages.length > 0 ? uploadedImages : ['/src/assets/images/hero_auto_parts_engine_1794311278108.jpg'],
      descriptionAr,
      vehicleCompatible: vehicleCompatible || 'متطابق حسب الفحص ورقم الهيكل',
      locationDetails: locationDetails || 'موقع التركيب محدد بالفحص',
      yardStoreId: sellerType === 'yard_store' ? selectedStoreId : undefined,
      yardStoreName: sellerType === 'yard_store' ? currentStore?.nameAr : undefined,
      viewsCount: 1,
      createdAt: 'الآن',
      postedTimestamp: postTime,
      canDeleteAfterTimestamp: postTime + 86400000, // 24 hours delete lock
      status: 'active',
      commissionRate,
      commissionDueSar: commissionDue,
      oathPledgeAccepted: true,
      oathTextAr: oathText,
      isMultiCarListing: isMultiCar,
      includedCars: isMultiCar ? multiCarsList : undefined
    };

    onAdCreated(newAd);
    setTitleAr('');
    setPrice('');
    setDistrict('');
    setSellerName('');
    setSellerPhone('');
    setVehicleCompatible('');
    setLocationDetails('');
    setDescriptionAr('');
    setCleanlinessPledge(false);
    setOathPledge(false);
    setOtpStep('idle');
    setOtpCode('');
    setGeneratedCode('');
    setFormError('');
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
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
              <span>{lang === 'ar' ? 'إضافة إعلان جديد (النشر مجاني 100%)' : 'Post Free Ad'}</span>
              <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                {lang === 'ar' ? 'بدون رسوم نشر' : 'Zero Posting Fee'}
              </span>
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {lang === 'ar' ? 'النشر مجاني للجميع · نسبة عند البيع فقط مع القسم الصريح' : 'Free posting with binding oath upon sale'}
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 24h Lock Warning for Individuals */}
        {isIndividualLocked && (
          <div className="p-4 bg-rose-500/10 border-b border-rose-500/30 flex items-start gap-3">
            <Lock className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="text-xs text-rose-200">
              <strong className="text-white block font-bold mb-0.5">
                {lang === 'ar' ? 'حد الإعلانات الفردية (إعلان واحد كل 24 ساعة):' : 'Daily 24-Hour Cooldown Active:'}
              </strong>
              <span>
                {lang === 'ar' 
                  ? `لقد قمت بإضافة إعلان فردي مؤخراً. وفق شروط المنصة لا يمكن إضافة أكثر من إعلان واحد كل 24 ساعة. يمكنك النشر بعد ${hoursRemaining} ساعة، أو النشر عبر متجر تشليح معتمد.`
                  : `Individual sellers are limited to 1 ad per 24 hours. Cooldown remaining: ${hoursRemaining} hours.`}
              </span>
            </div>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          
          {/* 1. Seller Type Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-2">
              {lang === 'ar' ? 'نوع المعلن والناشر:' : 'Seller Type:'}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSellerType('individual')}
                className={`p-3 rounded-xl border text-left rtl:text-right transition-colors cursor-pointer text-xs ${
                  sellerType === 'individual' 
                    ? 'bg-amber-500/10 border-amber-500 text-amber-300' 
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-extrabold text-white text-sm">
                    {lang === 'ar' ? '👤 معلن فردي (أفراد)' : '👤 Individual Seller'}
                  </span>
                  <span className="text-[10px] bg-slate-900 px-2 py-0.5 rounded text-amber-400 font-bold">1.5% عمولة</span>
                </div>
                <span className="text-[11px] text-slate-400 block leading-relaxed">
                  {lang === 'ar' ? 'إعلان واحد فقط كل 24 ساعة · الحذف متاح بعد 24 ساعة · النشر مجاني.' : '1 ad / 24h · 24h delete lock · Free posting.'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSellerType('yard_store')}
                className={`p-3 rounded-xl border text-left rtl:text-right transition-colors cursor-pointer text-xs ${
                  sellerType === 'yard_store' 
                    ? 'bg-amber-500/10 border-amber-500 text-amber-300' 
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-extrabold text-white text-sm">
                    {lang === 'ar' ? '🏬 متجر تشليح معتمد' : '🏬 Yard Store'}
                  </span>
                  <span className="text-[10px] bg-slate-900 px-2 py-0.5 rounded text-amber-400 font-bold">3% عمولة</span>
                </div>
                <span className="text-[11px] text-slate-400 block leading-relaxed">
                  {lang === 'ar' ? 'اشتراك مجاني 100% · إعلان أكثر من سيارة تشليح · قسم 3% عند البيع.' : 'Free subscription · Multi-car listings · 3% fee upon sale.'}
                </span>
              </button>
            </div>

            {sellerType === 'yard_store' && (
              <div className="mt-3 p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between">
                <div className="flex-1">
                  <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                    {lang === 'ar' ? 'اختر متجر التشليح الخاص بك:' : 'Select Your Store:'}
                  </label>
                  <select
                    value={selectedStoreId}
                    onChange={(e) => setSelectedStoreId(e.target.value)}
                    className="w-full h-10 bg-slate-900 border border-slate-700 rounded-lg px-3 text-xs sm:text-sm text-white leading-normal focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    {stores.map(st => (
                      <option key={st.id} value={st.id}>{st.nameAr} - {st.city} (عمولة 3%)</option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={onOpenCreateStore}
                  className="px-3 py-1.5 text-xs font-bold text-amber-400 hover:underline cursor-pointer mr-2 rtl:mr-2 rtl:ml-0 ltr:ml-2 shrink-0"
                >
                  {lang === 'ar' ? '+ متجر جديد' : '+ New Store'}
                </button>
              </div>
            )}
          </div>

          {/* Solemn Oath Section (Required by User) */}
          <div className="p-4 bg-gradient-to-b from-slate-950 to-slate-900 border-2 border-amber-500 rounded-xl space-y-3">
            <div className={`flex items-center gap-2 text-amber-500 font-bold text-xs ${lang === 'en' ? 'uppercase tracking-wider' : ''}`}>
              <Scale className="w-4 h-4" />
              <span>{lang === 'ar' ? 'صفحة وقسم أمانة البيع والعمولة' : 'Mandatory Solemn Oath'}</span>
            </div>

            <p className="text-sm sm:text-base font-bold text-white text-center leading-relaxed font-serif py-1">
              "{oathText}"
            </p>

            <label className="flex items-start gap-2.5 pt-2 border-t border-slate-800 cursor-pointer text-xs">
              <input
                type="checkbox"
                required
                checked={oathPledge}
                onChange={(e) => setOathPledge(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-amber-500 bg-slate-900 border-slate-700 rounded cursor-pointer"
              />
              <span className="text-slate-200">
                <strong className="text-amber-400 block">
                  {lang === 'ar' 
                    ? `قرأت القسم وأقسمت بالله العظيم وأتعهد بتحويل نسبة الـ (${commissionRatePercent}) فور إتمام البيع`
                    : `I swear upon this solemn oath and commit to pay the ${commissionRatePercent} fee upon sale`}
                </strong>
                {lang === 'ar' ? 'العهد أمانة شرعية في ذمة البائع والمعلن، والنشر مجاني للجميع.' : 'A moral and ethical commitment.'}
              </span>
            </label>
          </div>

          {/* 2. Category Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-2">
              {lang === 'ar' ? 'قسم ونوع قطع الغيار المعلنة:' : 'Classified Category:'}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setCategory('cars')}
                className={`p-2.5 rounded-lg border text-center transition-colors cursor-pointer font-bold ${
                  category === 'cars' ? 'bg-amber-500 text-slate-950 border-amber-500' : 'bg-slate-950 text-slate-300 border-slate-800'
                }`}
              >
                🚗 سيارات وتشاليح
              </button>

              <button
                type="button"
                onClick={() => setCategory('trucks')}
                className={`p-2.5 rounded-lg border text-center transition-colors cursor-pointer font-bold ${
                  category === 'trucks' ? 'bg-amber-500 text-slate-950 border-amber-500' : 'bg-slate-950 text-slate-300 border-slate-800'
                }`}
              >
                🚛 تريلات وشاحنات ديزل
              </button>

              <button
                type="button"
                onClick={() => setCategory('heavy_machinery')}
                className={`p-2.5 rounded-lg border text-center transition-colors cursor-pointer font-bold ${
                  category === 'heavy_machinery' ? 'bg-amber-500 text-slate-950 border-amber-500' : 'bg-slate-950 text-slate-300 border-slate-800'
                }`}
              >
                🚜 شيولات ومعدات ثقيلة
              </button>

              <button
                type="button"
                onClick={() => setCategory('scrap_metals')}
                className={`p-2.5 rounded-lg border text-center transition-colors cursor-pointer font-bold ${
                  category === 'scrap_metals' ? 'bg-amber-500 text-slate-950 border-amber-500' : 'bg-slate-950 text-slate-300 border-slate-800'
                }`}
              >
                ♻️ سكراب وحديد ونحاس
              </button>
            </div>
          </div>

          {/* Multi-car feature for Yards */}
          {sellerType === 'yard_store' && (
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isMultiCar}
                  onChange={(e) => setIsMultiCar(e.target.checked)}
                  className="w-4 h-4 text-amber-500 bg-slate-900 border-slate-700 rounded"
                />
                <span className="text-xs font-bold text-white">
                  {lang === 'ar' ? 'هذا الإعلان يشمل أكثر من سيارة تشليح كاملة للقطع' : 'This ad includes multiple dismantling donor vehicles'}
                </span>
              </label>

              {isMultiCar && (
                <div className="space-y-2 pt-1 border-t border-slate-800">
                  <div className="flex flex-wrap gap-1.5">
                    {multiCarsList.map((car, idx) => (
                      <span key={idx} className="text-xs bg-slate-900 border border-slate-700 text-amber-400 px-2.5 py-1 rounded-md">
                        🚗 {car}
                      </span>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newCarEntry}
                      onChange={(e) => setNewCarEntry(e.target.value)}
                      placeholder="أضف سيارة أخرى (مثال: كامري 2022 صدمة جانبية)"
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={handleAddMultiCar}
                      className="px-3 py-1.5 text-xs font-bold bg-amber-500 text-slate-950 rounded-lg"
                    >
                      + إضافة
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. Mandatory Condition & Warranty Pledges */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
              <ShieldCheck className="w-4 h-4" />
              <span>{lang === 'ar' ? 'تعهد النظافة وتحديد مدة الضمان الصريح' : 'Quality & Cleanliness Pledges'}</span>
            </div>

            {/* Cleanliness Checkbox */}
            <label className="flex items-start gap-2.5 cursor-pointer text-xs">
              <input
                type="checkbox"
                required
                checked={cleanlinessPledge}
                onChange={(e) => setCleanlinessPledge(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-amber-500 bg-slate-900 border-slate-700 rounded focus:ring-0 cursor-pointer"
              />
              <span className="text-slate-200">
                <strong className="text-white block">{lang === 'ar' ? 'أتعهد بأن القطعة نظيفة ومفحوصة وخالية من العيوب الخفية' : 'I certify the part is clean, tested, and free from hidden defects'}</strong>
                {lang === 'ar' ? 'تتحمل المسؤولية الكاملة في حال عدم مطابقة حالة القطعة لما تم وصفه بالإعلان.' : 'You assume full responsibility if part condition does not match description.'}
              </span>
            </label>

            {/* Warranty Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {lang === 'ar' ? 'مدة الضمان الصريح للمشتري:' : 'Testing Warranty Duration:'}
                </label>
                <select
                  value={warrantyDays}
                  onChange={(e) => setWarrantyDays(Number(e.target.value))}
                  className="w-full h-10 bg-slate-900 border border-slate-700 rounded-lg px-3 text-xs sm:text-sm text-white leading-normal focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  <option value={7}>7 أيام (فحص تشغيل)</option>
                  <option value={15}>15 يوماً (تجربة)</option>
                  <option value={30}>30 يوماً (ضمان تشليح معتمد)</option>
                  <option value={60}>60 يوماً (شاحنات ومعدات ثقيلة)</option>
                  <option value={0}>بدون ضمان (خاص بحديد وسكراب المعادن)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {lang === 'ar' ? 'شروط الضمان المكتوبة للمشتري:' : 'Warranty Terms:'}
                </label>
                <input
                  type="text"
                  value={warrantyTerms}
                  onChange={(e) => setWarrantyTerms(e.target.value)}
                  placeholder="استرجاع كامل المبلغ في حال وجود أي عيب"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          {/* 4. Title & Price */}
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                {lang === 'ar' ? 'عنوان الإعلان الواضح بالتفصيل *' : 'Ad Title *'}
              </label>
              <input
                type="text"
                required
                value={titleAr}
                onChange={(e) => setTitleAr(e.target.value)}
                placeholder={lang === 'ar' ? 'مثال: صوفة مكينة خلفية فورد راكبة خلف المكينة جهة القير، أو طرمبة ديزل أكتروس...' : 'e.g. Ford rear main oil seal behind engine block near transmission...'}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {lang === 'ar' ? 'السيارات أو المعدات المتوافقة معها' : 'Compatible Vehicles'}
                </label>
                <input
                  type="text"
                  value={vehicleCompatible}
                  onChange={(e) => setVehicleCompatible(e.target.value)}
                  placeholder="فورد فكتوريا، أكتروس MP4، كوماتسو 470..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {lang === 'ar' ? 'مكان تركيب القطعة بالتحديد (اختياري مهم)' : 'Exact Mounting Location'}
                </label>
                <input
                  type="text"
                  value={locationDetails}
                  onChange={(e) => setLocationDetails(e.target.value)}
                  placeholder="مثال: راكبة خلف المكينة من جهة القير"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Price & Unit */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {lang === 'ar' ? 'السعر المطلوب *' : 'Price *'}
                </label>
                <input
                  type="number"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="مثال: 450"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {lang === 'ar' ? 'وحدة السعر' : 'Unit'}
                </label>
                <select
                  value={priceUnitAr}
                  onChange={(e) => setPriceUnitAr(e.target.value)}
                  className="w-full h-10 bg-slate-950 border border-slate-700 rounded-lg px-3 text-xs sm:text-sm text-white leading-normal focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  <option value="ر.س">ريال سعودي (قطعة)</option>
                  <option value="ر.س / طن">ر.س / طن (سكراب حديد)</option>
                  <option value="ر.س / كجم">ر.س / كجم (سكراب نحاس/ألمنيوم)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {lang === 'ar' ? 'طبيعة السعر' : 'Pricing Type'}
                </label>
                <select
                  value={priceType}
                  onChange={(e) => setPriceType(e.target.value as any)}
                  className="w-full h-10 bg-slate-950 border border-slate-700 rounded-lg px-3 text-xs sm:text-sm text-white leading-normal focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  <option value="fixed">سعر نهائي ثابت</option>
                  <option value="negotiable">قابل للتفاوض البسيط</option>
                  <option value="per_weight">حسب وزن الميزان</option>
                </select>
              </div>
            </div>

            {/* Commission calculation card */}
            {price && (
              <div className="p-3 bg-slate-950 border border-amber-500/30 rounded-lg flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-amber-500" />
                  <span className="text-slate-300">
                    {lang === 'ar' ? `نسبة المنصة المستحقة (${commissionRatePercent} فقط عند البيع):` : `Platform fee (${commissionRatePercent} upon sale):`}
                  </span>
                </div>
                <span className="font-mono text-amber-400 font-extrabold text-sm tabular-nums">
                  {commissionDue.toFixed(2)} ر.س
                </span>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                {lang === 'ar' ? 'وصف القطعة وملاحظات الفحص *' : 'Detailed Description *'}
              </label>
              <textarea
                rows={3}
                required
                value={descriptionAr}
                onChange={(e) => setDescriptionAr(e.target.value)}
                placeholder="اذكر حالة القطعة، سبب الفك، مدة الاستخدام، وطريقة الاستلام والشحن..."
                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-amber-500 leading-relaxed"
              />
            </div>
          </div>

          {/* 5. Photo Uploads */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
              {lang === 'ar' ? 'صور حقيقية للقطعة أو سيارة التشليح:' : 'Photos:'}
            </label>
            <div className="flex flex-wrap gap-3 items-center">
              {uploadedImages.map((img, idx) => (
                <div key={idx} className="relative w-20 h-20 rounded-lg overflow-hidden border border-slate-700 bg-slate-950">
                  <img src={img} alt="Part" className="w-full h-full object-cover" />
                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={() => setUploadedImages(prev => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 bg-slate-950/80 text-white rounded p-0.5 text-xs"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}

              <label className="w-20 h-20 rounded-lg border-2 border-dashed border-slate-700 hover:border-amber-500 flex flex-col items-center justify-center text-slate-400 hover:text-white cursor-pointer transition-colors bg-slate-950">
                <Camera className="w-5 h-5 mb-1" />
                <span className="text-[10px]">{lang === 'ar' ? '+ صورة' : '+ Photo'}</span>
                <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
              </label>
            </div>
          </div>

          {/* 6. Phone Number & OTP Verification */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Phone className="w-4 h-4 text-amber-500" />
              <span>{lang === 'ar' ? 'التحقق من رقم الجوال والتواصل المباشر (إلزامي)' : 'Phone & OTP Verification'}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {lang === 'ar' ? 'اسم المعلن / المسؤول:' : 'Contact Name:'}
                </label>
                <input
                  type="text"
                  required
                  value={sellerName}
                  onChange={(e) => setSellerName(e.target.value)}
                  placeholder="محمد العتيبي"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {lang === 'ar' ? 'المدينة:' : 'City:'}
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-10 bg-slate-900 border border-slate-700 rounded-lg px-3 text-xs sm:text-sm text-white leading-normal focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  <option value="الرياض">الرياض (تشاليح الحائر / السلي)</option>
                  <option value="جدة">جدة (تشاليح بريمان)</option>
                  <option value="الدمام">الدمام (سكراب سيهات)</option>
                  <option value="القصيم">القصيم / بريدة</option>
                  <option value="المدينة المنورة">المدينة المنورة</option>
                  <option value="مكة المكرمة">مكة المكرمة</option>
                  <option value="خميس مشيط">خميس مشيط وأبها</option>
                </select>
              </div>
            </div>

            {/* Phone & OTP Form */}
            <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-end">
              <div className="flex-1 w-full">
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {lang === 'ar' ? 'رقم الجوال لتلقي الاتصالات والواتساب *' : 'Mobile Phone *'}
                </label>
                <input
                  type="tel"
                  required
                  value={sellerPhone}
                  onChange={(e) => setSellerPhone(e.target.value)}
                  disabled={otpStep === 'verified'}
                  placeholder="05XXXXXXXX"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                />
              </div>

              {otpStep === 'idle' && (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  className="w-full sm:w-auto px-4 py-2 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  {lang === 'ar' ? 'إرسال رمز التحقق OTP' : 'Send OTP'}
                </button>
              )}

              {otpStep === 'sent' && (
                <div className="flex gap-2 w-full sm:w-auto">
                  <input
                    type="text"
                    maxLength={4}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="رمز 4 أرقام"
                    dir="ltr"
                    className="w-24 h-10 bg-slate-900 border border-amber-500 text-center text-xs text-white font-mono tracking-widest rounded-lg px-2"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    className="px-3 py-2 text-xs font-bold bg-amber-500 text-slate-950 rounded-lg cursor-pointer hover:bg-amber-400"
                  >
                    {lang === 'ar' ? 'تأكيد' : 'Verify'}
                  </button>
                </div>
              )}

              {otpStep === 'verified' && (
                <div className="px-3 py-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0">
                  <Check className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'تم توثيق الرقم بنجاح' : 'Phone Verified'}</span>
                </div>
              )}
            </div>

            {otpStep === 'sent' && generatedCode && (
              <p className="text-[11px] text-amber-400">
                {lang === 'ar' ? `رمز التحقق التجريبي هو: ${generatedCode}` : `Demo OTP code is: ${generatedCode}`}
              </p>
            )}

            {otpError && (
              <p className="text-[11px] text-rose-400">{otpError}</p>
            )}
          </div>

          {/* 24-Hour Delete Lock Notice */}
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center gap-2 text-xs text-slate-400">
            <Clock className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              {lang === 'ar' 
                ? 'تنبيه نظام النزاهة: لن يتاح حذف هذا الإعلان إلا بعد مرور 24 ساعة كاملة من نشره منعاً للتلاعب وتكرار الإعلانات.' 
                : 'Notice: This ad cannot be deleted until 24 hours have elapsed after posting.'}
            </span>
          </div>

          {formError && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/40 rounded-xl flex items-center gap-2 text-xs text-rose-300 font-semibold">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isIndividualLocked}
              className="w-full py-3.5 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-colors cursor-pointer shadow-lg flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{lang === 'ar' ? 'تأكيد القسم ونشر الإعلان مجاناً' : 'Publish Ad Free'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
