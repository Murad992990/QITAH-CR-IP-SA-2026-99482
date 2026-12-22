import { jsPDF } from 'jspdf';
import { CartItem, OrderDetails } from '../types';

export interface QuotationLineItem {
  id: string;
  nameAr: string;
  nameEn: string;
  oemNumber: string;
  makeModelYear: string;
  yardName: string;
  grade: string;
  warrantyDays: number;
  unitPrice: number;
  quantity: number;
}

export interface ExportQuotationPdfInput {
  lang: 'ar' | 'en';
  statusMode: 'quotation' | 'checkout' | 'confirmed';
  quoteNumber?: string;
  issueDate?: string;
  items: QuotationLineItem[];
  subtotal: number;
  shippingCost: number | null;
  grandTotal: number;
  shippingMethod?: 'express' | 'pickup';
  paymentMethod?: 'mada' | 'apple_pay' | 'cod' | 'tabby';
  customerName?: string;
  phone?: string;
  city?: string;
  address?: string;
  onProgress?: (progress: number) => void;
}

export interface ExportQuotationPdfResult {
  success: boolean;
  filename: string;
  quoteNumber: string;
  pages: number;
}

const A4_WIDTH_PX = 1240;
const A4_HEIGHT_PX = 1754;
const MARGIN_X = 64;
const CONTENT_WIDTH = A4_WIDTH_PX - MARGIN_X * 2;
const FOOTER_RESERVE_PX = 120;

export function generateQuotationNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `QT-${y}${m}${d}-${suffix}`;
}

export function mapCartItemsToQuotation(items: CartItem[], lang: 'ar' | 'en'): QuotationLineItem[] {
  return items.map((item) => {
    const years = item.part.years?.length
      ? item.part.years.length > 1
        ? `${item.part.years[0]}–${item.part.years[item.part.years.length - 1]}`
        : String(item.part.years[0])
      : '';
    const yardTitle = lang === 'ar' ? item.part.yardNameAr : item.part.yardNameEn;
    const yardCity = lang === 'ar' ? item.part.yardCityAr : item.part.yardCityEn;
    return {
      id: item.part.id,
      nameAr: item.part.nameAr,
      nameEn: item.part.nameEn,
      oemNumber: item.part.oemNumber,
      makeModelYear: `${item.part.make} ${item.part.model}${years ? ` (${years})` : ''}`.trim(),
      yardName: yardCity ? `${yardTitle} · ${yardCity}` : yardTitle,
      grade: item.part.grade,
      warrantyDays: item.selectedWarrantyDays || item.part.warrantyDays || 30,
      unitPrice: item.part.price + item.warrantyExtraPrice,
      quantity: item.quantity,
    };
  });
}

export function mapConfirmedOrderToQuotation(order: OrderDetails): QuotationLineItem[] {
  return order.items.map((item) => ({
    id: item.id,
    nameAr: item.partName,
    nameEn: item.partName,
    oemNumber: item.oemNumber,
    makeModelYear: '',
    yardName: item.yardName,
    grade: item.grade,
    warrantyDays: 30,
    unitPrice: item.price,
    quantity: item.quantity,
  }));
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4
): string[] {
  const clean = (text || '').trim();
  if (!clean) return ['—'];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        // Hard-break single long token
        let slice = '';
        for (const ch of word) {
          if (ctx.measureText(slice + ch).width <= maxWidth) {
            slice += ch;
          } else {
            lines.push(slice);
            slice = ch;
          }
        }
        current = slice;
      }
      if (lines.length >= maxLines) break;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.length > 0 ? lines : ['—'];
}

function formatPaymentLabel(
  method: ExportQuotationPdfInput['paymentMethod'],
  lang: 'ar' | 'en'
): string {
  switch (method) {
    case 'mada':
      return lang === 'ar' ? 'بطاقة مدى / Mada' : 'Mada Debit Card';
    case 'apple_pay':
      return 'Apple Pay';
    case 'cod':
      return lang === 'ar' ? 'الدفع عند الاستلام' : 'Cash on Delivery';
    case 'tabby':
      return lang === 'ar' ? 'تابي (4 دفعات)' : 'Tabby (4 Installments)';
    default:
      return lang === 'ar' ? 'يُحدد عند إتمام الطلب' : 'Selected at Checkout';
  }
}

export async function exportQuotationPdf(
  input: ExportQuotationPdfInput
): Promise<ExportQuotationPdfResult> {
  const reportProgress = async (pct: number) => {
    input.onProgress?.(Math.max(0, Math.min(100, Math.round(pct))));
    await new Promise<void>((resolve) => {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => resolve());
      } else {
        setTimeout(resolve, 16);
      }
    });
  };

  await reportProgress(15);

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready.catch(() => undefined);
  }

  await reportProgress(28);

  const isAr = input.lang === 'ar';
  const quoteNumber = input.quoteNumber || generateQuotationNumber();
  const issueDate = input.issueDate || new Date().toISOString().split('T')[0];
  const issueTime = new Date().toLocaleTimeString(isAr ? 'ar-SA' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const fontPrimary = isAr
    ? "'Cairo', 'IBM Plex Sans Arabic', sans-serif"
    : "'Plus Jakarta Sans', 'Cairo', sans-serif";
  const fontMono = "'JetBrains Mono', 'Space Mono', monospace";

  const pages: HTMLCanvasElement[] = [];

  const createNewPage = (): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } => {
    const canvas = document.createElement('canvas');
    canvas.width = A4_WIDTH_PX;
    canvas.height = A4_HEIGHT_PX;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }
    // Crisp A4 white sheet
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, A4_WIDTH_PX, A4_HEIGHT_PX);
    pages.push(canvas);
    return { canvas, ctx };
  };

  const drawText = (
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    options: {
      font?: string;
      color?: string;
      align?: CanvasTextAlign;
      dir?: CanvasDirection;
      baseline?: CanvasTextBaseline;
    } = {}
  ) => {
    ctx.save();
    ctx.font = options.font || `700 18px ${fontPrimary}`;
    ctx.fillStyle = options.color || '#0f172a';
    ctx.textAlign = options.align || (isAr ? 'right' : 'left');
    ctx.direction = options.dir || (isAr ? 'rtl' : 'ltr');
    ctx.textBaseline = options.baseline || 'top';
    ctx.fillText(text, x, y);
    ctx.restore();
  };

  const drawFirstPageHeader = (ctx: CanvasRenderingContext2D): number => {
    // Obsidian Banner Header
    drawRoundedRect(ctx, MARGIN_X, 44, CONTENT_WIDTH, 168, 18);
    ctx.fillStyle = '#0c0d12';
    ctx.fill();

    // Amber top accent bar
    drawRoundedRect(ctx, MARGIN_X, 44, CONTENT_WIDTH, 8, 4);
    ctx.fillStyle = '#ffb800';
    ctx.fill();

    const titleText = isAr ? 'قطعة | بوصلة قطع الغيار والتشاليح' : 'QITAH | Parts Compass';
    const docBadge =
      input.statusMode === 'confirmed'
        ? isAr
          ? 'فاتورة طلب معتمدة'
          : 'CONFIRMED ORDER INVOICE'
        : isAr
        ? 'عرض سعر / فاتورة مبدئية'
        : 'PARTS QUOTATION INVOICE';

    if (isAr) {
      drawText(ctx, titleText, MARGIN_X + CONTENT_WIDTH - 28, 74, {
        font: `900 30px ${fontPrimary}`,
        color: '#ffffff',
        align: 'right',
        dir: 'rtl',
      });
      drawText(
        ctx,
        'QITAH.NET — منصة قطع الغيار المفحوصة والتشاليح المعتمدة',
        MARGIN_X + CONTENT_WIDTH - 28,
        118,
        {
          font: `600 16px ${fontPrimary}`,
          color: '#cbd5e1',
          align: 'right',
          dir: 'rtl',
        }
      );
      drawText(
        ctx,
        'المالك وحقوق الملكية: خالد الزهراني (0500606601) · استعلامات: مراد الزهراني (0507738454)',
        MARGIN_X + CONTENT_WIDTH - 28,
        152,
        {
          font: `600 14px ${fontPrimary}`,
          color: '#fbbf24',
          align: 'right',
          dir: 'rtl',
        }
      );

      // Left badge pill inside banner
      drawRoundedRect(ctx, MARGIN_X + 26, 74, 290, 44, 10);
      ctx.fillStyle = 'rgba(255, 184, 0, 0.16)';
      ctx.fill();
      ctx.strokeStyle = '#ffb800';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      drawText(ctx, docBadge, MARGIN_X + 26 + 145, 86, {
        font: `800 18px ${fontPrimary}`,
        color: '#ffb800',
        align: 'center',
        dir: 'rtl',
      });

      drawText(ctx, `# ${quoteNumber}`, MARGIN_X + 26, 134, {
        font: `700 18px ${fontMono}`,
        color: '#ffffff',
        align: 'left',
        dir: 'ltr',
      });
      drawText(ctx, `${issueDate}  ${issueTime}`, MARGIN_X + 26, 162, {
        font: `600 14px ${fontMono}`,
        color: '#94a3b8',
        align: 'left',
        dir: 'ltr',
      });
    } else {
      drawText(ctx, titleText, MARGIN_X + 28, 74, {
        font: `900 28px ${fontPrimary}`,
        color: '#ffffff',
        align: 'left',
        dir: 'ltr',
      });
      drawText(
        ctx,
        'QITAH.NET — Certified Salvage Yards & Inspected Auto Parts',
        MARGIN_X + 28,
        116,
        {
          font: `600 15px ${fontPrimary}`,
          color: '#cbd5e1',
          align: 'left',
          dir: 'ltr',
        }
      );
      drawText(
        ctx,
        'Owner: Khaled Al-Zahrani (0500606601) · Inquiries: Murad Al-Zahrani (0507738454)',
        MARGIN_X + 28,
        152,
        {
          font: `600 14px ${fontPrimary}`,
          color: '#fbbf24',
          align: 'left',
          dir: 'ltr',
        }
      );

      drawRoundedRect(ctx, MARGIN_X + CONTENT_WIDTH - 320, 74, 294, 44, 10);
      ctx.fillStyle = 'rgba(255, 184, 0, 0.16)';
      ctx.fill();
      ctx.strokeStyle = '#ffb800';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      drawText(ctx, docBadge, MARGIN_X + CONTENT_WIDTH - 320 + 147, 87, {
        font: `800 15px ${fontPrimary}`,
        color: '#ffb800',
        align: 'center',
        dir: 'ltr',
      });

      drawText(ctx, `# ${quoteNumber}`, MARGIN_X + CONTENT_WIDTH - 26, 134, {
        font: `700 18px ${fontMono}`,
        color: '#ffffff',
        align: 'right',
        dir: 'ltr',
      });
      drawText(ctx, `${issueDate}  ${issueTime}`, MARGIN_X + CONTENT_WIDTH - 26, 162, {
        font: `600 14px ${fontMono}`,
        color: '#94a3b8',
        align: 'right',
        dir: 'ltr',
      });
    }

    // Two Info Cards (Customer / Delivery & Quotation Metadata)
    const cardTop = 232;
    const cardHeight = 148;
    const halfW = (CONTENT_WIDTH - 20) / 2;

    const rightCardX = isAr ? MARGIN_X + halfW + 20 : MARGIN_X;
    const leftCardX = isAr ? MARGIN_X : MARGIN_X + halfW + 20;

    // Customer Card
    drawRoundedRect(ctx, rightCardX, cardTop, halfW, cardHeight, 14);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Order/Quote Meta Card
    drawRoundedRect(ctx, leftCardX, cardTop, halfW, cardHeight, 14);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const cName =
      input.customerName?.trim() ||
      (isAr ? 'عميل عرض السعر (مسودة السلة)' : 'Quotation Recipient (Cart Draft)');
    const cPhone = input.phone?.trim() || (isAr ? 'غير محدد بعد' : 'Not specified yet');
    const cCity = input.city?.trim() || (isAr ? 'الرياض (افتراضي)' : 'Riyadh (Default)');
    const cAddress = input.address?.trim() || (isAr ? 'يُحدد عند إتمام الشحن' : 'Provided at checkout');

    const shippingLabel =
      input.shippingCost === null
        ? isAr
          ? 'يُحدد لاحقاً (65 ر.س توصيل / مجاني استلام)'
          : 'Calculated at checkout (65 SAR / Free pickup)'
        : input.shippingMethod === 'pickup'
        ? isAr
          ? 'استلام مباشر من التشليح (مجاني)'
          : 'Yard Pickup (Free)'
        : isAr
        ? 'توصيل سريع لباب الورشة (65 ر.س)'
        : 'Express Delivery (65 SAR)';

    const paymentLabel = formatPaymentLabel(input.paymentMethod, input.lang);
    const totalUnits = input.items.reduce((sum, i) => sum + i.quantity, 0);

    if (isAr) {
      const rx = rightCardX + halfW - 20;
      drawText(ctx, 'بيانات العميل والتسليم', rx, cardTop + 16, {
        font: `800 17px ${fontPrimary}`,
        color: '#b45309',
        align: 'right',
      });
      drawText(ctx, `الاسم: ${cName}`, rx, cardTop + 48, {
        font: `700 15px ${fontPrimary}`,
        color: '#0f172a',
        align: 'right',
      });
      drawText(ctx, `الجوال: ${cPhone}   ·   المدينة: ${cCity}`, rx, cardTop + 78, {
        font: `600 14px ${fontPrimary}`,
        color: '#334155',
        align: 'right',
      });
      drawText(ctx, `العنوان: ${cAddress.slice(0, 48)}`, rx, cardTop + 108, {
        font: `600 14px ${fontPrimary}`,
        color: '#475569',
        align: 'right',
      });

      const lx = leftCardX + halfW - 20;
      drawText(ctx, 'تفاصيل عرض السعر', lx, cardTop + 16, {
        font: `800 17px ${fontPrimary}`,
        color: '#b45309',
        align: 'right',
      });
      drawText(ctx, `المرجع: ${quoteNumber}   ·   الأصناف: ${input.items.length} (${totalUnits} قطعة)`, lx, cardTop + 48, {
        font: `700 15px ${fontPrimary}`,
        color: '#0f172a',
        align: 'right',
      });
      drawText(ctx, `الشحن: ${shippingLabel}`, lx, cardTop + 78, {
        font: `600 14px ${fontPrimary}`,
        color: '#334155',
        align: 'right',
      });
      drawText(ctx, `الدفع: ${paymentLabel}   ·   الصلاحية: 48 ساعة`, lx, cardTop + 108, {
        font: `600 14px ${fontPrimary}`,
        color: '#475569',
        align: 'right',
      });
    } else {
      const lx = rightCardX + 20;
      drawText(ctx, 'Customer & Delivery Info', lx, cardTop + 16, {
        font: `800 16px ${fontPrimary}`,
        color: '#b45309',
        align: 'left',
      });
      drawText(ctx, `Customer: ${cName}`, lx, cardTop + 48, {
        font: `700 15px ${fontPrimary}`,
        color: '#0f172a',
        align: 'left',
      });
      drawText(ctx, `Phone: ${cPhone}   ·   City: ${cCity}`, lx, cardTop + 78, {
        font: `600 14px ${fontPrimary}`,
        color: '#334155',
        align: 'left',
      });
      drawText(ctx, `Address: ${cAddress.slice(0, 48)}`, lx, cardTop + 108, {
        font: `600 14px ${fontPrimary}`,
        color: '#475569',
        align: 'left',
      });

      const rx = leftCardX + 20;
      drawText(ctx, 'Quotation Summary Info', rx, cardTop + 16, {
        font: `800 16px ${fontPrimary}`,
        color: '#b45309',
        align: 'left',
      });
      drawText(ctx, `Ref: ${quoteNumber}   ·   Items: ${input.items.length} (${totalUnits} units)`, rx, cardTop + 48, {
        font: `700 15px ${fontPrimary}`,
        color: '#0f172a',
        align: 'left',
      });
      drawText(ctx, `Shipping: ${shippingLabel}`, rx, cardTop + 78, {
        font: `600 14px ${fontPrimary}`,
        color: '#334155',
        align: 'left',
      });
      drawText(ctx, `Payment: ${paymentLabel}   ·   Valid: 48 Hours`, rx, cardTop + 108, {
        font: `600 14px ${fontPrimary}`,
        color: '#475569',
        align: 'left',
      });
    }

    return cardTop + cardHeight + 24;
  };

  const drawContinuationHeader = (ctx: CanvasRenderingContext2D): number => {
    drawRoundedRect(ctx, MARGIN_X, 44, CONTENT_WIDTH, 66, 12);
    ctx.fillStyle = '#0c0d12';
    ctx.fill();
    if (isAr) {
      drawText(
        ctx,
        `قطعة | تابع عرض السعر (${quoteNumber})`,
        MARGIN_X + CONTENT_WIDTH - 22,
        66,
        { font: `800 18px ${fontPrimary}`, color: '#ffffff', align: 'right' }
      );
      drawText(ctx, issueDate, MARGIN_X + 22, 68, {
        font: `600 15px ${fontMono}`,
        color: '#fbbf24',
        align: 'left',
        dir: 'ltr',
      });
    } else {
      drawText(ctx, `QITAH | Quotation Continuation (${quoteNumber})`, MARGIN_X + 22, 66, {
        font: `800 18px ${fontPrimary}`,
        color: '#ffffff',
        align: 'left',
      });
      drawText(ctx, issueDate, MARGIN_X + CONTENT_WIDTH - 22, 68, {
        font: `600 15px ${fontMono}`,
        color: '#fbbf24',
        align: 'right',
        dir: 'ltr',
      });
    }
    return 132;
  };

  // Column layout helper (supports RTL & LTR cleanly)
  // Widths sum to CONTENT_WIDTH (1112px):
  // Index: 48 | Part & Yard: 460 | OEM & Grade: 214 | Qty: 70 | Unit Price: 150 | Total: 170
  const drawTableHeader = (ctx: CanvasRenderingContext2D, y: number): number => {
    drawRoundedRect(ctx, MARGIN_X, y, CONTENT_WIDTH, 48, 10);
    ctx.fillStyle = '#1e293b';
    ctx.fill();

    if (isAr) {
      drawText(ctx, '#', MARGIN_X + CONTENT_WIDTH - 24, y + 14, {
        font: `800 15px ${fontPrimary}`,
        color: '#fbbf24',
        align: 'center',
      });
      drawText(ctx, 'القطعة / التشليح والضمان', MARGIN_X + CONTENT_WIDTH - 56, y + 14, {
        font: `800 15px ${fontPrimary}`,
        color: '#ffffff',
        align: 'right',
      });
      drawText(ctx, 'رقم القطعة OEM والدرجة', MARGIN_X + 390 + 190, y + 14, {
        font: `800 15px ${fontPrimary}`,
        color: '#ffffff',
        align: 'right',
      });
      drawText(ctx, 'الكمية', MARGIN_X + 320 + 35, y + 14, {
        font: `800 15px ${fontPrimary}`,
        color: '#ffffff',
        align: 'center',
      });
      drawText(ctx, 'سعر الوحدة', MARGIN_X + 170 + 75, y + 14, {
        font: `800 15px ${fontPrimary}`,
        color: '#ffffff',
        align: 'center',
      });
      drawText(ctx, 'الإجمالي (ر.س)', MARGIN_X + 20, y + 14, {
        font: `800 15px ${fontPrimary}`,
        color: '#fbbf24',
        align: 'left',
      });
    } else {
      drawText(ctx, '#', MARGIN_X + 24, y + 15, {
        font: `800 14px ${fontPrimary}`,
        color: '#fbbf24',
        align: 'center',
      });
      drawText(ctx, 'Part Description & Salvage Yard', MARGIN_X + 56, y + 15, {
        font: `800 14px ${fontPrimary}`,
        color: '#ffffff',
        align: 'left',
      });
      drawText(ctx, 'OEM Number & Grade', MARGIN_X + 520, y + 15, {
        font: `800 14px ${fontPrimary}`,
        color: '#ffffff',
        align: 'left',
      });
      drawText(ctx, 'Qty', MARGIN_X + 760, y + 15, {
        font: `800 14px ${fontPrimary}`,
        color: '#ffffff',
        align: 'center',
      });
      drawText(ctx, 'Unit (SAR)', MARGIN_X + 875, y + 15, {
        font: `800 14px ${fontPrimary}`,
        color: '#ffffff',
        align: 'center',
      });
      drawText(ctx, 'Line Total', MARGIN_X + CONTENT_WIDTH - 20, y + 15, {
        font: `800 14px ${fontPrimary}`,
        color: '#fbbf24',
        align: 'right',
      });
    }

    return y + 56;
  };

  let { ctx } = createNewPage();
  let y = drawFirstPageHeader(ctx);
  y = drawTableHeader(ctx, y);
  await reportProgress(38);

  const totalItemsCount = Math.max(input.items.length, 1);
  for (let index = 0; index < input.items.length; index++) {
    const item = input.items[index];
    const partTitle = isAr ? item.nameAr : item.nameEn || item.nameAr;
    const subParts: string[] = [];
    if (item.makeModelYear) subParts.push(item.makeModelYear);
    if (item.yardName) subParts.push(item.yardName);
    subParts.push(isAr ? `ضمان ${item.warrantyDays} يوماً` : `${item.warrantyDays}d Warranty`);
    const subText = subParts.join(' · ');

    ctx.save();
    ctx.font = `800 16px ${fontPrimary}`;
    const titleLines = wrapTextLines(ctx, partTitle, 430, 2);
    ctx.font = `600 13px ${fontPrimary}`;
    const subLines = wrapTextLines(ctx, subText, 430, 2);
    ctx.restore();

    const rowHeight = Math.max(76, 20 + titleLines.length * 24 + subLines.length * 20 + 14);

    if (y + rowHeight > A4_HEIGHT_PX - FOOTER_RESERVE_PX) {
      ({ ctx } = createNewPage());
      y = drawContinuationHeader(ctx);
      y = drawTableHeader(ctx, y);
    }

    // Alternating row tint
    drawRoundedRect(ctx, MARGIN_X, y, CONTENT_WIDTH, rowHeight - 6, 8);
    ctx.fillStyle = index % 2 === 0 ? '#ffffff' : '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.stroke();

    const lineTotal = item.unitPrice * item.quantity;

    if (isAr) {
      // Index
      drawText(ctx, String(index + 1), MARGIN_X + CONTENT_WIDTH - 24, y + 18, {
        font: `700 15px ${fontMono}`,
        color: '#64748b',
        align: 'center',
        dir: 'ltr',
      });

      // Part name & subtitle
      let textY = y + 14;
      for (const line of titleLines) {
        drawText(ctx, line, MARGIN_X + CONTENT_WIDTH - 56, textY, {
          font: `800 16px ${fontPrimary}`,
          color: '#0f172a',
          align: 'right',
        });
        textY += 24;
      }
      for (const line of subLines) {
        drawText(ctx, line, MARGIN_X + CONTENT_WIDTH - 56, textY, {
          font: `600 13px ${fontPrimary}`,
          color: '#475569',
          align: 'right',
        });
        textY += 20;
      }

      // OEM & Grade
      drawText(ctx, item.oemNumber || 'N/A', MARGIN_X + 390 + 190, y + 16, {
        font: `700 14px ${fontMono}`,
        color: '#0f172a',
        align: 'right',
        dir: 'ltr',
      });
      drawText(ctx, item.grade || 'Grade A', MARGIN_X + 390 + 190, y + 40, {
        font: `700 13px ${fontPrimary}`,
        color: '#047857',
        align: 'right',
      });

      // Quantity
      drawText(ctx, String(item.quantity), MARGIN_X + 320 + 35, y + 24, {
        font: `700 16px ${fontMono}`,
        color: '#0f172a',
        align: 'center',
        dir: 'ltr',
      });

      // Unit Price
      drawText(ctx, item.unitPrice.toLocaleString(), MARGIN_X + 170 + 75, y + 24, {
        font: `700 15px ${fontMono}`,
        color: '#334155',
        align: 'center',
        dir: 'ltr',
      });

      // Line Total
      drawText(ctx, `${lineTotal.toLocaleString()} SAR`, MARGIN_X + 20, y + 24, {
        font: `700 16px ${fontMono}`,
        color: '#b45309',
        align: 'left',
        dir: 'ltr',
      });
    } else {
      drawText(ctx, String(index + 1), MARGIN_X + 24, y + 18, {
        font: `700 15px ${fontMono}`,
        color: '#64748b',
        align: 'center',
      });

      let textY = y + 14;
      for (const line of titleLines) {
        drawText(ctx, line, MARGIN_X + 56, textY, {
          font: `800 16px ${fontPrimary}`,
          color: '#0f172a',
          align: 'left',
        });
        textY += 24;
      }
      for (const line of subLines) {
        drawText(ctx, line, MARGIN_X + 56, textY, {
          font: `600 13px ${fontPrimary}`,
          color: '#475569',
          align: 'left',
        });
        textY += 20;
      }

      drawText(ctx, item.oemNumber || 'N/A', MARGIN_X + 520, y + 16, {
        font: `700 14px ${fontMono}`,
        color: '#0f172a',
        align: 'left',
      });
      drawText(ctx, item.grade || 'Grade A', MARGIN_X + 520, y + 40, {
        font: `700 13px ${fontPrimary}`,
        color: '#047857',
        align: 'left',
      });

      drawText(ctx, String(item.quantity), MARGIN_X + 760, y + 24, {
        font: `700 16px ${fontMono}`,
        color: '#0f172a',
        align: 'center',
      });

      drawText(ctx, item.unitPrice.toLocaleString(), MARGIN_X + 875, y + 24, {
        font: `700 15px ${fontMono}`,
        color: '#334155',
        align: 'center',
      });

      drawText(ctx, `${lineTotal.toLocaleString()} SAR`, MARGIN_X + CONTENT_WIDTH - 20, y + 24, {
        font: `700 16px ${fontMono}`,
        color: '#b45309',
        align: 'right',
      });
    }

    y += rowHeight;
    await reportProgress(38 + ((index + 1) / totalItemsCount) * 36);
  }

  // Quotation Summary Box + Guarantee Terms
  const summaryBlockHeight = 250;
  if (y + summaryBlockHeight + 24 > A4_HEIGHT_PX - FOOTER_RESERVE_PX) {
    ({ ctx } = createNewPage());
    y = drawContinuationHeader(ctx);
  }

  y += 18;
  const summaryWidth = 480;
  const notesWidth = CONTENT_WIDTH - summaryWidth - 20;
  const summaryX = isAr ? MARGIN_X : MARGIN_X + notesWidth + 20;
  const notesX = isAr ? MARGIN_X + summaryWidth + 20 : MARGIN_X;

  // Notes & Guarantee Box
  drawRoundedRect(ctx, notesX, y, notesWidth, 214, 14);
  ctx.fillStyle = '#fffbeb';
  ctx.fill();
  ctx.strokeStyle = '#fcd34d';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (isAr) {
    const nx = notesX + notesWidth - 22;
    drawText(ctx, 'شروط عرض السعر وضمان الفحص', nx, y + 18, {
      font: `800 17px ${fontPrimary}`,
      color: '#92400e',
      align: 'right',
    });
    const terms = [
      '• يشمل عرض السعر فحص المطابقة ومستوى النظافة قبل الشحن.',
      '• ضمان تجربة واسترجاع وفق المدة المحددة لكل قطعة (30 يوماً فأكثر).',
      '• الأسعار بالريال السعودي وصالحة لمدة 48 ساعة أو حتى نفاد القطعة.',
      '• عمولة الأمانة للمنصة: 3% للتشاليح و 1.5% للأفراد عند إتمام البيع.',
    ];
    terms.forEach((line, idx) => {
      drawText(ctx, line, nx, y + 56 + idx * 34, {
        font: `600 14px ${fontPrimary}`,
        color: '#451a03',
        align: 'right',
      });
    });
  } else {
    const nx = notesX + 22;
    drawText(ctx, 'Quotation Terms & Inspection Guarantee', nx, y + 18, {
      font: `800 16px ${fontPrimary}`,
      color: '#92400e',
      align: 'left',
    });
    const terms = [
      '• Pre-dispatch VIN & cleanliness inspection included free of charge.',
      '• Testing & return warranty applies per item (30+ days standard).',
      '• Prices in Saudi Riyals (SAR), valid for 48 hours subject to stock.',
      '• Platform trust commission: 3% for salvage yards, 1.5% for individuals.',
    ];
    terms.forEach((line, idx) => {
      drawText(ctx, line, nx, y + 56 + idx * 34, {
        font: `600 13px ${fontPrimary}`,
        color: '#451a03',
        align: 'left',
      });
    });
  }

  // Totals Summary Box
  drawRoundedRect(ctx, summaryX, y, summaryWidth, 214, 14);
  ctx.fillStyle = '#0c0d12';
  ctx.fill();
  ctx.strokeStyle = '#ffb800';
  ctx.lineWidth = 2;
  ctx.stroke();

  const shippingDisplay =
    input.shippingCost === null
      ? isAr
        ? 'عند اختيار الشحن'
        : 'TBD at checkout'
      : input.shippingCost === 0
      ? isAr
        ? 'مجاني (0 ر.س)'
        : 'Free (0 SAR)'
      : `${input.shippingCost.toLocaleString()} SAR`;

  const totalUnitsCount = input.items.reduce((acc, i) => acc + i.quantity, 0);

  if (isAr) {
    const labelX = summaryX + summaryWidth - 24;
    const valX = summaryX + 24;

    drawText(ctx, `عدد القطع (${totalUnitsCount} وحدة):`, labelX, y + 22, {
      font: `600 15px ${fontPrimary}`,
      color: '#cbd5e1',
      align: 'right',
    });
    drawText(ctx, `${input.items.length} صنف / ${totalUnitsCount} قطعة`, valX, y + 22, {
      font: `700 15px ${fontPrimary}`,
      color: '#ffffff',
      align: 'left',
    });

    drawText(ctx, 'المجموع الفرعي للقطع:', labelX, y + 58, {
      font: `600 15px ${fontPrimary}`,
      color: '#cbd5e1',
      align: 'right',
    });
    drawText(ctx, `${input.subtotal.toLocaleString()} SAR`, valX, y + 58, {
      font: `700 16px ${fontMono}`,
      color: '#ffffff',
      align: 'left',
      dir: 'ltr',
    });

    drawText(ctx, 'فحص وضمان الاسترجاع:', labelX, y + 94, {
      font: `600 15px ${fontPrimary}`,
      color: '#cbd5e1',
      align: 'right',
    });
    drawText(ctx, 'مشمول مجاناً', valX, y + 94, {
      font: `700 15px ${fontPrimary}`,
      color: '#34d399',
      align: 'left',
    });

    drawText(ctx, 'رسوم الشحن والتغليف:', labelX, y + 128, {
      font: `600 15px ${fontPrimary}`,
      color: '#cbd5e1',
      align: 'right',
    });
    drawText(ctx, shippingDisplay, valX, y + 128, {
      font: `700 15px ${fontPrimary}`,
      color: '#ffffff',
      align: 'left',
    });

    // Divider line
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(summaryX + 22, y + 160);
    ctx.lineTo(summaryX + summaryWidth - 22, y + 160);
    ctx.stroke();

    drawText(ctx, 'الإجمالي التقديري:', labelX, y + 174, {
      font: `900 19px ${fontPrimary}`,
      color: '#ffffff',
      align: 'right',
    });
    drawText(ctx, `${input.grandTotal.toLocaleString()} SAR`, valX, y + 174, {
      font: `700 22px ${fontMono}`,
      color: '#ffb800',
      align: 'left',
      dir: 'ltr',
    });
  } else {
    const labelX = summaryX + 24;
    const valX = summaryX + summaryWidth - 24;

    drawText(ctx, `Line Items (${totalUnitsCount} units):`, labelX, y + 22, {
      font: `600 14px ${fontPrimary}`,
      color: '#cbd5e1',
      align: 'left',
    });
    drawText(ctx, `${input.items.length} items / ${totalUnitsCount} pcs`, valX, y + 22, {
      font: `700 14px ${fontPrimary}`,
      color: '#ffffff',
      align: 'right',
    });

    drawText(ctx, 'Parts Subtotal:', labelX, y + 58, {
      font: `600 14px ${fontPrimary}`,
      color: '#cbd5e1',
      align: 'left',
    });
    drawText(ctx, `${input.subtotal.toLocaleString()} SAR`, valX, y + 58, {
      font: `700 16px ${fontMono}`,
      color: '#ffffff',
      align: 'right',
    });

    drawText(ctx, 'Testing & Return Guarantee:', labelX, y + 94, {
      font: `600 14px ${fontPrimary}`,
      color: '#cbd5e1',
      align: 'left',
    });
    drawText(ctx, 'Included Free', valX, y + 94, {
      font: `700 14px ${fontPrimary}`,
      color: '#34d399',
      align: 'right',
    });

    drawText(ctx, 'Shipping & Packaging:', labelX, y + 128, {
      font: `600 14px ${fontPrimary}`,
      color: '#cbd5e1',
      align: 'left',
    });
    drawText(ctx, shippingDisplay, valX, y + 128, {
      font: `700 14px ${fontPrimary}`,
      color: '#ffffff',
      align: 'right',
    });

    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(summaryX + 22, y + 160);
    ctx.lineTo(summaryX + summaryWidth - 22, y + 160);
    ctx.stroke();

    drawText(ctx, 'Quotation Total:', labelX, y + 174, {
      font: `900 18px ${fontPrimary}`,
      color: '#ffffff',
      align: 'left',
    });
    drawText(ctx, `${input.grandTotal.toLocaleString()} SAR`, valX, y + 174, {
      font: `700 22px ${fontMono}`,
      color: '#ffb800',
      align: 'right',
    });
  }

  // Paint consistent footers across all generated pages
  const totalPages = pages.length;
  pages.forEach((pageCanvas, idx) => {
    const pCtx = pageCanvas.getContext('2d');
    if (!pCtx) return;

    const footerY = A4_HEIGHT_PX - 82;
    pCtx.strokeStyle = '#cbd5e1';
    pCtx.lineWidth = 1.5;
    pCtx.beginPath();
    pCtx.moveTo(MARGIN_X, footerY);
    pCtx.lineTo(MARGIN_X + CONTENT_WIDTH, footerY);
    pCtx.stroke();

    const pageLabel = isAr
      ? `صفحة ${idx + 1} من ${totalPages}`
      : `Page ${idx + 1} of ${totalPages}`;
    const copyrightLine = isAr
      ? 'جميع الحقوق الفكرية محفوظة للمالك خالد الزهراني — QITAH-CR-IP-SA-2026-99482 · QITAH.NET'
      : 'All IP rights reserved to Khaled Al-Zahrani — QITAH-CR-IP-SA-2026-99482 · QITAH.NET';

    if (isAr) {
      drawText(pCtx, copyrightLine, MARGIN_X + CONTENT_WIDTH, footerY + 18, {
        font: `600 13px ${fontPrimary}`,
        color: '#475569',
        align: 'right',
      });
      drawText(pCtx, pageLabel, MARGIN_X, footerY + 18, {
        font: `700 13px ${fontPrimary}`,
        color: '#0f172a',
        align: 'left',
      });
    } else {
      drawText(pCtx, copyrightLine, MARGIN_X, footerY + 18, {
        font: `600 13px ${fontPrimary}`,
        color: '#475569',
        align: 'left',
      });
      drawText(pCtx, pageLabel, MARGIN_X + CONTENT_WIDTH, footerY + 18, {
        font: `700 13px ${fontPrimary}`,
        color: '#0f172a',
        align: 'right',
      });
    }
  });

  await reportProgress(86);

  // Assemble A4 jsPDF document
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  for (let idx = 0; idx < pages.length; idx++) {
    const pageCanvas = pages[idx];
    if (idx > 0) pdf.addPage();
    const imgData = pageCanvas.toDataURL('image/jpeg', 0.94);
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    await reportProgress(88 + ((idx + 1) / Math.max(pages.length, 1)) * 10);
  }

  const safeRef = quoteNumber.replace(/[^a-zA-Z0-9_-]/g, '');
  const prefix = input.statusMode === 'confirmed' ? 'qitah-invoice' : 'qitah-quotation';
  const filename = `${prefix}-${safeRef}.pdf`;
  pdf.save(filename);
  await reportProgress(100);

  return {
    success: true,
    filename,
    quoteNumber,
    pages: totalPages,
  };
}
