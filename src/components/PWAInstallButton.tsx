import React, { useState } from 'react';
import { Download, Smartphone, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang?: 'ar' | 'en';
  onOpenStoreHub?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang = 'ar',
  onOpenStoreHub,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{lang === 'ar' ? 'تثبيت التطبيق' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>{lang === 'ar' ? 'تثبيت على آيفون' : 'Install iOS'}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-2xl space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-white">
                  {lang === 'ar' ? 'تثبيت «قطعة» على الآيفون والآيباد' : 'Install Qitah on iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-xs text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
                <li>
                  {lang === 'ar' ? (
                    <>
                      اضغط على زر <strong className="text-white">المشاركة</strong>{' '}
                      <Share className="w-3.5 h-3.5 inline text-amber-400" /> في شريط متصفح Safari.
                    </>
                  ) : (
                    'Tap the Share button in the Safari toolbar.'
                  )}
                </li>
                <li>
                  {lang === 'ar'
                    ? 'اختر «إضافة إلى الشاشة الرئيسية (Add to Home Screen)».'
                    : 'Scroll down and tap "Add to Home Screen".'}
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 py-2 text-xs font-extrabold text-slate-950 cursor-pointer"
              >
                {lang === 'ar' ? 'فهمت' : 'Got it'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (onOpenStoreHub) {
    return (
      <button
        type="button"
        onClick={onOpenStoreHub}
        className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-emerald-400 hover:text-slate-950 bg-slate-900 hover:bg-emerald-400 border border-emerald-500/30 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        title={lang === 'ar' ? 'تثبيت ونشر التطبيق في جميع متاجر الجوالات' : 'App Stores & Publish Hub'}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{lang === 'ar' ? 'متاجر الجوال والنشر' : 'App Stores'}</span>
      </button>
    );
  }

  return null;
};
