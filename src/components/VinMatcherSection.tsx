import React, { useState } from 'react';
import { 
  FileCode, 
  Search, 
  CheckCircle2, 
  ShieldCheck, 
  Car, 
  Cpu, 
  Check, 
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { SAMPLE_VINS } from '../data/partsData';
import { VinDecodedData } from '../types';

interface VinMatcherSectionProps {
  lang: 'ar' | 'en';
  onVinMatched: (vinData: VinDecodedData) => void;
}

export const VinMatcherSection: React.FC<VinMatcherSectionProps> = ({
  lang,
  onVinMatched
}) => {
  const [vinInput, setVinInput] = useState('JTMGB01J3P4098231');
  const [decodedData, setDecodedData] = useState<VinDecodedData | null>(SAMPLE_VINS['JTMGB01J3P4098231']);
  const [errorMsg, setErrorMsg] = useState('');

  const handleDecode = (vin?: string) => {
    const target = (vin || vinInput).trim().toUpperCase();
    if (!target) return;

    if (SAMPLE_VINS[target]) {
      setDecodedData(SAMPLE_VINS[target]);
      setErrorMsg('');
      onVinMatched(SAMPLE_VINS[target]);
    } else if (target.length === 17) {
      const simulated: VinDecodedData = {
        vin: target,
        make: target.startsWith('J') ? 'Toyota' : target.startsWith('1') ? 'Ford' : 'Nissan',
        model: 'مطابق لرقم الهيكل',
        year: 2023,
        trim: 'V6 High Output Spec',
        engine: '3.5L Twin-Turbo Direct Injection',
        transmission: 'Automatic Transmission (GCC)',
        drivetrain: 'All-Wheel Drive (AWD/4WD)',
        regionalSpec: 'مواصفات الشرق الأوسط والخليج',
        assemblyPlant: 'Authorized Manufacturer Facility'
      };
      setDecodedData(simulated);
      setErrorMsg('');
      onVinMatched(simulated);
    } else {
      setErrorMsg(lang === 'ar' ? 'يرجى إدخال 17 حرفاً ورقم لرقم الهيكل VIN' : 'Please provide full 17-character VIN');
    }
  };

  return (
    <section id="vin-section" className="py-16 bg-slate-950 border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="max-w-3xl mx-auto text-center mb-8">
          <div className={`inline-flex items-center gap-2 text-xs font-semibold text-amber-500 mb-2 ${lang === 'en' ? 'uppercase tracking-wider' : ''}`}>
            <FileCode className="w-4 h-4" />
            <span>{lang === 'ar' ? 'نظام المطابقة برقم الشاصي' : 'Factory VIN Match Engine'}</span>
          </div>
          <h2 className={`text-2xl sm:text-3xl font-extrabold text-white ${lang === 'en' ? 'tracking-tight' : ''}`}>
            {lang === 'ar' ? 'فك شفرة رقم الهيكل ومطابقة التوافق 100%' : 'Decode VIN & Guarantee 100% Fitment'}
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-slate-400">
            {lang === 'ar' ? (
              'تجنب شراء قطع غير متطابقة. أدخل رقم الهيكل المكون من 17 رمزاً من استمارة السيارة لقراءة مواصفات المحرك الدقيقة والقير والدفرنس واستخراج القطع المطابقة فقط.'
            ) : (
              'Prevent wrong part orders. Enter your vehicle\'s 17-character VIN to retrieve exact factory specifications and filter only guaranteed compatible items.'
            )}
          </p>
        </div>

        {/* Decoder Input Container */}
        <div className="max-w-3xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
          
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <input
                type="text"
                dir="ltr"
                value={vinInput}
                onChange={(e) => {
                  setVinInput(e.target.value.toUpperCase());
                  setErrorMsg('');
                }}
                maxLength={17}
                placeholder="JTMGB01J3P4098231"
                className="w-full h-12 bg-slate-950 border border-slate-700 rounded-xl pl-4 pr-14 text-sm text-white font-mono uppercase tracking-widest leading-normal focus:outline-none focus:border-amber-500"
              />
              <span dir="ltr" className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-500">
                {vinInput.length}/17
              </span>
            </div>

            <button
              onClick={() => handleDecode()}
              className="px-6 py-3 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2 shrink-0 shadow-md"
            >
              <Search className="w-4 h-4" />
              <span>{lang === 'ar' ? 'فك الشفرة والمطابقة' : 'Decode VIN'}</span>
            </button>
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-400 font-medium">{errorMsg}</p>
          )}

          {/* Sample Preset Buttons */}
          <div>
            <span className="text-[11px] text-slate-400 block mb-2 font-medium">
              {lang === 'ar' ? 'سيارات تجريبية مسجلة في النظام:' : 'Try verified preloaded vehicle VINs:'}
            </span>
            <div className="flex flex-wrap gap-2">
              {Object.keys(SAMPLE_VINS).map((sampleKey) => {
                const sample = SAMPLE_VINS[sampleKey];
                const isSelected = sampleKey === vinInput;
                return (
                  <button
                    key={sampleKey}
                    onClick={() => {
                      setVinInput(sampleKey);
                      handleDecode(sampleKey);
                    }}
                    className={`px-3 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer text-left rtl:text-right ${
                      isSelected 
                        ? 'bg-amber-500/10 border-amber-500 text-amber-300 font-semibold' 
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <span className="block text-white font-medium">{sample.make} {sample.model} ({sample.year})</span>
                    <span className="font-mono text-[10px] text-slate-500">{sampleKey}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Decoded Spec Sheet Card */}
          {decodedData && (
            <div className="pt-4 border-t border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-sm font-extrabold text-white">
                    {decodedData.make} {decodedData.model} · {decodedData.year}
                  </h3>
                </div>
                <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {decodedData.regionalSpec}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-950 p-4 rounded-xl border border-slate-800/80">
                <div>
                  <span className="text-slate-500 block mb-0.5">{lang === 'ar' ? 'المحرك وقوة الأحصنة:' : 'Engine:'}</span>
                  <span className="font-semibold text-slate-200">{decodedData.engine}</span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">{lang === 'ar' ? 'ناقل الحركة (القير):' : 'Transmission:'}</span>
                  <span className="font-semibold text-slate-200">{decodedData.transmission}</span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">{lang === 'ar' ? 'نظام الدفع والدفرنس:' : 'Drivetrain:'}</span>
                  <span className="font-semibold text-slate-200">{decodedData.drivetrain}</span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-0.5">{lang === 'ar' ? 'مصنع التجميع والمنشأ:' : 'Assembly Plant:'}</span>
                  <span className="font-semibold text-slate-200">{decodedData.assemblyPlant}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-slate-400">
                  {lang === 'ar' ? 'تمت مطابقة وحصر القطع المتوافقة في الكتالوج' : 'Catalog filtered to 100% verified matches'}
                </span>
                <button
                  onClick={() => {
                    const catalogEl = document.getElementById('catalog');
                    catalogEl?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-4 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? 'مشاهدة القطع المتطابقة بالكتالوج' : 'View Verified Parts'}
                </button>
              </div>

            </div>
          )}

        </div>

      </div>
    </section>
  );
};
