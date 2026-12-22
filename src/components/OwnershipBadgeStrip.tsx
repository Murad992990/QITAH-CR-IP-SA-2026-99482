import React from 'react';
import { ShieldCheck } from 'lucide-react';

interface OwnershipBadgeStripProps {
  lang: 'ar' | 'en';
  onOpenLegal?: () => void;
}

export const OwnershipBadgeStrip: React.FC<OwnershipBadgeStripProps> = ({
  lang,
  onOpenLegal,
}) => {
  const isAr = lang === 'ar';

  return (
    <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span>
          {isAr
            ? 'ملكية خاصة وحقوق فكرية محفوظة حصرياً للمالك: '
            : 'Private IP & Copyright Exclusively Owned by: '}
          <strong className="text-white">خالد الزهراني</strong>
          {' · '}
          <span className="font-mono text-amber-400">QITAH-CR-IP-SA-2026-99482</span>
        </span>
      </div>
      {onOpenLegal ? (
        <button
          type="button"
          onClick={onOpenLegal}
          className="text-amber-400 hover:text-amber-300 font-bold hover:underline cursor-pointer"
        >
          {isAr ? 'عرض شهادة الملكية' : 'View IP Certificate'}
        </button>
      ) : (
        <span className="font-mono text-[10px] text-slate-500" dir="ltr">
          © 2026 Qitah · theotherdhudbr@gmail.com
        </span>
      )}
    </div>
  );
};
