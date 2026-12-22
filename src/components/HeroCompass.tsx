import React, { useState } from 'react';
import { 
  Compass, 
  Search, 
  FileCode, 
  Wrench, 
  CheckCircle2, 
  Sparkles, 
  ArrowRight, 
  ShieldCheck, 
  Cpu, 
  Car,
  ChevronDown,
  RotateCcw,
  Box
} from 'lucide-react';
import { CAR_MAKES, YEARS_LIST, SAMPLE_VINS, HERO_IMAGE, COMMON_SYMPTOMS } from '../data/partsData';
import { VinDecodedData } from '../types';
import { PartAssemblyId } from './Parts3DStudio';

interface HeroCompassProps {
  lang: 'ar' | 'en';
  selectedMake: string;
  selectedModel: string;
  selectedYear: string;
  selectedCategory: string;
  onFilterChange: (filters: { make?: string; model?: string; year?: string; category?: string; query?: string }) => void;
  onVinSelect: (vinData: VinDecodedData) => void;
  onOpenDispatch: () => void;
  onOpen3DStudio?: (assemblyId?: PartAssemblyId) => void;
}

export const HeroCompass: React.FC<HeroCompassProps> = ({
  lang,
  selectedMake,
  selectedModel,
  selectedYear,
  selectedCategory,
  onFilterChange,
  onVinSelect,
  onOpenDispatch,
  onOpen3DStudio
}) => {
  const [activeTab, setActiveTab] = useState<'vehicle' | 'vin' | 'diagnose'>('vehicle');
  const [vinInput, setVinInput] = useState('');
  const [decodedVin, setDecodedVin] = useState<VinDecodedData | null>(null);
  const [vinError, setVinError] = useState('');
  const [symptomText, setSymptomText] = useState('');
  const [diagnosedResult, setDiagnosedResult] = useState<typeof COMMON_SYMPTOMS[0] | null>(null);

  // Available models based on current selected make
  const currentMakeObj = CAR_MAKES.find(m => m.id === selectedMake || m.nameEn.toLowerCase() === selectedMake.toLowerCase());
  const availableModels = currentMakeObj ? currentMakeObj.models : [];

  const handleVinSearch = (vinString?: string) => {
    const targetVin = (vinString || vinInput).trim().toUpperCase();
    if (!targetVin) return;

    if (SAMPLE_VINS[targetVin]) {
      setDecodedVin(SAMPLE_VINS[targetVin]);
      setVinError('');
      onVinSelect(SAMPLE_VINS[targetVin]);
    } else {
      // Simulate decoding any 17-character VIN
      if (targetVin.length === 17) {
        const simulated: VinDecodedData = {
          vin: targetVin,
          make: targetVin.startsWith('J') ? 'Toyota' : targetVin.startsWith('1') ? 'Ford' : 'Nissan',
          model: 'مطابق لرقم الهيكل',
          year: 2023,
          trim: 'V6 High Output Spec',
          engine: '3.5L Twin-Turbo Direct Injection',
          transmission: 'Automatic Transmission (GCC)',
          drivetrain: 'All-Wheel Drive (AWD/4WD)',
          regionalSpec: 'مواصفات الشرق الأوسط والخليج',
          assemblyPlant: 'Authorized Manufacturer Facility'
        };
        setDecodedVin(simulated);
        setVinError('');
        onVinSelect(simulated);
      } else {
        setVinError(lang === 'ar' ? 'يرجى إدخال رقم هيكل صحيح مكون من 17 حرفاً ورقم' : 'Please enter a valid 17-character VIN');
      }
    }
  };

  const handleSymptomSelect = (symptom: typeof COMMON_SYMPTOMS[0]) => {
    setDiagnosedResult(symptom);
    setSymptomText(lang === 'ar' ? symptom.symptomAr : symptom.symptomEn);
    onFilterChange({ category: symptom.recommendedCategory });
  };

  const handleResetFilters = () => {
    onFilterChange({ make: 'all', model: 'all', year: 'all', category: 'all', query: '' });
    setDecodedVin(null);
    setDiagnosedResult(null);
  };

  return (
    <div id="hero" className="relative py-6 px-4 sm:px-6 border-b border-white/10 bg-[#0c0d12]">
      <div className="max-w-6xl mx-auto">
        
        {/* Full-Width Monumental Hero Headline Card */}
        <div className="mb-6 bg-[#14161f] border border-white/10 p-6 sm:p-8">
          <div className={`font-mono text-[11px] font-bold text-[#ffb800] mb-3 tracking-wider ${lang === 'en' ? 'uppercase' : ''}`}>
            <span>{lang === 'ar' ? 'بوصلة قطع غيار السيارات والتشاليح' : 'AUTO PARTS COMPASS'}</span>
            <span aria-hidden="true" className="text-slate-600 mx-2">·</span>
            <span className="text-slate-400">{lang === 'ar' ? '350+ تشليح معتمد' : '350+ Certified Yards'}</span>
          </div>

          <h1 className={`text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-[1.08] text-balance ${lang === 'en' ? 'tracking-tight' : ''}`}>
            {lang === 'ar' ? (
              <>
                جد قطعتك النادرة <span className="text-[#ffb800]">بضمان الفحص</span> من أكبر شبكة تشاليح ومستودعات
              </>
            ) : (
              <>
                Locate Rare Auto Parts <span className="text-[#ffb800]">Inspected & Guaranteed</span>
              </>
            )}
          </h1>

          <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-4xl leading-relaxed">
            {lang === 'ar' ? (
              'اربط سيارتك مباشرة مع مجمعات التشليح الكبرى (الحائر، بريمان، الدمام) ومستودعات الوكالة. مطابقة دقيقة برقم الهيكل، تقارير فحص بالصور، وضمان تشغيل حقيقي.'
            ) : (
              'Direct connection to major dismantler hubs, salvage yards, and authorized OEM distributors. 100% VIN fitment accuracy and doorstep delivery across Saudi Arabia.'
            )}
          </p>
        </div>

        {/* Split Hero: Interactive Finder on Left, Automotive Visual on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Column 1: Interactive Compass Finder (7 Cols) */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-5">

            {/* Interactive Compass Module Container */}
            <div className="bg-[#14161f] border border-white/10 p-5 h-full">
              
              {/* Tab Selector */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-950 border border-slate-800/80 rounded-lg mb-4 text-xs font-semibold">
                <button
                  onClick={() => setActiveTab('vehicle')}
                  className={`flex-1 min-w-fit py-2 px-3 rounded-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    activeTab === 'vehicle' 
                      ? 'bg-amber-500 text-slate-950 shadow-sm font-bold' 
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Car className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'البحث بموديل السيارة' : 'By Vehicle Model'}</span>
                </button>

                <button
                  onClick={() => setActiveTab('vin')}
                  className={`flex-1 min-w-fit py-2 px-3 rounded-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    activeTab === 'vin' 
                      ? 'bg-amber-500 text-slate-950 shadow-sm font-bold' 
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <FileCode className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'فك رقم الهيكل (VIN)' : 'VIN Decoder'}</span>
                </button>

                <button
                  onClick={() => setActiveTab('diagnose')}
                  className={`flex-1 min-w-fit py-2 px-3 rounded-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    activeTab === 'diagnose' 
                      ? 'bg-amber-500 text-slate-950 shadow-sm font-bold' 
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'مستشار الأعطال' : 'Trouble Diagnostic'}</span>
                </button>
              </div>

              {/* Tab 1: Vehicle Finder Form */}
              {activeTab === 'vehicle' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    
                    {/* Make Dropdown */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                        {lang === 'ar' ? 'الشركة الصانعة' : 'Make'}
                      </label>
                      <div className="relative">
                        <select
                          value={selectedMake}
                          onChange={(e) => onFilterChange({ make: e.target.value, model: 'all' })}
                          className="w-full h-10 bg-slate-950 border border-slate-700 rounded-lg pr-3 pl-8 rtl:pr-3 rtl:pl-8 ltr:pl-3 ltr:pr-8 text-xs sm:text-sm text-white leading-normal focus:outline-none focus:border-amber-500 appearance-none cursor-pointer"
                        >
                          <option value="all">{lang === 'ar' ? 'كل الشركات' : 'All Makes'}</option>
                          {CAR_MAKES.map((m) => (
                            <option key={m.id} value={m.id}>
                              {lang === 'ar' ? m.nameAr : m.nameEn}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute left-2.5 rtl:left-2.5 rtl:right-auto ltr:right-2.5 ltr:left-auto top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* Model Dropdown */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                        {lang === 'ar' ? 'الموديل' : 'Model'}
                      </label>
                      <div className="relative">
                        <select
                          value={selectedModel}
                          onChange={(e) => onFilterChange({ model: e.target.value })}
                          disabled={selectedMake === 'all'}
                          className="w-full h-10 bg-slate-950 border border-slate-700 rounded-lg pr-3 pl-8 rtl:pr-3 rtl:pl-8 ltr:pl-3 ltr:pr-8 text-xs sm:text-sm text-white leading-normal focus:outline-none focus:border-amber-500 appearance-none disabled:opacity-50 cursor-pointer"
                        >
                          <option value="all">{lang === 'ar' ? 'كل الموديلات' : 'All Models'}</option>
                          {availableModels.map((mod) => (
                            <option key={mod} value={mod}>{mod}</option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute left-2.5 rtl:left-2.5 rtl:right-auto ltr:right-2.5 ltr:left-auto top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* Year Dropdown */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                        {lang === 'ar' ? 'سنة الصنع' : 'Year'}
                      </label>
                      <div className="relative">
                        <select
                          value={selectedYear}
                          onChange={(e) => onFilterChange({ year: e.target.value })}
                          className="w-full h-10 bg-slate-950 border border-slate-700 rounded-lg pr-3 pl-8 rtl:pr-3 rtl:pl-8 ltr:pl-3 ltr:pr-8 text-xs sm:text-sm text-white leading-normal focus:outline-none focus:border-amber-500 appearance-none cursor-pointer font-mono"
                        >
                          <option value="all">{lang === 'ar' ? 'الكل' : 'All'}</option>
                          {YEARS_LIST.map((yr) => (
                            <option key={yr} value={yr.toString()}>{yr}</option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute left-2.5 rtl:left-2.5 rtl:right-auto ltr:right-2.5 ltr:left-auto top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* Category Dropdown */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                        {lang === 'ar' ? 'قسم القطعة' : 'Category'}
                      </label>
                      <div className="relative">
                        <select
                          value={selectedCategory}
                          onChange={(e) => onFilterChange({ category: e.target.value })}
                          className="w-full h-10 bg-slate-950 border border-slate-700 rounded-lg pr-3 pl-8 rtl:pr-3 rtl:pl-8 ltr:pl-3 ltr:pr-8 text-xs sm:text-sm text-white leading-normal focus:outline-none focus:border-amber-500 appearance-none cursor-pointer"
                        >
                          <option value="all">{lang === 'ar' ? 'جميع الأقسام' : 'All Categories'}</option>
                          <option value="engine">{lang === 'ar' ? 'محركات وملحقاتها' : 'Engines'}</option>
                          <option value="transmission">{lang === 'ar' ? 'قيرات ودفرنسات' : 'Transmission'}</option>
                          <option value="brakes">{lang === 'ar' ? 'فرامل وهوبات' : 'Brakes'}</option>
                          <option value="suspension">{lang === 'ar' ? 'مساعدات ومقصات' : 'Suspension'}</option>
                          <option value="cooling">{lang === 'ar' ? 'تبريد ومكيف' : 'Cooling / AC'}</option>
                          <option value="electrical">{lang === 'ar' ? 'إنارة وكهرباء وكمبيوترات' : 'Electrical'}</option>
                          <option value="body">{lang === 'ar' ? 'بدي وقطع خارجية' : 'Body Parts'}</option>
                          <option value="heavy_machinery">{lang === 'ar' ? 'شيولات ومعدات ثقيلة' : 'Heavy Machinery'}</option>
                          <option value="scrap_metals">{lang === 'ar' ? 'سكراب وحديد ونحاس' : 'Scrap & Metals'}</option>
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 absolute left-2.5 rtl:left-2.5 rtl:right-auto ltr:right-2.5 ltr:left-auto top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                  </div>

                  {/* Actions Row */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>{lang === 'ar' ? 'تحديث فوري لنتائج الفحص والتوفر' : 'Instant live inventory sync'}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {(selectedMake !== 'all' || selectedModel !== 'all' || selectedYear !== 'all' || selectedCategory !== 'all') && (
                        <button
                          onClick={handleResetFilters}
                          className="flex items-center gap-1 px-3 py-1.5 text-xs text-slate-400 hover:text-white bg-slate-800 rounded-lg transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{lang === 'ar' ? 'إعادة ضبط' : 'Reset'}</span>
                        </button>
                      )}
                      <button
                        onClick={() => {
                          const elem = document.getElementById('catalog');
                          elem?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="px-4 py-2 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'عرض القطع المتوافقة' : 'Show Matching Parts'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: VIN Decoder Form */}
              {activeTab === 'vin' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      {lang === 'ar' ? 'أدخل رقم الهيكل (17 حرف ورقم من الاستمارة أو الزجاج الأمامي)' : 'Enter 17-Character VIN (Vehicle Identification Number)'}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        dir="ltr"
                        value={vinInput}
                        onChange={(e) => {
                          setVinInput(e.target.value.toUpperCase());
                          setVinError('');
                        }}
                        placeholder="e.g. JTMGB01J3P4098231"
                        maxLength={17}
                        className="flex-1 h-11 bg-slate-950 border border-slate-700 rounded-lg px-3.5 text-sm text-white font-mono uppercase tracking-wider leading-normal focus:outline-none focus:border-amber-500"
                      />
                      <button
                        onClick={() => handleVinSearch()}
                        className="px-5 py-2.5 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 font-sans"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'فحص ومطابقة' : 'Decode & Match'}</span>
                      </button>
                    </div>
                    {vinError && (
                      <p className="text-xs text-rose-400 mt-1.5 font-medium">{vinError}</p>
                    )}
                  </div>

                  {/* Sample Quick VIN Badges */}
                  <div>
                    <span className="text-[11px] text-slate-400 block mb-1.5">
                      {lang === 'ar' ? 'أو اختر رقم هيكل تجريبي للفحص الفوري:' : 'Or test with a preloaded verified vehicle VIN:'}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {Object.keys(SAMPLE_VINS).map((sampleKey) => {
                        const sample = SAMPLE_VINS[sampleKey];
                        return (
                          <button
                            key={sampleKey}
                            onClick={() => {
                              setVinInput(sampleKey);
                              handleVinSearch(sampleKey);
                            }}
                            className="text-left rtl:text-right px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/50 rounded-lg transition-colors cursor-pointer text-xs"
                          >
                            <span className="text-amber-400 font-semibold block">{sample.make} {sample.model} ({sample.year})</span>
                            <span className="font-mono text-[10px] text-slate-400 block">{sampleKey}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Decoded VIN Result Banner */}
                  {decodedVin && (
                    <div className="mt-3 p-3.5 bg-slate-950/80 border border-amber-500/30 rounded-lg space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          <span className="text-xs font-bold text-white">
                            {decodedVin.make} {decodedVin.model} · {decodedVin.year}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-amber-400">{decodedVin.vin}</span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-slate-300 pt-2 border-t border-slate-800">
                        <div>
                          <span className="text-slate-500 block">{lang === 'ar' ? 'المحرك:' : 'Engine:'}</span>
                          <span className="font-medium text-slate-200">{decodedVin.engine}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">{lang === 'ar' ? 'ناقل الحركة:' : 'Transmission:'}</span>
                          <span className="font-medium text-slate-200">{decodedVin.transmission}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">{lang === 'ar' ? 'المواصفات:' : 'Spec:'}</span>
                          <span className="font-medium text-emerald-400">{decodedVin.regionalSpec}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: Diagnostic Assistant */}
              {activeTab === 'diagnose' && (
                <div className="space-y-3">
                  <span className="text-[11px] text-slate-300 block">
                    {lang === 'ar' ? 'اختر العرض أو العطل الشائع لتحديد القطعة المطلوبة فورياً في التشليح:' : 'Select a car symptom to automatically identify required replacement parts:'}
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {COMMON_SYMPTOMS.map((item, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSymptomSelect(item)}
                        className={`p-2.5 rounded-lg border text-left rtl:text-right transition-colors cursor-pointer text-xs ${
                          diagnosedResult?.symptomAr === item.symptomAr 
                            ? 'bg-amber-500/10 border-amber-500 text-amber-300' 
                            : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <p className="font-semibold">{lang === 'ar' ? item.symptomAr : item.symptomEn}</p>
                        <p className="text-[11px] text-amber-400 mt-1">
                          {lang === 'ar' ? 'القطعة المرجحة: ' : 'Likely Part: '}
                          {lang === 'ar' ? item.likelyPartAr : item.likelyPartEn}
                        </p>
                      </button>
                    ))}
                  </div>

                  {diagnosedResult && (
                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between">
                      <div className="text-xs">
                        <span className="text-slate-400">{lang === 'ar' ? 'تم ضبط فلتر القسم على: ' : 'Filtered to category: '}</span>
                        <span className="font-bold text-amber-400">{diagnosedResult.recommendedCategory}</span>
                      </div>
                      <button
                        onClick={() => {
                          const elem = document.getElementById('catalog');
                          elem?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="px-3 py-1.5 text-xs font-bold bg-amber-500 text-slate-950 rounded-md cursor-pointer hover:bg-amber-400"
                      >
                        {lang === 'ar' ? 'مشاهدة القطع' : 'View Catalog'}
                      </button>
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>

          {/* Column 2: Automotive Visual Anchor (5 Cols) */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-4 border border-white/10 bg-[#14161f] p-4">
            <div className="relative overflow-hidden border border-white/10 bg-slate-950 group min-h-[260px] flex-1">
              <img
                src={HERO_IMAGE}
                alt="Automotive Engine and Performance Spare Parts"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </div>

            {/* Verified Inspection Stamp Card */}
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 text-xs flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <span className="text-white font-bold block">{lang === 'ar' ? 'فحص تشغيل 100%' : '100% Tested'}</span>
                <span className="text-[10px] text-slate-400">{lang === 'ar' ? 'معتمد من ورش الحائر وبريمان' : 'Certified Dismantler Labs'}</span>
              </div>
            </div>

            {/* Bottom Action Card */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col gap-3">
              <div>
                <span className="text-xs font-bold text-white block">
                  {lang === 'ar' ? 'محركات، قيرات، كليبرات، وشمعات' : 'Engines, Gearboxes & Brakes'}
                </span>
                <span className="text-[11px] text-slate-400 block mt-1">
                  {lang === 'ar' ? 'شحن سريع لجميع مدن المملكة والخليج' : 'Same-day dispatch in Riyadh & Jeddah'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onOpen3DStudio && (
                  <button
                    type="button"
                    onClick={() => onOpen3DStudio('turbocharger')}
                    className="px-3.5 py-2 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-sky-400 border border-sky-500/40 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Box className="w-4 h-4 shrink-0" />
                    <span>{lang === 'ar' ? 'مشاهدة 3D' : '3D View'}</span>
                  </button>
                )}
                <button
                  onClick={onOpenDispatch}
                  className="px-3.5 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? 'طلب فوري' : 'Quick Quote'}
                </button>
              </div>
            </div>
          </div>

        </div>

        {/* Variation 2 Signature 1px-Gap Architectural 2-Column Stat Grid */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-px bg-white/10 border border-white/10 text-start">
          
          <div className="p-5 bg-[#0c0d12]">
            <span className="text-xs font-semibold text-slate-400 block mb-1">
              {lang === 'ar' ? 'محل وتشليح معتمد' : 'Verified Yards'}
            </span>
            <span className="font-mono text-2xl sm:text-3xl font-bold text-[#ffb800] tabular-nums block">350+</span>
            <span className="text-[11px] text-slate-500 mt-1 block">
              {lang === 'ar' ? 'الرياض · جدة · الدمام · القصيم' : 'Riyadh · Jeddah · Dammam'}
            </span>
          </div>

          <div className="p-5 bg-[#0c0d12]">
            <span className="text-xs font-semibold text-slate-400 block mb-1">
              {lang === 'ar' ? 'قطعة مفحوصة ومصنفة' : 'Inspected Parts'}
            </span>
            <span className="font-mono text-2xl sm:text-3xl font-bold text-[#ffb800] tabular-nums block">48K+</span>
            <span className="text-[11px] text-slate-500 mt-1 block">
              {lang === 'ar' ? 'مطابقة برقم الهيكل وتقرير فحص' : '100% VIN matched accuracy'}
            </span>
          </div>

          <div className="p-5 bg-[#0c0d12]">
            <span className="text-xs font-semibold text-slate-400 block mb-1">
              {lang === 'ar' ? 'ضمان تجربة (يوم)' : 'Warranty (Days)'}
            </span>
            <span className="font-mono text-2xl sm:text-3xl font-bold text-[#00ff94] tabular-nums block">30-90</span>
            <span className="text-[11px] text-slate-500 mt-1 block">
              {lang === 'ar' ? 'استرجاع فوري في حال عدم التوافق' : 'Full refund if part fails'}
            </span>
          </div>

          <div className="p-5 bg-[#0c0d12]">
            <span className="text-xs font-semibold text-slate-400 block mb-1">
              {lang === 'ar' ? 'توصيل لباب الورشة (ساعة)' : 'Delivery (Hours)'}
            </span>
            <span className="font-mono text-2xl sm:text-3xl font-bold text-[#ffb800] tabular-nums block">24-48h</span>
            <span className="text-[11px] text-slate-500 mt-1 block">
              {lang === 'ar' ? 'تغليف آمن ومقاوم للصدمات' : 'Shockproof crating'}
            </span>
          </div>

        </div>

      </div>
    </div>
  );
};
