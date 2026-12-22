import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Trash2, 
  ShoppingBag, 
  ArrowRight, 
  ShieldCheck, 
  Truck, 
  CheckCircle2, 
  Plus,
  Minus,
  Smartphone,
  Info,
  FileDown
} from 'lucide-react';
import { CartItem, OrderDetails } from '../types';
import {
  exportQuotationPdf,
  mapCartItemsToQuotation,
  mapConfirmedOrderToQuotation,
} from '../lib/quotationPdf';

type PdfExportState = 'idle' | 'loading' | 'success';

interface PdfExportButtonProps {
  state: PdfExportState;
  progress: number;
  onClick: () => void;
  idleLabel: string;
  loadingLabel: string;
  successLabel: string;
  className?: string;
}

const PdfExportButton: React.FC<PdfExportButtonProps> = ({
  state,
  progress,
  onClick,
  idleLabel,
  loadingLabel,
  successLabel,
  className = '',
}) => {
  const isLoading = state === 'loading';
  const isSuccess = state === 'success';
  const clampedProgress = isSuccess ? 100 : Math.max(0, Math.min(100, progress));

  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={isLoading}
      whileTap={!isLoading ? { scale: 0.985 } : undefined}
      animate={{
        borderColor: isSuccess
          ? 'rgba(52, 211, 153, 0.8)'
          : isLoading
          ? 'rgba(251, 191, 36, 0.75)'
          : 'rgba(245, 158, 11, 0.4)',
      }}
      transition={{ duration: 0.25 }}
      className={`relative overflow-hidden w-full py-3 px-3.5 text-xs sm:text-sm font-bold rounded-xl border transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:cursor-wait ${
        isSuccess
          ? 'bg-emerald-500/15 text-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.22)]'
          : isLoading
          ? 'bg-slate-900/95 text-amber-200'
          : 'text-amber-300 bg-slate-900 hover:bg-slate-800'
      } ${className}`}
    >
      {/* Translucent background fill progress sweep */}
      <AnimatePresence>
        {(isLoading || isSuccess) && (
          <motion.span
            key="progress-sweep"
            initial={{ width: '0%', opacity: 0.6 }}
            animate={{
              width: `${clampedProgress}%`,
              opacity: isSuccess ? 0.25 : 0.16,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className={`pointer-events-none absolute inset-y-0 start-0 ${
              isSuccess
                ? 'bg-gradient-to-r from-emerald-500/40 to-emerald-300/30'
                : 'bg-gradient-to-r from-amber-500/35 to-amber-300/25'
            }`}
          />
        )}
      </AnimatePresence>

      {/* Smooth crisp bottom progress bar track */}
      <AnimatePresence>
        {(isLoading || isSuccess) && (
          <motion.span
            key="progress-track"
            initial={{ opacity: 0, scaleY: 0.6 }}
            animate={{ opacity: 1, scaleY: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5 bg-slate-950/85 overflow-hidden"
          >
            <motion.span
              className={`relative block h-full ${
                isSuccess
                  ? 'bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-300'
                  : 'bg-gradient-to-r from-amber-600 via-amber-400 to-amber-300'
              }`}
              initial={{ width: '0%' }}
              animate={{ width: `${clampedProgress}%` }}
              transition={{ duration: 0.26, ease: 'easeOut' }}
            >
              {isLoading && (
                <motion.span
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/55 to-transparent"
                  initial={{ x: '-100%' }}
                  animate={{ x: '200%' }}
                  transition={{ repeat: Infinity, duration: 1.0, ease: 'easeInOut' }}
                />
              )}
            </motion.span>
          </motion.span>
        )}
      </AnimatePresence>

      {/* Smooth Icon & Label State Transition */}
      <AnimatePresence mode="wait" initial={false}>
        {isLoading ? (
          <motion.span
            key="loading"
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="relative z-10 flex items-center justify-center gap-2.5"
          >
            <span className="relative flex items-center justify-center w-5 h-5 shrink-0">
              <motion.svg
                viewBox="0 0 24 24"
                className="w-5 h-5"
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.85, ease: 'linear' }}
              >
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.22"
                  strokeWidth="2.6"
                />
                <path
                  d="M12 3a9 9 0 0 1 9 9"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </motion.svg>
            </span>
            <span>{loadingLabel}</span>
            <span className="font-mono tabular-nums px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-400/30">
              {Math.round(clampedProgress)}%
            </span>
          </motion.span>
        ) : isSuccess ? (
          <motion.span
            key="success"
            initial={{ opacity: 0, y: 6, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            className="relative z-10 flex items-center justify-center gap-2.5 text-emerald-300"
          >
            <motion.span
              initial={{ scale: 0.6 }}
              animate={{ scale: [0.6, 1.18, 1] }}
              transition={{ duration: 0.38, ease: 'easeOut' }}
              className="relative flex items-center justify-center w-5 h-5 shrink-0"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
                <motion.circle
                  cx="12"
                  cy="12"
                  r="9.5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  initial={{ pathLength: 0, opacity: 0.4 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                />
                <motion.path
                  d="M7.75 12.25L10.6 15.1L16.35 9.35"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: 0.14, duration: 0.32, ease: 'easeOut' }}
                />
              </svg>
            </motion.span>
            <span>{successLabel}</span>
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="relative z-10 flex items-center justify-center gap-2"
          >
            <FileDown className="w-4 h-4 shrink-0" />
            <span>{idleLabel}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
};

interface ApplePayStatus {
  configured: boolean;
  merchantIdConfigured: boolean;
  domainVerificationConfigured: boolean;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (partId: string, quantity: number) => void;
  onRemoveItem: (partId: string) => void;
  onClearCart: () => void;
  onOrderCompleted: (order: OrderDetails) => void;
  onOpenTracker: () => void;
  lang: 'ar' | 'en';
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOrderCompleted,
  onOpenTracker,
  lang
}) => {
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [shippingMethod, setShippingMethod] = useState<'express' | 'pickup'>('express');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('الرياض');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'mada' | 'apple_pay' | 'cod' | 'tabby'>('mada');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderDetails | null>(null);
  const [applePayStatus, setApplePayStatus] = useState<ApplePayStatus | null>(null);
  const [applePayDeviceReady, setApplePayDeviceReady] = useState(false);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentNotice, setPaymentNotice] = useState<string | null>(null);
  const [pdfExportState, setPdfExportState] = useState<PdfExportState>('idle');
  const [pdfProgress, setPdfProgress] = useState<number>(0);
  const [pdfExportNotice, setPdfExportNotice] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const pdfResetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pdfResetTimerRef.current !== null) {
        window.clearTimeout(pdfResetTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (items.length > 0 && checkoutStep === 'confirmed') {
      setCheckoutStep('cart');
    }
  }, [items.length, checkoutStep]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    try {
      const ApplePaySessionCtor = (window as unknown as {
        ApplePaySession?: { canMakePayments?: () => boolean };
      }).ApplePaySession;
      setApplePayDeviceReady(Boolean(ApplePaySessionCtor?.canMakePayments?.()));
    } catch {
      setApplePayDeviceReady(false);
    }

    fetch('/api/apple-pay/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setApplePayStatus(data as ApplePayStatus);
        }
      })
      .catch(() => {
        // ignore status check error
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => {
    const itemTotal = (item.part.price + item.warrantyExtraPrice) * item.quantity;
    return sum + itemTotal;
  }, 0);

  const shippingCost = shippingMethod === 'express' ? 65 : 0;
  const grandTotal = subtotal + shippingCost;

  const resetPdfFeedback = () => {
    if (pdfResetTimerRef.current !== null) {
      window.clearTimeout(pdfResetTimerRef.current);
      pdfResetTimerRef.current = null;
    }
    setPdfExportState('idle');
    setPdfProgress(0);
    setPdfExportNotice(null);
  };

  const handleExportPdf = async (mode: 'quotation' | 'checkout' | 'confirmed') => {
    if (pdfExportState === 'loading') return;
    if (mode !== 'confirmed' && items.length === 0) return;
    if (mode === 'confirmed' && !confirmedOrder) return;

    if (pdfResetTimerRef.current !== null) {
      window.clearTimeout(pdfResetTimerRef.current);
      pdfResetTimerRef.current = null;
    }

    setPdfExportState('loading');
    setPdfProgress(10);
    setPdfExportNotice(null);
    const startedAt = Date.now();

    try {
      const result =
        mode === 'confirmed' && confirmedOrder
          ? await exportQuotationPdf({
              lang,
              statusMode: 'confirmed',
              quoteNumber: confirmedOrder.orderNumber,
              issueDate: confirmedOrder.createdAt,
              items: mapConfirmedOrderToQuotation(confirmedOrder),
              subtotal: confirmedOrder.subtotal,
              shippingCost: confirmedOrder.shipping,
              grandTotal: confirmedOrder.total,
              shippingMethod: confirmedOrder.shipping === 0 ? 'pickup' : 'express',
              paymentMethod: confirmedOrder.paymentMethod,
              customerName: confirmedOrder.customerName,
              phone: confirmedOrder.phone,
              city: confirmedOrder.city,
              address: confirmedOrder.address,
              onProgress: (p) => setPdfProgress(p),
            })
          : await exportQuotationPdf({
              lang,
              statusMode: mode,
              items: mapCartItemsToQuotation(items, lang),
              subtotal,
              shippingCost: mode === 'checkout' ? shippingCost : null,
              grandTotal: mode === 'checkout' ? grandTotal : subtotal,
              shippingMethod: mode === 'checkout' ? shippingMethod : undefined,
              paymentMethod: mode === 'checkout' ? paymentMethod : undefined,
              customerName: customerName.trim() || undefined,
              phone: phone.trim() || undefined,
              city: city.trim() || undefined,
              address: address.trim() || undefined,
              onProgress: (p) => setPdfProgress(p),
            });

      setPdfProgress(100);

      // Ensure smooth visible progress bar fill before revealing success checkmark
      const elapsed = Date.now() - startedAt;
      if (elapsed < 560) {
        await new Promise((resolve) => window.setTimeout(resolve, 560 - elapsed));
      }

      setPdfExportState('success');
      setPdfExportNotice({
        type: 'success',
        message:
          lang === 'ar'
            ? `تم تحميل الفاتورة (${result.filename}) بنجاح.`
            : `Downloaded ${result.filename} (${result.pages} page${result.pages > 1 ? 's' : ''}).`,
      });

      pdfResetTimerRef.current = window.setTimeout(() => {
        setPdfExportState('idle');
        setPdfProgress(0);
        pdfResetTimerRef.current = null;
      }, 2800);
    } catch {
      setPdfExportState('idle');
      setPdfProgress(0);
      setPdfExportNotice({
        type: 'error',
        message:
          lang === 'ar'
            ? 'تعذر إنشاء ملف PDF حالياً. حاول مرة أخرى.'
            : 'Unable to generate PDF invoice. Please try again.',
      });
    }
  };

  const finalizeOrder = () => {
    const newOrderNumber = `QC-${Math.floor(10000 + Math.random() * 90000)}`;
    const newOrder: OrderDetails = {
      orderNumber: newOrderNumber,
      createdAt: new Date().toISOString().split('T')[0],
      customerName,
      phone,
      city,
      address,
      items: items.map(i => ({
        id: i.part.id,
        partName: i.part.nameAr,
        oemNumber: i.part.oemNumber,
        price: i.part.price + i.warrantyExtraPrice,
        quantity: i.quantity,
        grade: i.part.grade,
        yardName: i.part.yardNameAr
      })),
      subtotal,
      shipping: shippingCost,
      total: grandTotal,
      paymentMethod,
      status: 'inspected',
      currentStep: 1,
      trackingCompany: 'Alma Express / ألما إكسبريس السريع',
      trackingCode: newOrderNumber
    };

    setConfirmedOrder(newOrder);
    onOrderCompleted(newOrder);
    setCheckoutStep('confirmed');
    onClearCart();
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !phone || !address) return;
    setPaymentNotice(null);

    const ApplePaySessionCtor = (window as unknown as {
      ApplePaySession?: new (version: number, request: Record<string, unknown>) => {
        STATUS_SUCCESS: number;
        STATUS_FAILURE: number;
        onvalidatemerchant: ((event: { validationURL: string }) => void) | null;
        onpaymentauthorized: ((event: unknown) => void) | null;
        oncancel: (() => void) | null;
        completeMerchantValidation: (session: unknown) => void;
        completePayment: (status: number) => void;
        abort: () => void;
        begin: () => void;
      };
    }).ApplePaySession;

    if (
      paymentMethod === 'apple_pay' &&
      ApplePaySessionCtor &&
      applePayDeviceReady &&
      applePayStatus?.configured
    ) {
      try {
        setPaymentProcessing(true);
        const paymentRequest = {
          countryCode: 'SA',
          currencyCode: 'SAR',
          merchantCapabilities: ['supports3DS', 'supportsDebit', 'supportsCredit'],
          supportedNetworks: ['mada', 'visa', 'masterCard', 'amex'],
          total: {
            label: 'قطعة | Qitah Parts Compass',
            amount: grandTotal.toFixed(2),
            type: 'final',
          },
        };
        const session = new ApplePaySessionCtor(3, paymentRequest);

        session.onvalidatemerchant = async (event) => {
          try {
            const resp = await fetch('/api/apple-pay/validate-merchant', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                validationURL: event.validationURL,
                domainName: window.location.hostname,
              }),
            });
            if (!resp.ok) {
              throw new Error('Merchant validation failed');
            }
            const merchantSession = await resp.json();
            session.completeMerchantValidation(merchantSession);
          } catch {
            session.abort();
            setPaymentProcessing(false);
            setPaymentNotice(
              lang === 'ar'
                ? 'تعذر إكمال توثيق Apple Pay على الخادم. تأكد من شهادة التاجر أو اختر وسيلة دفع أخرى.'
                : 'Apple Pay merchant validation failed. Please verify merchant certificates.'
            );
          }
        };

        session.onpaymentauthorized = () => {
          session.completePayment(0); // ApplePaySession.STATUS_SUCCESS === 0
          setPaymentProcessing(false);
          finalizeOrder();
        };

        session.oncancel = () => {
          setPaymentProcessing(false);
          setPaymentNotice(
            lang === 'ar' ? 'تم إلغاء عملية الدفع عبر Apple Pay.' : 'Apple Pay payment cancelled.'
          );
        };

        session.begin();
        return;
      } catch {
        setPaymentProcessing(false);
      }
    }

    finalizeOrder();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/80 backdrop-blur-sm transition-opacity"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-lg bg-slate-900 border-l rtl:border-l-0 rtl:border-r border-slate-800 h-full flex flex-col justify-between shadow-2xl overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-500" />
            <h2 className="text-base font-extrabold text-white">
              {checkoutStep === 'cart' && (lang === 'ar' ? 'سلة قطع الغيار' : 'Parts Cart')}
              {checkoutStep === 'checkout' && (lang === 'ar' ? 'إتمام الطلب والشحن' : 'Checkout & Shipping')}
              {checkoutStep === 'confirmed' && (lang === 'ar' ? 'تم تأكيد طلبك' : 'Order Confirmed')}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* View 1: Cart Items */}
        {checkoutStep === 'cart' && (
          <>
            <div className="p-4 sm:p-5 flex-1 overflow-y-auto space-y-4">
              {items.length === 0 ? (
                <div className="text-center py-16 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center text-slate-500 mx-auto">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-300">
                    {lang === 'ar' ? 'سلتك فارغة حالياً' : 'Your parts cart is empty'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {lang === 'ar' ? 'تصفح الكتالوج أو استخدم بوصلة البحث لإضافة قطع مفحوصة' : 'Browse the catalog or use the VIN finder to add parts'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((item) => (
                    <div 
                      key={item.part.id}
                      className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex gap-3 relative group"
                    >
                      <img
                        src={item.part.image}
                        alt={item.part.nameAr}
                        referrerPolicy="no-referrer"
                        className="w-18 h-18 rounded-lg object-cover bg-slate-900 shrink-0"
                      />

                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-mono text-slate-400">{item.part.oemNumber}</span>
                            <button
                              onClick={() => onRemoveItem(item.part.id)}
                              className="text-slate-500 hover:text-rose-400 p-0.5 cursor-pointer"
                              title="Remove"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          
                          <h4 className="text-xs font-bold text-white line-clamp-1">
                            {lang === 'ar' ? item.part.nameAr : item.part.nameEn}
                          </h4>

                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            {item.part.yardNameAr} · {item.selectedWarrantyDays} يوماً ضمان
                          </span>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 mt-1">
                          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5">
                            <button
                              onClick={() => onUpdateQuantity(item.part.id, item.quantity - 1)}
                              className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-mono font-bold text-white px-1">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => onUpdateQuantity(item.part.id, item.quantity + 1)}
                              className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="font-mono text-sm font-bold text-amber-400 tabular-nums">
                            {((item.part.price + item.warrantyExtraPrice) * item.quantity).toLocaleString()} ر.س
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Subtotal & Proceed to Checkout */}
            {items.length > 0 && (
              <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{lang === 'ar' ? 'المجموع الفرعي:' : 'Subtotal:'}</span>
                  <span className="font-mono text-white font-bold">{subtotal.toLocaleString()} ر.س</span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{lang === 'ar' ? 'فحص وضمان الاسترجاع:' : 'Testing & Return Guarantee:'}</span>
                  <span className="text-emerald-400 font-bold">{lang === 'ar' ? 'مشمول مجاناً' : 'Included'}</span>
                </div>

                {pdfExportNotice && (
                  <div
                    className={`p-2.5 rounded-lg border text-xs ${
                      pdfExportNotice.type === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                    }`}
                  >
                    {pdfExportNotice.message}
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  <PdfExportButton
                    state={pdfExportState}
                    progress={pdfProgress}
                    onClick={() => handleExportPdf('quotation')}
                    idleLabel={lang === 'ar' ? 'تحميل عرض السعر (PDF)' : 'Download Quotation PDF'}
                    loadingLabel={lang === 'ar' ? 'جاري تجهيز عرض السعر...' : 'Generating PDF...'}
                    successLabel={lang === 'ar' ? 'تم تحميل عرض السعر!' : 'Quotation Downloaded!'}
                  />

                  <button
                    type="button"
                    onClick={() => {
                      resetPdfFeedback();
                      setCheckoutStep('checkout');
                    }}
                    className="w-full py-3 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                  >
                    <span>{lang === 'ar' ? 'متابعة للشحن والدفع' : 'Proceed to Checkout'}</span>
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* View 2: Checkout Form */}
        {checkoutStep === 'checkout' && (
          <form onSubmit={handlePlaceOrder} className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
            
            <div className="space-y-4">
              
              {/* Shipping Method Selector */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                  {lang === 'ar' ? 'طريقة الاستلام والتوصيل' : 'Delivery Method'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShippingMethod('express')}
                    className={`p-2.5 rounded-lg border text-left rtl:text-right transition-colors cursor-pointer text-xs ${
                      shippingMethod === 'express' 
                        ? 'bg-amber-500/10 border-amber-500 text-amber-300' 
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-white mb-0.5">
                      <Truck className="w-3.5 h-3.5 text-amber-500" />
                      <span>{lang === 'ar' ? 'توصيل سريع' : 'Express Delivery'}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 block">{lang === 'ar' ? 'لباب الورشة (65 ر.س)' : 'To Doorstep (65 SAR)'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShippingMethod('pickup')}
                    className={`p-2.5 rounded-lg border text-left rtl:text-right transition-colors cursor-pointer text-xs ${
                      shippingMethod === 'pickup' 
                        ? 'bg-amber-500/10 border-amber-500 text-amber-300' 
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-white mb-0.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{lang === 'ar' ? 'استلام من التشليح' : 'Yard Pickup'}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 block">{lang === 'ar' ? 'مجاني خلال ساعتين' : 'Free within 2h'}</span>
                  </button>
                </div>
              </div>

              {/* Customer Info */}
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    {lang === 'ar' ? 'الاسم الكامل *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. محمد القحطاني"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      {lang === 'ar' ? 'رقم الجوال *' : 'Mobile Phone *'}
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="05XXXXXXXX"
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      {lang === 'ar' ? 'المدينة *' : 'City *'}
                    </label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full h-10 bg-slate-950 border border-slate-700 rounded-lg px-3 text-xs sm:text-sm text-white leading-normal focus:outline-none focus:border-amber-500 cursor-pointer"
                    >
                      <option value="الرياض">الرياض</option>
                      <option value="جدة">جدة</option>
                      <option value="الدمام">الدمام</option>
                      <option value="الخبر">الخبر</option>
                      <option value="القصيم">القصيم / بريدة</option>
                      <option value="مكة المكرمة">مكة المكرمة</option>
                      <option value="المدينة المنورة">المدينة المنورة</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    {lang === 'ar' ? 'عنوان التوصيل (الحي، اسم الشارع، أو اسم الورشة) *' : 'Delivery Address *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. حي العقيق، شارع التحلية، ورشة الفحص الماسي"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Payment Methods */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                  {lang === 'ar' ? 'طريقة الدفع المعتمدة' : 'Payment Method'}
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('mada')}
                    className={`p-2 rounded-lg border text-center transition-colors cursor-pointer ${
                      paymentMethod === 'mada' 
                        ? 'bg-amber-500/10 border-amber-500 text-amber-300 font-bold' 
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    مدى / Mada
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('apple_pay')}
                    className={`p-2 rounded-lg border text-center transition-colors cursor-pointer ${
                      paymentMethod === 'apple_pay' 
                        ? 'bg-amber-500/10 border-amber-500 text-amber-300 font-bold' 
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    Apple Pay
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`p-2 rounded-lg border text-center transition-colors cursor-pointer ${
                      paymentMethod === 'cod' 
                        ? 'bg-amber-500/10 border-amber-500 text-amber-300 font-bold' 
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {lang === 'ar' ? 'الدفع عند الاستلام' : 'Cash on Delivery'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('tabby')}
                    className={`p-2 rounded-lg border text-center transition-colors cursor-pointer ${
                      paymentMethod === 'tabby' 
                        ? 'bg-amber-500/10 border-amber-500 text-amber-300 font-bold' 
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {lang === 'ar' ? 'تابي (4 دفعات)' : 'Tabby (4x)'}
                  </button>
                </div>

                {paymentMethod === 'apple_pay' && (
                  <div className="mt-2.5 p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between gap-2 font-bold text-white">
                      <span className="flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-amber-400" />
                        <span>{lang === 'ar' ? 'حالة Apple Pay (مدى / فيزا / ماستركارد)' : 'Apple Pay Status (SA / SAR)'}</span>
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] ${
                          applePayStatus?.configured && applePayDeviceReady
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {applePayStatus?.configured
                          ? applePayDeviceReady
                            ? lang === 'ar'
                              ? 'متاح الآن'
                              : 'Ready'
                            : lang === 'ar'
                            ? 'يتطلب Safari / iOS'
                            : 'Safari / iOS'
                          : lang === 'ar'
                          ? 'وضع الحجز'
                          : 'Booking Mode'}
                      </span>
                    </div>
                    <p className="text-slate-400 leading-relaxed flex items-start gap-1.5">
                      <Info className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        {applePayStatus?.configured
                          ? lang === 'ar'
                            ? 'بوابة Apple Pay موثقة. على أجهزة آيفون و Safari ستفتح نافذة Apple Pay مباشرة بعملة الريال السعودي.'
                            : 'Apple Pay Merchant ID is active. Safari/iOS will launch the native Apple Pay sheet.'
                          : lang === 'ar'
                          ? 'مسار التحقق /.well-known/apple-developer-merchantid-domain-association جاهز. لتفعيل الخصم الفوري لبطاقات مدى عبر Apple Pay، اربط شهادة التاجر من Apple Developer وبوابة الدفع السعودية (ميسر/هايبر باي)، وحتى ذلك الحين يتم تأكيد طلبك كحجز معتمد.'
                          : 'Apple Pay domain verification endpoint is ready. Link your Apple Merchant ID certificate via Moyasar/HyperPay for live card charging; orders currently confirm as verified reservations.'}
                      </span>
                    </p>
                  </div>
                )}

                {paymentNotice && (
                  <div className="mt-2 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-300">
                    {paymentNotice}
                  </div>
                )}
              </div>

            </div>

            {/* Total and Submit */}
            <div className="pt-4 border-t border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{lang === 'ar' ? 'قيمة القطع:' : 'Subtotal:'}</span>
                <span className="font-mono text-white font-bold">{subtotal.toLocaleString()} ر.س</span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{lang === 'ar' ? 'الشحن والتغليف المقاوم:' : 'Shipping & Packaging:'}</span>
                <span className="font-mono text-white font-bold">{shippingCost > 0 ? `${shippingCost} ر.س` : (lang === 'ar' ? 'مجاني' : 'Free')}</span>
              </div>
              <div className="flex items-center justify-between text-sm font-bold text-white pt-1 border-t border-slate-800/80">
                <span>{lang === 'ar' ? 'الإجمالي النهائي:' : 'Grand Total:'}</span>
                <span className="font-mono text-amber-400 text-lg tabular-nums">{grandTotal.toLocaleString()} ر.س</span>
              </div>

              {pdfExportNotice && (
                <div
                  className={`p-2.5 rounded-lg border text-xs ${
                    pdfExportNotice.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}
                >
                  {pdfExportNotice.message}
                </div>
              )}

              <PdfExportButton
                state={pdfExportState}
                progress={pdfProgress}
                onClick={() => handleExportPdf('checkout')}
                idleLabel={lang === 'ar' ? 'تصدير ملخص عرض السعر PDF' : 'Export Quotation PDF'}
                loadingLabel={lang === 'ar' ? 'جاري إنشاء الفاتورة...' : 'Generating Invoice...'}
                successLabel={lang === 'ar' ? 'تم تصدير الفاتورة!' : 'Invoice Exported!'}
                className="bg-slate-950 rounded-lg"
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetPdfFeedback();
                    setCheckoutStep('cart');
                  }}
                  className="px-3 py-2.5 text-xs text-slate-400 hover:text-white bg-slate-800 rounded-lg cursor-pointer"
                >
                  {lang === 'ar' ? 'رجوع' : 'Back'}
                </button>
                <button
                  type="submit"
                  disabled={paymentProcessing}
                  className={`flex-1 py-2.5 text-xs sm:text-sm font-extrabold rounded-lg transition-colors cursor-pointer shadow-lg ${
                    paymentMethod === 'apple_pay'
                      ? 'bg-black hover:bg-neutral-900 text-white border border-white/25'
                      : 'text-slate-950 bg-amber-500 hover:bg-amber-400'
                  }`}
                >
                  {paymentProcessing
                    ? lang === 'ar'
                      ? 'جاري فتح Apple Pay...'
                      : 'Opening Apple Pay...'
                    : paymentMethod === 'apple_pay'
                    ? lang === 'ar'
                      ? 'إتمام الدفع والحجز بـ Apple Pay'
                      : 'Pay & Reserve with Apple Pay'
                    : lang === 'ar'
                    ? 'تأكيد وشحن الطلب'
                    : 'Confirm & Place Order'}
                </button>
              </div>
            </div>

          </form>
        )}

        {/* View 3: Order Confirmation */}
        {checkoutStep === 'confirmed' && confirmedOrder && (
          <div className="p-6 text-center space-y-4 my-auto">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 border-2 border-emerald-500 flex items-center justify-center text-emerald-400 mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-xl font-extrabold text-white">
                {lang === 'ar' ? 'تم استلام وتأكيد طلبك بنجاح!' : 'Order Placed & Confirmed!'}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {lang === 'ar' ? 'رقم الشحنة والمطابقة بالتشليح:' : 'Tracking & Verification Code:'}
              </p>
              <span className="font-mono text-lg font-bold text-amber-400 block mt-1">
                {confirmedOrder.orderNumber}
              </span>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-left rtl:text-right space-y-2 text-xs text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-500">{lang === 'ar' ? 'العميل:' : 'Customer:'}</span>
                <span className="font-semibold text-white">{confirmedOrder.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{lang === 'ar' ? 'الوجهة:' : 'Destination:'}</span>
                <span className="text-white">{confirmedOrder.city}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{lang === 'ar' ? 'المبلغ الإجمالي:' : 'Total:'}</span>
                <span className="font-mono text-amber-400 font-bold">{confirmedOrder.total.toLocaleString()} ر.س</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{lang === 'ar' ? 'الضمان المعتمد:' : 'Warranty:'}</span>
                <span className="text-emerald-400 font-semibold">{lang === 'ar' ? '30 يوماً تجربة واسترجاع' : '30-Day Testing'}</span>
              </div>
            </div>

            {pdfExportNotice && (
              <div
                className={`p-2.5 rounded-lg border text-xs ${
                  pdfExportNotice.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {pdfExportNotice.message}
              </div>
            )}

            <div className="pt-2 space-y-2.5">
              <PdfExportButton
                state={pdfExportState}
                progress={pdfProgress}
                onClick={() => handleExportPdf('confirmed')}
                idleLabel={lang === 'ar' ? 'تحميل فاتورة الطلب (PDF)' : 'Download Invoice (PDF)'}
                loadingLabel={lang === 'ar' ? 'جاري تجهيز الفاتورة...' : 'Generating PDF...'}
                successLabel={lang === 'ar' ? 'تم تحميل الفاتورة!' : 'Invoice Downloaded!'}
                className="bg-slate-950"
              />

              <button
                type="button"
                onClick={() => {
                  setCheckoutStep('cart');
                  resetPdfFeedback();
                  onClose();
                  onOpenTracker();
                }}
                className="w-full py-3 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl transition-colors cursor-pointer"
              >
                {lang === 'ar' ? 'تم، تتبع الشحنة الآن' : 'Done, Track Order'}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
