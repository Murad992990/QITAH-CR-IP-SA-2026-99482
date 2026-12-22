import React, { useState } from 'react';
import { 
  X, 
  Building2, 
  CheckCircle2, 
  ShieldCheck, 
  MapPin, 
  Phone, 
  Sparkles, 
  Wrench, 
  Truck, 
  Car,
  Recycle,
  Plus,
  Scale,
  Trash2,
  AlertCircle,
  Clock
} from 'lucide-react';
import { MainCategory, YardStore } from '../types';
import { evaluateStoreOpenStatus } from '../lib/storeHours';

interface CreateStoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
  onStoreCreated: (store: YardStore) => void;
}

export const CreateStoreModal: React.FC<CreateStoreModalProps> = ({
  isOpen,
  onClose,
  lang,
  onStoreCreated
}) => {
  const [nameAr, setNameAr] = useState('');
  const [category, setCategory] = useState<MainCategory>('cars');
  const [city, setCity] = useState('الرياض');
  const [district, setDistrict] = useState('تشاليح الحائر الكبرى');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [specialtiesText, setSpecialtiesText] = useState('');
  const [descriptionAr, setDescriptionAr] = useState('');
  
  // Multi-car listings inside the store
  const [carsList, setCarsList] = useState<string[]>([
    'تويوتا لاندكروزر LC300 (2023) - صدمة خلفية للقطع',
    'تويوتا كامري قراندي (2022) - متوفر مكينة وقير وبدي'
  ]);
  const [newCarInput, setNewCarInput] = useState('');

  // Working hours configuration
  const [openHour, setOpenHour] = useState(8);
  const [closeHour, setCloseHour] = useState(21);
  const [openOnFriday, setOpenOnFriday] = useState(false);

  // Solemn 3% oath pledge state
  const [oathAccepted, setOathAccepted] = useState(false);
  const [formError, setFormError] = useState('');

  if (!isOpen) return null;

  const categoryLabels: Record<MainCategory, string> = {
    cars: 'سيارات سيدان ودفع رباعي',
    trucks: 'تريلات وشاحنات ومحركات ديزل',
    heavy_machinery: 'شيولات ومعدات ثقيلة وهيدروليك',
    scrap_metals: 'حديد سكراب ونحاس ومعادن'
  };

  const handleAddCar = () => {
    if (newCarInput.trim()) {
      setCarsList(prev => [...prev, newCarInput.trim()]);
      setNewCarInput('');
    }
  };

  const handleRemoveCar = (index: number) => {
    setCarsList(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!oathAccepted) {
      setFormError(lang === 'ar' ? 'يرجى قراءة وتأكيد القسم الشرعي بنسبة 3% للمتابعة.' : 'Please accept the 3% solemn oath to proceed.');
      return;
    }

    const specialties = specialtiesText
      ? specialtiesText.split(',').map(s => s.trim()).filter(Boolean)
      : ['قطع أصلية مفحوصة', 'ضمان استرجاع', 'شحن سريع'];

    const daysOpen = openOnFriday ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4, 6];
    const formatH = (h: number) => `${h % 12 === 0 ? 12 : h % 12}:00 ${h >= 12 ? 'م' : 'ص'}`;
    const workingHours = {
      openHour,
      openMinute: 0,
      closeHour,
      closeMinute: 0,
      daysOpen,
      labelAr:
        openHour === closeHour
          ? 'مفتوح 24 ساعة (طوال الأسبوع)'
          : `${openOnFriday ? 'يومياً' : 'السبت - الخميس'}: ${formatH(openHour)} - ${formatH(closeHour)}`,
    };

    const draftStore: YardStore = {
      id: `store-${Date.now()}`,
      nameAr: nameAr || 'متجر تشليح معتمد',
      nameEn: nameAr,
      category,
      categoryLabelAr: categoryLabels[category],
      city,
      district,
      licenseNumber: licenseNumber || `CR-${Math.floor(100000000 + Math.random() * 900000000)}`,
      ownerName: ownerName || 'صاحب المتجر',
      phone: phone || '05XXXXXXXX',
      whatsapp: whatsapp || phone.replace(/^0/, '966'),
      verified: true,
      rating: 5.0,
      reviewsCount: 1,
      averageRating: 5.0,
      ratingCount: 1,
      totalListings: carsList.length > 0 ? carsList.length : 1,
      specialties,
      descriptionAr: descriptionAr || 'متجر تشليح وسكراب معتمد ومسجل بالمنصة لتوفير قطع الغيار النظيفة والمضمونة.',
      createdAt: new Date().toISOString().split('T')[0],
      freeSubscription: true,
      commissionRate: 0.03,
      oathPledgeAccepted: true,
      availableCarsForParts: carsList,
      workingHours,
    };

    const statusEval = evaluateStoreOpenStatus(draftStore);
    const newStore: YardStore = {
      ...draftStore,
      isOpen: statusEval.isOpen,
      ratingDistribution: { 5: 1, 4: 0, 3: 0, 2: 0, 1: 0 },
    };

    onStoreCreated(newStore);
    setNameAr('');
    setLicenseNumber('');
    setOwnerName('');
    setPhone('');
    setWhatsapp('');
    setSpecialtiesText('');
    setDescriptionAr('');
    setOathAccepted(false);
    setFormError('');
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
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                <span>{lang === 'ar' ? 'إنشاء متجر تشليح وسكراب معتمد' : 'Open Certified Yard Store'}</span>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {lang === 'ar' ? 'اشتراك مجاني 100%' : '100% Free Subscription'}
                </span>
              </h2>
              <span className="text-[11px] text-slate-400">
                {lang === 'ar' ? 'أعلن عن عدة سيارات ومعدات تشليح معاً، والعمولة 3% فقط عند البيع' : 'List multiple vehicles for parts with 3% fee upon sale'}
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          
          {/* Solemn Oath Section (Mandatory 3% pledge) */}
          <div className="p-4 bg-gradient-to-b from-slate-950 to-slate-900 border-2 border-amber-500 rounded-xl space-y-3">
            <div className={`flex items-center gap-2 text-amber-500 font-bold text-xs ${lang === 'en' ? 'uppercase tracking-wider' : ''}`}>
              <Scale className="w-4 h-4" />
              <span>{lang === 'ar' ? 'قسم صاحب التشليح الإلزامي' : 'Mandatory Yard Owner Oath'}</span>
            </div>

            <p className="text-base sm:text-lg font-bold text-white text-center leading-relaxed font-serif py-1">
              "أُقْسِمُ بِاللهِ العَظِيمِ، أَي شَيْءٍ يَنْبَاعُ أَنْ يَتِمَّ تَحْوِيلُ المَبْلَغِ <span className="text-amber-400 underline font-black">٣ فِي المِئَةِ (3%)</span> لِلْمَنَصَّةِ"
            </p>

            <label className="flex items-start gap-2.5 pt-2 border-t border-slate-800 cursor-pointer text-xs">
              <input
                type="checkbox"
                required
                checked={oathAccepted}
                onChange={(e) => setOathAccepted(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-amber-500 bg-slate-900 border-slate-700 rounded cursor-pointer"
              />
              <span className="text-slate-200">
                <strong className="text-amber-400 block">{lang === 'ar' ? 'قرأت القسم وأقسمت بالله العظيم وأتعهد بتحويل نسبة الـ 3% عند بيع أي قطعة' : 'I solemnly swear upon this oath and pledge the 3% fee upon sale'}</strong>
                {lang === 'ar' ? 'أعلم أن رسوم الاشتراك مجانية، وأن النسبة في ذمتي أمانة عند إتمام البيع واستلام الثمن.' : 'Subscription is 100% free; the 3% is payable upon sale.'}
              </span>
            </label>
          </div>

          {/* Store Info */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              {lang === 'ar' ? 'اسم متجر التشليح أو المؤسسة *' : 'Store / Yard Trade Name *'}
            </label>
            <input
              type="text"
              required
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              placeholder="مثال: تشليح الخليج لتريلات الديزل، أو ساحة الوفاء للسيارات والسكراب..."
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Multi-Car Listings Feature */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-white block">
                  {lang === 'ar' ? 'السيارات المتوفرة للتشليح والقطع في متجرك (إعلان أكثر من سيارة):' : 'Vehicles Available for Dismantling (Multi-Car Listing):'}
                </span>
                <span className="text-[11px] text-slate-400">
                  {lang === 'ar' ? 'يمكنك إدراج عدة سيارات أو شاحنات متوفرة في ساحتك لطلب قطعها' : 'List all donor vehicles in your yard'}
                </span>
              </div>
              <span className="text-xs font-mono font-bold text-amber-400">{carsList.length} سيارات</span>
            </div>

            {/* Existing cars list */}
            <div className="space-y-1.5">
              {carsList.map((car, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 bg-slate-900 rounded-lg text-xs border border-slate-800">
                  <span className="text-slate-200">🚗 {car}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveCar(idx)}
                    className="text-slate-500 hover:text-rose-400 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Add Car Input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={newCarInput}
                onChange={(e) => setNewCarInput(e.target.value)}
                placeholder="أضف سيارة تشليح أخرى (مثال: فورد فكتوريا 2011 أو أكتروس 2019...)"
                className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCar();
                  }
                }}
              />
              <button
                type="button"
                onClick={handleAddCar}
                className="px-3 py-1.5 text-xs font-bold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 cursor-pointer shrink-0"
              >
                + إضافة سيارة
              </button>
            </div>
          </div>

          {/* Specialization */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
              {lang === 'ar' ? 'التخصص الرئيسي للمتجر والساحة *' : 'Primary Specialization *'}
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setCategory('cars')}
                className={`p-2.5 rounded-lg border text-left rtl:text-right transition-colors cursor-pointer ${
                  category === 'cars' ? 'bg-amber-500/10 border-amber-500 text-amber-300 font-bold' : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <Car className="w-3.5 h-3.5 mb-1 text-amber-500" />
                <span>سيارات ركاب ودفع رباعي</span>
              </button>

              <button
                type="button"
                onClick={() => setCategory('trucks')}
                className={`p-2.5 rounded-lg border text-left rtl:text-right transition-colors cursor-pointer ${
                  category === 'trucks' ? 'bg-amber-500/10 border-amber-500 text-amber-300 font-bold' : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <Truck className="w-3.5 h-3.5 mb-1 text-amber-500" />
                <span>تريلات وشاحنات ومحركات ديزل</span>
              </button>

              <button
                type="button"
                onClick={() => setCategory('heavy_machinery')}
                className={`p-2.5 rounded-lg border text-left rtl:text-right transition-colors cursor-pointer ${
                  category === 'heavy_machinery' ? 'bg-amber-500/10 border-amber-500 text-amber-300 font-bold' : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <Wrench className="w-3.5 h-3.5 mb-1 text-amber-500" />
                <span>شيولات ومعدات ثقيلة وبوكلينات</span>
              </button>

              <button
                type="button"
                onClick={() => setCategory('scrap_metals')}
                className={`p-2.5 rounded-lg border text-left rtl:text-right transition-colors cursor-pointer ${
                  category === 'scrap_metals' ? 'bg-amber-500/10 border-amber-500 text-amber-300 font-bold' : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                <Recycle className="w-3.5 h-3.5 mb-1 text-amber-500" />
                <span>سكراب وحديد ونحاس وتدوير</span>
              </button>
            </div>
          </div>

          {/* Location & License */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                {lang === 'ar' ? 'المدينة *' : 'City *'}
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full h-10 bg-slate-950 border border-slate-700 rounded-lg px-3 text-xs sm:text-sm text-white leading-normal focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                <option value="الرياض">الرياض (الحائر / السلي / النظيم)</option>
                <option value="جدة">جدة (بريمان / عسفان / القوزين)</option>
                <option value="الدمام">الدمام (سيهات / طريق الميناء)</option>
                <option value="القصيم">القصيم (بريدة / عنيزة)</option>
                <option value="حائل">حائل</option>
                <option value="المدينة المنورة">المدينة المنورة</option>
                <option value="خميس مشيط">خميس مشيط والجنوب</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                {lang === 'ar' ? 'الحي أو اسم ساحة التشليح بالتحديد' : 'District / Yard Area'}
              </label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="تشاليح الحائر - بوابة 2، شارع 15"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                {lang === 'ar' ? 'اسم صاحب المتجر / المسؤول' : 'Owner / Manager'}
              </label>
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="أبو سعود"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                {lang === 'ar' ? 'رقم السجل التجاري أو رخصة التشليح' : 'CR / License'}
              </label>
              <input
                type="text"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="CR-1010XXXXXX"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                {lang === 'ar' ? 'رقم الجوال والواتساب *' : 'Phone / WhatsApp *'}
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setWhatsapp(e.target.value.replace(/^0/, '966'));
                }}
                placeholder="05XXXXXXXX"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono"
              />
            </div>
          </div>

          {/* Working Hours Configuration */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
              <Clock className="w-4 h-4" />
              <span>{lang === 'ar' ? 'أوقات العمل اليومية (لتحديد حالة المتجر مفتوح / مغلق تلقائياً)' : 'Working Hours (Auto Open/Closed Status)'}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  {lang === 'ar' ? 'وقت الفتح' : 'Opens At'}
                </label>
                <select
                  value={openHour}
                  onChange={(e) => setOpenHour(Number(e.target.value))}
                  className="w-full h-9 bg-slate-900 border border-slate-700 rounded-lg px-2.5 text-xs text-white"
                >
                  {[0, 6, 7, 8, 9, 10].map((h) => (
                    <option key={h} value={h}>
                      {h === 0 ? '24 ساعة (00:00)' : `${h}:00 صباحاً`}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  {lang === 'ar' ? 'وقت الإغلاق' : 'Closes At'}
                </label>
                <select
                  value={closeHour}
                  onChange={(e) => setCloseHour(Number(e.target.value))}
                  className="w-full h-9 bg-slate-900 border border-slate-700 rounded-lg px-2.5 text-xs text-white"
                >
                  {[0, 17, 18, 19, 20, 21, 22, 23].map((h) => (
                    <option key={h} value={h}>
                      {h === 0 ? '24 ساعة (00:00)' : `${h > 12 ? h - 12 : h}:00 مساءً`}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 h-9 px-3 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={openOnFriday}
                  onChange={(e) => setOpenOnFriday(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 rounded"
                />
                <span>{lang === 'ar' ? 'مفتوح يوم الجمعة' : 'Open Fridays'}</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              {lang === 'ar' ? 'نبذة عن المتجر وضمان الفحص' : 'Store Bio'}
            </label>
            <textarea
              rows={2}
              value={descriptionAr}
              onChange={(e) => setDescriptionAr(e.target.value)}
              placeholder="نوفر جميع قطع الشاحنات والسيارات والمعدات مع فحص كمبرشن وضمان استرجاع..."
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-white leading-relaxed"
            />
          </div>

          {formError && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/40 rounded-xl flex items-center gap-2 text-xs text-rose-300 font-semibold">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-3.5 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl transition-colors cursor-pointer shadow-lg flex items-center justify-center gap-2"
            >
              <Building2 className="w-4 h-4" />
              <span>{lang === 'ar' ? 'تأكيد القسم وافتتاح المتجر مجاناً (3% عند البيع)' : 'Confirm Oath & Open Store (3% on Sale)'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
