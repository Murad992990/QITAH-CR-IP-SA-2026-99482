import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC<{ lang?: 'ar' | 'en' }> = ({ lang = 'ar' }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 left-5 rtl:left-5 rtl:right-auto z-50 flex items-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-2xl border border-amber-300">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>
        {lang === 'ar'
          ? 'وضع عدم الاتصال — يتم تصفح البيانات المخزنة مؤقتاً'
          : 'Offline Mode — Cached data is being used'}
      </span>
    </div>
  );
};
