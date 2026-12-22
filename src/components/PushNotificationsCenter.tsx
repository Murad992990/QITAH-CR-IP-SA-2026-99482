import React from 'react';
import {
  Bell,
  X,
  Truck,
  LifeBuoy,
  CheckCircle2,
  Package,
  Navigation,
  CheckCheck,
  Trash2,
  Sparkles,
  Clock,
  ArrowUpLeft,
  ArrowUpRight,
  TrendingDown,
  Heart,
} from 'lucide-react';
import { OrderDetails, PushNotificationItem, RescueRequest } from '../types';

interface PushNotificationToastsProps {
  toasts: PushNotificationItem[];
  lang: 'ar' | 'en';
  onDismiss: (id: string) => void;
  onAction: (item: PushNotificationItem) => void;
}

const TONE_CLASSES: Record<
  PushNotificationItem['tone'],
  { border: string; badge: string; bar: string; iconBg: string }
> = {
  amber: {
    border: 'border-amber-500/50',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    bar: 'bg-amber-500',
    iconBg: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  },
  emerald: {
    border: 'border-emerald-500/50',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    bar: 'bg-emerald-500',
    iconBg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  },
  rose: {
    border: 'border-rose-500/50',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
    bar: 'bg-rose-500',
    iconBg: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  },
  sky: {
    border: 'border-sky-500/50',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
    bar: 'bg-sky-500',
    iconBg: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
  },
};

export const PushNotificationToasts: React.FC<PushNotificationToastsProps> = ({
  toasts,
  lang,
  onDismiss,
  onAction,
}) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label={lang === 'ar' ? 'إشعارات الدفع الفورية' : 'Live Push Notifications'}
      className="fixed top-20 left-4 sm:left-6 rtl:left-4 rtl:sm:left-6 rtl:right-auto ltr:right-4 ltr:sm:right-6 ltr:left-auto z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.slice(0, 3).map((item) => {
        const tone = TONE_CLASSES[item.tone];
        const KindIcon =
          item.kind === 'rescue'
            ? LifeBuoy
            : item.kind === 'order'
            ? Truck
            : item.kind === 'price_drop'
            ? TrendingDown
            : Bell;

        return (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto relative overflow-hidden rounded-2xl bg-slate-900/95 backdrop-blur-xl border ${tone.border} shadow-2xl p-3.5 transition-all duration-300`}
          >
            {/* Top OS-style Push Header */}
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-6 h-6 rounded-lg bg-slate-950 border border-amber-500/30 p-1 flex items-center justify-center shrink-0">
                  <img src="/icon.svg" alt="Qitah" className="w-full h-full object-contain" />
                </div>
                <span className="text-[11px] font-bold text-slate-300 truncate">
                  {lang === 'ar' ? 'إشعار فوري • قطعة' : 'Push Alert • Qitah'}
                </span>
                <span className="text-[10px] text-slate-500">· {lang === 'ar' ? 'الآن' : 'Now'}</span>
              </div>

              <button
                type="button"
                onClick={() => onDismiss(item.id)}
                className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                aria-label={lang === 'ar' ? 'إغلاق الإشعار' : 'Dismiss notification'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Content Row */}
            <div className="flex items-start gap-2.5">
              <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${tone.iconBg}`}>
                <KindIcon className="w-4 h-4" />
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`px-2 py-0.5 text-[10px] font-extrabold rounded-md border ${tone.badge}`}>
                    {lang === 'ar' ? item.statusLabelAr : item.statusLabelEn}
                  </span>
                  {item.referenceCode && (
                    <span className="text-[10px] font-mono text-slate-400" dir="ltr">
                      {item.referenceCode}
                    </span>
                  )}
                </div>

                <h4 className="text-xs sm:text-sm font-extrabold text-white leading-snug">
                  {lang === 'ar' ? item.titleAr : item.titleEn}
                </h4>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {lang === 'ar' ? item.bodyAr : item.bodyEn}
                </p>

                {item.actionTarget && (
                  <div className="pt-1.5">
                    <button
                      type="button"
                      onClick={() => onAction(item)}
                      className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
                    >
                      <span>
                        {item.actionTarget === 'tracker'
                          ? lang === 'ar'
                            ? 'فتح تتبع الشحنة'
                            : 'Open Shipment Tracker'
                          : item.actionTarget === 'part'
                          ? lang === 'ar'
                            ? 'عرض القطعة الآن'
                            : 'View Discounted Part'
                          : item.actionTarget === 'ad'
                          ? lang === 'ar'
                            ? 'عرض الإعلان الآن'
                            : 'View Discounted Ad'
                          : item.actionTarget === 'favorites'
                          ? lang === 'ar'
                            ? 'فتح المفضلة'
                            : 'Open Favorites'
                          : lang === 'ar'
                          ? 'متابعة حالة السطحة'
                          : 'View Rescue Status'}
                      </span>
                      {lang === 'ar' ? (
                        <ArrowUpLeft className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Subtle status accent bar */}
            <div className={`absolute bottom-0 left-0 right-0 h-0.5 ${tone.bar} opacity-80`} />
          </div>
        );
      })}
    </div>
  );
};

interface PushNotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
  notifications: PushNotificationItem[];
  latestOrder: OrderDetails | null;
  latestRescueRequest: RescueRequest | null;
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onOpenNotificationAction: (item: PushNotificationItem) => void;
  onSimulateOrderStatus: (status: OrderDetails['status'], step: number) => void;
  onSimulateRescueStatus: (status: RescueRequest['status']) => void;
  watchedFavoritesCount?: number;
  onSimulateFavoritePriceDrop?: () => void;
}

export const PushNotificationsModal: React.FC<PushNotificationsModalProps> = ({
  isOpen,
  onClose,
  lang,
  notifications,
  latestOrder,
  latestRescueRequest,
  onMarkAllRead,
  onClearAll,
  onOpenNotificationAction,
  onSimulateOrderStatus,
  onSimulateRescueStatus,
  watchedFavoritesCount = 0,
  onSimulateFavoritePriceDrop,
}) => {
  const [osNotifPermission, setOsNotifPermission] = React.useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? window.Notification.permission : 'unsupported'
  );

  if (!isOpen) return null;

  const handleRequestOsPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const res = await window.Notification.requestPermission();
      setOsNotifPermission(res);
    } catch {
      // ignore
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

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
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                <span>{lang === 'ar' ? 'مركز تنبيهات الدفع اللحظية' : 'Live Push Notifications Center'}</span>
                {unreadCount > 0 && (
                  <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-rose-500 text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </h2>
              <p className="text-[11px] text-slate-400">
                {lang === 'ar'
                  ? 'تحديثات تلقائية وفورية عند تغيّر حالة الشحنة أو تحرّك السطحة أو انخفاض أسعار مفضلتك'
                  : 'Real-time push alerts for order shipping, rescue arrival, and favorite price drops'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Interactive Live Push Simulator Panel */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-amber-500/30 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-amber-400 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                <span>
                  {lang === 'ar'
                    ? 'تجربة محاكاة تنبيهات الدفع اللحظية (اضغط لتحديث الحالة فوراً)'
                    : 'Test Live Push Status Updates (Click to trigger instantly)'}
                </span>
              </span>
              {osNotifPermission !== 'unsupported' && (
                <button
                  type="button"
                  onClick={() => void handleRequestOsPermission()}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                    osNotifPermission === 'granted'
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-900 hover:bg-amber-500 border-amber-500/30 text-amber-400 hover:text-slate-950'
                  }`}
                >
                  <Bell className="w-3 h-3" />
                  <span>
                    {osNotifPermission === 'granted'
                      ? lang === 'ar'
                        ? 'إشعارات الجهاز مفعّلة ✓'
                        : 'Device Alerts On ✓'
                      : lang === 'ar'
                      ? 'تفعيل إشعارات الجهاز'
                      : 'Enable Device Alerts'}
                  </span>
                </button>
              )}
            </div>

            {/* Order Status Triggers */}
            <div className="space-y-1.5">
              <span className="text-[11px] text-slate-400 font-semibold flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-amber-500" />
                <span>
                  {lang === 'ar'
                    ? `تحديثات طلب القطع (${latestOrder?.trackingCode || 'QC-88421'}):`
                    : `Order Updates (${latestOrder?.trackingCode || 'QC-88421'}):`}
                </span>
              </span>
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => onSimulateOrderStatus('dispatched', 2)}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 font-bold transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? 'تم تغليف وشحن الطلب 📦' : 'Order Dispatched'}
                </button>
                <button
                  type="button"
                  onClick={() => onSimulateOrderStatus('in_transit', 3)}
                  className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500 text-sky-300 hover:text-slate-950 border border-sky-500/30 font-bold transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? 'الشحنة في الطريق إليك 🚚' : 'In Transit'}
                </button>
                <button
                  type="button"
                  onClick={() => onSimulateOrderStatus('delivered', 4)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/30 font-bold transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? 'تم تسليم الطلب بنجاح ✅' : 'Delivered'}
                </button>
              </div>
            </div>

            {/* Rescue / Flatbed Status Triggers */}
            <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
              <span className="text-[11px] text-slate-400 font-semibold flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5 text-rose-400" />
                <span>
                  {lang === 'ar'
                    ? `تحديثات السطحة وأسعفني${latestRescueRequest ? ` (${latestRescueRequest.vehicleInfo})` : ''}:`
                    : 'Flatbed & Rescue Updates:'}
                </span>
              </span>
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => onSimulateRescueStatus('dispatched')}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/30 font-bold transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? 'تم تحرك السطحة لموقعك 🛻' : 'Flatbed Dispatched'}
                </button>
                <button
                  type="button"
                  onClick={() => onSimulateRescueStatus('completed')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/30 font-bold transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? 'تم وصول السطحة للموقع 📍' : 'Flatbed Arrived'}
                </button>
              </div>
            </div>

            {/* Favorite Parts Real-Time Price-Drop Trigger */}
            {onSimulateFavoritePriceDrop && (
              <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                <span className="text-[11px] text-slate-400 font-semibold flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {lang === 'ar'
                      ? `مراقبة أسعار القطع المحفوظة (${watchedFavoritesCount} قطعة/إعلان في المفضلة):`
                      : `Favorited Price Watch (${watchedFavoritesCount} tracked item${watchedFavoritesCount === 1 ? '' : 's'}):`}
                  </span>
                </span>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={onSimulateFavoritePriceDrop}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/30 font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <TrendingDown className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'ar'
                        ? 'تجربة انخفاض سعر قطعة بالمفضلة (-15%)'
                        : 'Simulate Favorite Price Drop (-15%)'}
                    </span>
                  </button>
                  <span className="text-[10px] text-slate-500">
                    {watchedFavoritesCount === 0
                      ? lang === 'ar'
                        ? 'سيتم حفظ أول قطعة وتخفيض سعرها تلقائياً لتفعيل التنبيه الفوري'
                        : 'Auto-bookmarks a part & drops its price live to trigger the alert'
                      : lang === 'ar'
                      ? 'يتم الفحص لحظياً عند أي تخفيض سعر من البائع'
                      : 'Monitored live whenever a seller lowers the price'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Notification History Controls */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-300">
              {lang === 'ar' ? `سجل الإشعارات (${notifications.length})` : `Notification History (${notifications.length})`}
            </span>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'تحديد الكل كمقروء' : 'Mark all read'}</span>
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={onClearAll}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'مسح السجل' : 'Clear'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Notifications List */}
          <div className="space-y-2.5">
            {notifications.length > 0 ? (
              notifications.map((item) => {
                const tone = TONE_CLASSES[item.tone];
                const KindIcon =
                  item.kind === 'rescue'
                    ? LifeBuoy
                    : item.kind === 'order'
                    ? Truck
                    : item.kind === 'price_drop'
                    ? TrendingDown
                    : Bell;

                return (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-xl border transition-colors flex items-start justify-between gap-3 ${
                      item.read
                        ? 'bg-slate-950/60 border-slate-800/80'
                        : 'bg-slate-950 border-amber-500/40'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${tone.iconBg}`}>
                        <KindIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${tone.badge}`}>
                            {lang === 'ar' ? item.statusLabelAr : item.statusLabelEn}
                          </span>
                          <span className="text-[10px] text-slate-500 flex items-center gap-1 font-mono" dir="ltr">
                            <Clock className="w-3 h-3" />
                            {new Date(item.createdAt).toLocaleTimeString(lang === 'ar' ? 'ar-SA' : 'en-US', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <h4 className="text-xs sm:text-sm font-bold text-white">
                          {lang === 'ar' ? item.titleAr : item.titleEn}
                        </h4>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {lang === 'ar' ? item.bodyAr : item.bodyEn}
                        </p>
                      </div>
                    </div>

                    {item.actionTarget && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenNotificationAction(item);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-amber-500 text-amber-400 hover:text-slate-950 border border-amber-500/30 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {item.actionTarget === 'tracker'
                          ? lang === 'ar'
                            ? 'تتبع'
                            : 'Track'
                          : item.actionTarget === 'part'
                          ? lang === 'ar'
                            ? 'عرض القطعة'
                            : 'View Part'
                          : item.actionTarget === 'ad'
                          ? lang === 'ar'
                            ? 'عرض الإعلان'
                            : 'View Ad'
                          : item.actionTarget === 'favorites'
                          ? lang === 'ar'
                            ? 'المفضلة'
                            : 'Favorites'
                          : lang === 'ar'
                          ? 'عرض'
                          : 'View'}
                      </button>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="text-center py-10 px-4 bg-slate-950/60 border border-dashed border-slate-800 rounded-2xl space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                <p className="text-xs font-bold text-white">
                  {lang === 'ar' ? 'لا توجد إشعارات حالية' : 'No notifications yet'}
                </p>
                <p className="text-[11px] text-slate-400">
                  {lang === 'ar'
                    ? 'ستصلك تنبيهات الدفع تلقائياً فور إتمام أي طلب شراء أو طلب سطحة، أو استخدم أزرار المحاكاة بالأعلى.'
                    : 'Push updates appear automatically when an order or flatbed request changes status.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
