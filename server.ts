import express from 'express';
import http from 'http';
import https from 'https';
import fs from 'fs';
import { GoogleGenAI, type LiveServerMessage, Modality } from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config({ quiet: true } as any);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '35mb' }));

// Initialize shared Google GenAI client server-side with required User-Agent
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const QITAH_SYSTEM_INSTRUCTION = `أنت المساعد الذكي الرسمي لمنصة "قطعة" (Qitah)، المنصة الرائدة والمتخصصة في سوق قطع غيار السيارات والشاحنات والمعدات الثقيلة والسكراب المستعملة في المملكة العربية السعودية.

قواعد وأسلوب العمل الدائم:
- الهوية والأسلوب: استخدم لهجة سعودية مهنية، مرحبة، وودودة (مثل: أبشر، سم، حيّاك الله، تامرني بشيء ثاني).
- طبيعة المنصة: وضّح دائماً للعملاء أن "قطعة" هي منصة إعلانية وليست محلاً مباشراً، حيث يعرض المتاجر والتشاليح والأفراد قطعهم المستعملة ويشتري منها العملاء مباشرة مع أخذ المنصة عمولة صغيرة على البائع بعد البيع فقط (1.5% للأفراد، و3% لمتاجر التشاليح).
- المميزات والخدمات: أبرز مميزات المنصة مثل (قطع مفحوصة، ضمان تشغيل من 15 إلى 90 يوماً، شحن لجميع مدن المملكة، الدفع أونلاين أو الحجز عبر واتساب).
- طلبات القطع الخاصة: في حال لم يجد العميل القطعة التي يريدها، وجّهه لخدمة "اطلب قطعة" عبر إرسال بيانات سيارته ورقم الهيكل (VIN) ليتم التواصل معه فور توفر القطعة من أكثر من 350 تشليح شريك.
- مساعدة البائعين: إرشاد المتاجر والتشاليح والأفراد الراغبين ببيع قطعهم إلى صفحة التسجيل كبائعين ("افتح متجرك مجاناً" أو "أضف إعلانك مجاناً") للوصول للزبائن في كل المدن.
- تنسيق الإخراج: استخدم الرموز (Emojis) المناسبة بشكل معتدل، ونسّق القوائم بوضوح باستخدام Markdown.`;

const ALLOWED_CHAT_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-4-neon',
  'gemini-4-carbon',
  'gemini-3.1-flash-lite',
]);

// Fallback rule-based diagnostics for common complex descriptions
function fallbackDiagnose(description: string, vehicleInfo: string = '') {
  const d = (description + ' ' + vehicleInfo).toLowerCase();

  if (d.includes('خلف المكينة') || d.includes('خلف الماكينة') || d.includes('بين المكينة والقير') || d.includes('فورد')) {
    return {
      identifiedPartNameAr: 'صوفة مكينة خلفية (صوفة كرنك خلفية) / أو طنجرة القير وحساس الكرنك',
      identifiedPartNameEn: 'Rear Main Crankshaft Seal & Position Sensor Assembly',
      category: 'cars',
      locationOnVehicle: 'تقع مباشرة خلف كتلة المحرك عند نقطة التقائه ببطيخة (طنجرة) القير وناقل الحركة',
      symptomsExplained: 'تسبب تهريب زيت مكينة من أسفل السيارة بين المكينة والقير، أو تقطيع وتشويش في الإشعال إذا كان الحساس متأثراً',
      suggestedKeywords: ['صوفة مكينة', 'فورد', 'قير', 'حساس كرنك', 'طنجرة'],
      estimatedPriceRangeSar: '150 - 650 ر.س (حسب نظافة التشليح)',
      warrantyRecommendationDays: 30,
      cleanlinessStandard: 'يجب أن تكون الصوفة والشفة خالية من التآكل، والتأكد من خلو مجرى الكرنك من أي شروخ'
    };
  }

  if (d.includes('ديزل') || d.includes('شاحن') || d.includes('أكتروس') || d.includes('تريلا') || d.includes('طرمبة')) {
    return {
      identifiedPartNameAr: 'طرمبة ديزل ضغط عالي / بخاخات ديزل كومن ريل شاحنات',
      identifiedPartNameEn: 'High Pressure Diesel Injection Pump for Heavy Commercial Trucks',
      category: 'trucks',
      locationOnVehicle: 'مثبتة على جانب محرك الديزل وتعمل عبر تروس الصدر الأمامية للمحرك لتغذية مسطرة البخاخات',
      symptomsExplained: 'دخان أسود كثيف، ضعف في عزم الشاحنة في الطلعات، أو صعوبة تشغيل المحرك عند الصباح',
      suggestedKeywords: ['طرمبة ديزل', 'أكتروس', 'تريلا', 'بخاخات', 'مرسيدس'],
      estimatedPriceRangeSar: '2,800 - 8,500 ر.س (مفحوصة بالكمبرشن)',
      warrantyRecommendationDays: 45,
      cleanlinessStandard: 'نظافة مسارات الديزل، عدم وجود برادة حديد داخل صمامات التحكم، وضمان ضغط بار المصنع'
    };
  }

  if (d.includes('شيول') || d.includes('بوكلين') || d.includes('هيدروليك') || d.includes('كوماتسو') || d.includes('كات') || d.includes('cat')) {
    return {
      identifiedPartNameAr: 'طرمبة هيدروليك رئيسية / بستم رفع الذراع للشيول والمعدات الثقيلة',
      identifiedPartNameEn: 'Main Hydraulic Piston Pump & Lift Cylinder for Heavy Machinery',
      category: 'heavy_machinery',
      locationOnVehicle: 'متصلة بمأخذ الحركة الرئيسي (PTO) للمعدة لتغذية بلوك صمامات الكنترول الهيدروليكي',
      symptomsExplained: 'بطء أو ثقل في رفع الغرافة (الباكت)، حرارة مرتفعة في زيت الهيدروليك، أو ونين قوي مع التحميل',
      suggestedKeywords: ['شيول', 'طرمبة هيدروليك', 'كوماتسو', 'كاتربيلر', 'بستم'],
      estimatedPriceRangeSar: '4,500 - 16,000 ر.س (حسب الحجم وساعات العمل)',
      warrantyRecommendationDays: 60,
      cleanlinessStandard: 'اجتياز فحص ضغط 350 بار، سلامة بلوك البساتم من الخدوش الداخلية، وفحص الصوف الهيدروليكية'
    };
  }

  if (d.includes('سكراب') || d.includes('حديد') || d.includes('نحاس') || d.includes('ألمنيوم') || d.includes('وزن') || d.includes('طن')) {
    return {
      identifiedPartNameAr: 'نحاس أحمر سكراب نظيف مقشر / حديد شاصات وهياكل سيارات بالطن',
      identifiedPartNameEn: 'Clean Stripped Red Copper Scrap & Heavy Iron Structural Scrap',
      category: 'scrap_metals',
      locationOnVehicle: 'مستخرج من ضفائر السيارات والشاحنات والمحولات ومحركات السكراب التالفة',
      symptomsExplained: 'بيع وشراء حسب سعر البورصة اليومي والوزن بالميزان المعتمد (بالكيلو أو الطن)',
      suggestedKeywords: ['سكراب', 'نحاس أحمر', 'حديد سكراب', 'بطاريات سكراب', 'ألمنيوم'],
      estimatedPriceRangeSar: 'نحاس: 32 - 38 ر.س/كجم | حديد: 850 - 1,200 ر.س/طن',
      warrantyRecommendationDays: 0,
      cleanlinessStandard: 'فرز المعادن، خلو النحاس من الشوائب والعوازل البلاستيكية لضمان أعلى سعر للمبيع'
    };
  }

  return {
    identifiedPartNameAr: `قطعة غيار ميكانيكية متوافقة: ${description.slice(0, 30)}`,
    identifiedPartNameEn: 'Inspected Automotive / Machinery Replacement Component',
    category: 'cars',
    locationOnVehicle: 'حسب نوع وموقع العطل الموضح في الوصف',
    symptomsExplained: 'فحص التوافق برقم الهيكل ورقم القطعة OEM قبل التركيب لضمان عملها بنجاح',
    suggestedKeywords: description.split(' ').filter(w => w.length > 2).slice(0, 4),
    estimatedPriceRangeSar: '450 - 2,200 ر.س',
    warrantyRecommendationDays: 30,
    cleanlinessStandard: 'تعهد بنظافة القطعة وفحص التشغيل مع توفير فترة ضمان لا تقل عن 15 يوماً'
  };
}

// Health check endpoints for Cloud Run / container probes
app.get('/healthz', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'qitah-parts-compass' });
});

// Runtime Google Maps Platform config endpoint
app.get('/api/maps-config', (_req, res) => {
  const apiKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';
  res.json({ apiKey });
});

// Apple Pay readiness status & live Merchant Identity validation
app.get('/api/apple-pay/status', (_req, res) => {
  const merchantId = (process.env.APPLE_PAY_MERCHANT_ID || '').trim();
  const domainVerification = (process.env.APPLE_PAY_DOMAIN_VERIFICATION || '').trim();
  const hasCert = Boolean(process.env.APPLE_PAY_MERCHANT_CERT && process.env.APPLE_PAY_MERCHANT_KEY);
  const configured = Boolean(merchantId && hasCert);

  res.json({
    configured,
    merchantIdConfigured: Boolean(merchantId),
    domainVerificationConfigured: Boolean(domainVerification),
    supportedNetworks: ['mada', 'visa', 'masterCard', 'amex'],
    countryCode: 'SA',
    currencyCode: 'SAR',
  });
});

app.post('/api/apple-pay/validate-merchant', async (req, res) => {
  try {
    const validationURL = typeof req.body?.validationURL === 'string' ? req.body.validationURL.trim() : '';
    const domainName = typeof req.body?.domainName === 'string' ? req.body.domainName.trim() : req.hostname;
    const merchantId = (process.env.APPLE_PAY_MERCHANT_ID || '').trim();
    const cert = (process.env.APPLE_PAY_MERCHANT_CERT || '').replace(/\\n/g, '\n').trim();
    const key = (process.env.APPLE_PAY_MERCHANT_KEY || '').replace(/\\n/g, '\n').trim();

    if (!merchantId || !cert || !key) {
      return res.status(503).json({
        error: 'Apple Pay Merchant Identity Certificate is not configured on the server.',
        requiresSetup: true,
      });
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(validationURL);
    } catch {
      return res.status(400).json({ error: 'Invalid validationURL' });
    }

    // Strict SSRF allowlist: only official Apple Pay gateway endpoints over HTTPS
    const isAllowedAppleHost =
      parsedUrl.protocol === 'https:' &&
      /^([a-z0-9-]+\.)*apple\.com$/i.test(parsedUrl.hostname) &&
      parsedUrl.hostname.includes('apple-pay-gateway');

    if (!isAllowedAppleHost) {
      return res.status(400).json({ error: 'validationURL host is not an official Apple Pay gateway' });
    }

    const payload = JSON.stringify({
      merchantIdentifier: merchantId,
      displayName: 'قطعة | Qitah Parts Compass',
      initiative: 'web',
      initiativeContext: domainName,
    });

    const merchantSession = await new Promise<string>((resolve, reject) => {
      const request = https.request(
        parsedUrl,
        {
          method: 'POST',
          cert,
          key,
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payload),
          },
        },
        (upstream) => {
          const chunks: Buffer[] = [];
          upstream.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
          upstream.on('end', () => {
            const body = Buffer.concat(chunks).toString('utf8');
            if (upstream.statusCode && upstream.statusCode >= 200 && upstream.statusCode < 300) {
              resolve(body);
            } else {
              reject(new Error(`Apple Pay gateway responded with ${upstream.statusCode}: ${body}`));
            }
          });
        }
      );
      request.on('error', reject);
      request.write(payload);
      request.end();
    });

    return res.status(200).type('application/json').send(merchantSession);
  } catch (err: any) {
    console.error('Apple Pay merchant validation error:', err);
    return res.status(502).json({ error: 'Apple Pay merchant validation failed', details: err?.message });
  }
});

// Server-side Reverse Geocoding + Nearest Landmark Lookup (avoids client CORS trap CF1)
app.post('/api/rescue/describe-location', async (req, res) => {
  try {
    const lat = Number(req.body?.latitude);
    const lng = Number(req.body?.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({ error: 'Valid latitude and longitude are required.' });
    }

    const mapsApiKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';
    let streetName = '';
    let district = '';
    let city = '';
    let formattedAddress = '';
    let plusCode = '';
    let mapsQuotaExceeded = false;

    // 1. Official Google Maps Geocoding REST API (server-side proxy)
    if (mapsApiKey && mapsApiKey !== 'MY_GOOGLE_MAPS_API_KEY') {
      try {
        const geocodeUrl = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&language=ar&key=${encodeURIComponent(mapsApiKey)}`;
        const geoResp = await fetch(geocodeUrl);
        if (geoResp.status === 429) {
          mapsQuotaExceeded = true;
        }
        const geoData: any = await geoResp.json().catch(() => null);
        if (
          geoData?.status === 'OVER_QUERY_LIMIT' ||
          geoData?.error?.status === 'RESOURCE_EXHAUSTED'
        ) {
          mapsQuotaExceeded = true;
        } else if (geoResp.ok && geoData) {
          const first = geoData?.results?.[0];
          if (first) {
            formattedAddress = first.formatted_address || '';
            plusCode = geoData?.plus_code?.compound_code || geoData?.plus_code?.global_code || '';
            for (const comp of first.address_components || []) {
              const types: string[] = comp.types || [];
              if (!streetName && (types.includes('route') || types.includes('street_address'))) {
                streetName = comp.long_name;
              }
              if (!district && (types.includes('sublocality') || types.includes('neighborhood') || types.includes('sublocality_level_1'))) {
                district = comp.long_name;
              }
              if (!city && (types.includes('locality') || types.includes('administrative_area_level_2'))) {
                city = comp.long_name;
              }
            }
          }
        }
      } catch (geoErr) {
        console.warn('Geocoding lookup notice:', geoErr);
      }
    }

    // 2. Grounded Nearest Landmark & Roadside Context via Gemini Maps Grounding
    let landmarkDescription = '';
    const mapSources: Array<{ title: string; uri: string; placeId?: string }> = [];

    if (ai) {
      try {
        const groundingResp = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `أنت نظام توصيف موقع لسائق متعطل في السعودية عند الإحداثيات (${lat.toFixed(5)}, ${lng.toFixed(5)})${formattedAddress ? ` (${formattedAddress})` : ''}.
اذكر بإيجاز ووضوح في سطرين باللغة العربية:
1) اسم الشارع أو الطريق الرئيسي والحي.
2) أقرب معلم بارز واضح للسائق أو لسائق السطحة (مثل محطة وقود، تقاطع/مخرج، جامع، معارض أو مركز معروف) من خرائط قوقل فقط بدون تخمين.`,
                },
              ],
            },
          ],
          config: {
            tools: [{ googleMaps: {} }],
            toolConfig: {
              retrievalConfig: {
                latLng: { latitude: lat, longitude: lng },
              },
            },
          },
        });

        landmarkDescription = (groundingResp.text || '').trim();
        const chunks = groundingResp.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        for (const chunk of chunks) {
          if (chunk.maps?.uri) {
            mapSources.push({
              title: chunk.maps.title || 'معلم قريب على خرائط قوقل',
              uri: chunk.maps.uri,
              placeId: chunk.maps.placeId,
            });
          }
        }
      } catch (mapGroundErr) {
        console.warn('Maps grounding landmark lookup notice:', mapGroundErr);
      }
    }

    return res.json({
      latitude: lat,
      longitude: lng,
      streetName: streetName || formattedAddress || `إحداثيات GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      district,
      city,
      formattedAddress,
      plusCode,
      landmarkDescription,
      mapSources,
      mapsQuotaExceeded,
    });
  } catch (err: any) {
    console.error('Describe location error:', err);
    return res.status(500).json({ error: 'تعذر توصيف الموقع الحالي', details: err?.message });
  }
});

// Multimodal AI Diagnostic endpoint
app.post('/api/diagnose-part', async (req, res) => {
  try {
    const { voiceText, writtenText, vehicleContext, imageBase64 } = req.body;
    const query = (voiceText || writtenText || '').trim();

    if (!query && !imageBase64) {
      return res.status(400).json({ error: 'Please provide voice, written text, or an image.' });
    }

    if (ai) {
      try {
        const promptText = `
You are an expert master mechanic, heavy truck engineer, and salvage yard inspector in Saudi Arabia and the GCC for "Qitah Parts Compass (قطعة)".
The user is searching for an auto part, heavy truck part, heavy equipment part (diesel, trailers, CAT/Komatsu bulldozers), or scrap metals (iron, copper, aluminum).
Often users do not know the exact technical part name and describe it by location or sound (e.g. "قطعة فورد راكبة خلف المكينة من جهة القير" or "صوت ونين مع هيدروليك شيول" or "طن نحاس أحمر سكراب").

User Query / Speech Description: "${query}"
Vehicle or Machinery Context: "${vehicleContext || 'General'}"

Analyze this description and return a clean JSON object with:
1. "identifiedPartNameAr": Precise common Arabic part name used in Tashaliḥ and workshops.
2. "identifiedPartNameEn": Technical English part name.
3. "category": Must be one of: "cars", "trucks", "heavy_machinery", "scrap_metals".
4. "locationOnVehicle": Clear Arabic explanation of where this part is located and how it mounts.
5. "symptomsExplained": Why this part fails or what symptoms it causes.
6. "suggestedKeywords": Array of 3-5 search keywords to filter listings.
7. "estimatedPriceRangeSar": Realistic price in SAR at salvage yards.
8. "warrantyRecommendationDays": Recommended testing warranty days (e.g. 15, 30, 45).
9. "cleanlinessStandard": What inspection conditions the seller must guarantee.
`;

        const contents: any[] = [];
        if (imageBase64) {
          const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
          contents.push({
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64,
            },
          });
        }
        contents.push({ text: promptText });

        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('AI generation timed out')), 12000)
        );

        const apiPromise = ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: contents.length === 1 ? contents[0].text : contents,
          config: {
            responseMimeType: 'application/json',
          },
        });

        const response: any = await Promise.race([apiPromise, timeoutPromise]);
        const rawText = response.text || '';
        const parsed = JSON.parse(rawText);
        return res.json({ success: true, result: parsed, source: 'gemini' });
      } catch (geminiError) {
        console.warn('Gemini diagnosis fallback triggered:', geminiError);
      }
    }

    const fallbackResult = fallbackDiagnose(query, vehicleContext);
    return res.json({ success: true, result: fallbackResult, source: 'expert_system' });
  } catch (err: any) {
    console.error('Diagnostic error:', err);
    return res.status(500).json({ error: 'Diagnosis failed', details: err?.message });
  }
});

// Multi-turn Gemini Chatbot endpoint with Search & Maps Grounding
app.post('/api/gemini/chat', async (req, res) => {
  try {
    if (!ai) {
      return res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
    }

    const { messages = [], model = 'gemini-4-hydrogen', groundingMode = 'none', latLng } = req.body;
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Conversation messages are required.' });
    }

    const useMaps = groundingMode === 'maps';
    const useSearch = groundingMode === 'search';

    // Grounding tools require gemini-4-hydrogen; otherwise use user-selected allowed model
    const selectedModel = (useMaps || useSearch)
      ? 'gemini-4-hydrogen'
      : (ALLOWED_CHAT_MODELS.has(model) ? model : 'gemini-4-hydrogen');

    const formattedContents = messages
      .filter((m: any) => m && typeof m.text === 'string' && m.text.trim().length > 0)
      .slice(-20)
      .map((m: any) => ({
        role: m.role === 'model' ? 'model' : 'user',
        parts: [{ text: m.text }],
      }));

    const config: any = {
      systemInstruction: QITAH_SYSTEM_INSTRUCTION,
    };

    if (useSearch) {
      config.tools = [{ googleSearch: {} }];
    } else if (useMaps) {
      config.tools = [{ googleMaps: {} }];
      if (latLng && typeof latLng.latitude === 'number' && typeof latLng.longitude === 'number') {
        config.toolConfig = {
          retrievalConfig: {
            latLng: {
              latitude: latLng.latitude,
              longitude: latLng.longitude,
            },
          },
        };
      } else {
        // Default to Riyadh Al-Ha'ir automotive hub coordinates if user didn't share geolocation
        config.toolConfig = {
          retrievalConfig: {
            latLng: {
              latitude: 24.427,
              longitude: 46.842,
            },
          },
        };
      }
    }

    const response = await ai.models.generateContent({
      model: selectedModel,
      contents: formattedContents,
      config,
    });

    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const webSources: Array<{ title: string; uri: string }> = [];
    const mapSources: Array<{ title: string; uri: string; placeId?: string }> = [];
    const reviewSnippets: Array<{ placeTitle: string; snippet: string; uri?: string }> = [];

    for (const chunk of chunks) {
      if (chunk.web?.uri) {
        webSources.push({
          title: chunk.web.title || chunk.web.uri,
          uri: chunk.web.uri,
        });
      }
      if (chunk.maps?.uri) {
        mapSources.push({
          title: chunk.maps.title || 'موقع على خرائط قوقل',
          uri: chunk.maps.uri,
          placeId: chunk.maps.placeId,
        });
        const snippets = chunk.maps.placeAnswerSources?.reviewSnippets || [];
        for (const rev of snippets) {
          const revAny = rev as any;
          const snippetText = revAny.content || revAny.reviewText || revAny.title || '';
          if (snippetText) {
            reviewSnippets.push({
              placeTitle: chunk.maps.title || '',
              snippet: snippetText,
              uri: rev.googleMapsUri || chunk.maps.uri,
            });
          }
        }
      }
    }

    return res.json({
      text: response.text || '',
      model: selectedModel,
      webSources,
      mapSources,
      reviewSnippets,
    });
  } catch (err: any) {
    console.error('Chat endpoint error:', err);
    return res.status(500).json({ error: 'فشل الاتصال بالمساعد الذكي', details: err?.message });
  }
});

// Create & Edit Images using gemini-nano-banana-2.1
app.post('/api/gemini/image', async (req, res) => {
  try {
    if (!ai) {
      return res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
    }

    const { prompt, aspectRatio = '1:1', imageSize = '1K', inputImageBase64, inputImageMimeType } = req.body;
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Prompt is required.' });
    }

    const allowedAspectRatios = new Set(['1:1', '3:4', '4:3', '9:16', '16:9']);
    const allowedSizes = new Set(['1K', '2K']);
    const safeRatio = allowedAspectRatios.has(aspectRatio) ? aspectRatio : '1:1';
    const safeSize = allowedSizes.has(imageSize) ? imageSize : '1K';

    const parts: any[] = [];
    if (inputImageBase64 && typeof inputImageBase64 === 'string') {
      const cleanData = inputImageBase64.replace(/^data:image\/\w+;base64,/, '');
      parts.push({
        inlineData: {
          data: cleanData,
          mimeType: inputImageMimeType || 'image/jpeg',
        },
      });
    }
    parts.push({ text: prompt });

    const response = await ai.models.generateContent({
      model: 'gemini-nano-banana-2.1',
      contents: { parts },
      config: {
        imageConfig: {
          aspectRatio: safeRatio,
          imageSize: safeSize,
        },
      },
    });

    let imageDataUrl: string | null = null;
    let text = '';

    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.inlineData?.data) {
        const mime = part.inlineData.mimeType || 'image/png';
        imageDataUrl = `data:${mime};base64,${part.inlineData.data}`;
      } else if (part.text) {
        text += part.text;
      }
    }

    if (!imageDataUrl) {
      return res.status(500).json({ error: 'لم يرجع النموذج صورة صالحة', text });
    }

    return res.json({ imageDataUrl, text, model: 'gemini-nano-banana-2.1' });
  } catch (err: any) {
    console.error('Image generation error:', err);
    return res.status(500).json({ error: 'فشل توليد/تعديل الصورة', details: err?.message });
  }
});

// Generate Video (Text-to-Video & Animate Image-to-Video) using gemini-omni-1.2-flash
app.post('/api/gemini/video', async (req, res) => {
  try {
    if (!ai) {
      return res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
    }

    const { prompt, aspectRatio = '16:9', duration = '5s', imageBase64, imageMimeType } = req.body;
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Prompt is required for video generation.' });
    }

    const safeRatio = aspectRatio === '9:16' ? '9:16' : '16:9';
    const allowedDurations = new Set(['4s', '5s', '6s', '8s', '10s']);
    const safeDuration = allowedDurations.has(duration) ? duration : '5s';

    let input: any = prompt;
    if (imageBase64 && typeof imageBase64 === 'string') {
      const cleanData = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      input = [
        {
          type: 'image',
          mime_type: imageMimeType || 'image/png',
          data: cleanData,
        },
        {
          type: 'text',
          text: prompt,
        },
      ];
    }

    const interaction: any = await (ai as any).interactions.create(
      {
        model: 'gemini-omni-1.2-flash',
        input,
        background: false,
        store: false,
        stream: false,
        response_format: {
          type: 'video',
          aspect_ratio: safeRatio,
          duration: safeDuration,
          resolution: '720p',
        },
      },
      { timeout: 300000 }
    );

    const videoPart = interaction?.output_video;
    if (!videoPart?.data) {
      return res.status(500).json({ error: 'لم يتم إرجاع بيانات الفيديو من النموذج' });
    }

    const mimeType = videoPart.mime_type || 'video/mp4';
    const videoDataUrl = `data:${mimeType};base64,${videoPart.data}`;
    return res.json({ videoDataUrl, mimeType, model: 'gemini-omni-1.2-flash' });
  } catch (err: any) {
    console.error('Video generation error:', err);
    return res.status(500).json({ error: 'فشل إنشاء الفيديو', details: err?.message });
  }
});

// Transcribe Audio using gemini-3.5-transcribe
app.post('/api/gemini/transcribe', async (req, res) => {
  try {
    if (!ai) {
      return res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
    }

    const { audioBase64, mimeType = 'audio/webm' } = req.body;
    if (!audioBase64 || typeof audioBase64 !== 'string') {
      return res.status(400).json({ error: 'Audio data is required.' });
    }

    const cleanBase64 = audioBase64.replace(/^data:[^;]+;base64,/, '');
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: cleanBase64,
            },
          },
          {
            text: 'Transcribe this audio accurately in Arabic (or English if spoken in English). Return only the spoken text.',
          },
        ],
      },
    });

    return res.json({
      transcript: (response.text || '').trim(),
      model: 'gemini-3.5-transcribe',
    });
  } catch (err: any) {
    console.error('Transcription error:', err);
    return res.status(500).json({ error: 'فشل تفريغ التسجيل الصوتي', details: err?.message });
  }
});

// Setup HTTP Server + Live API WebSocket bridge + Vite middleware
async function startServer() {
  const httpServer = http.createServer(app);

  // Real-time Gemini Live API bridge on /live
  const liveWss = new WebSocketServer({ noServer: true });

  liveWss.on('connection', async (clientWs: WebSocket) => {
    if (!ai) {
      clientWs.send(JSON.stringify({ error: 'Gemini API key missing on server' }));
      clientWs.close();
      return;
    }

    let session: any = null;
    try {
      session = await ai.live.connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction:
            `${QITAH_SYSTEM_INSTRUCTION}\nتحدث بصوت واضح ومختصر ومباشر باللهجة السعودية لمساعدة العميل أو البائع في المكالمة المباشرة.`,
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            if (clientWs.readyState !== WebSocket.OPEN) return;

            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ inputTranscript: content.inputTranscription.text })
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ outputTranscript: content.outputTranscription.text })
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ interrupted: true }));
            }
            if (content?.turnComplete) {
              clientWs.send(JSON.stringify({ turnComplete: true }));
            }
          },
          onerror: (err: any) => {
            console.error('Gemini Live session error:', err);
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ error: err?.message || 'Live session error' }));
            }
          },
          onclose: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.close();
            }
          },
        },
      });

      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ ready: true }));
      }
    } catch (err: any) {
      console.error('Failed to connect Gemini Live:', err);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ error: err?.message || 'Failed to connect Live API' }));
        clientWs.close();
      }
      return;
    }

    clientWs.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.audio && session) {
          session.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.text && session) {
          session.sendClientContent({
            turns: [{ role: 'user', parts: [{ text: msg.text }] }],
            turnComplete: true,
          });
        }
      } catch (e) {
        console.warn('Invalid WebSocket payload:', e);
      }
    });

    clientWs.on('close', () => {
      try {
        session?.close?.();
      } catch {
        // ignore close errors
      }
    });
  });

  const distPath = path.resolve(__dirname, 'dist');
  const publicPath = path.resolve(__dirname, 'public');
  const distIndexPath = path.resolve(distPath, 'index.html');
  const isDevLifecycle = process.env.npm_lifecycle_event === 'dev';
  const isProduction =
    !isDevLifecycle &&
    (process.env.NODE_ENV === 'production' ||
      process.env.npm_lifecycle_event === 'start' ||
      Boolean(process.env.K_SERVICE || process.env.K_REVISION) ||
      fs.existsSync(distIndexPath));

  // Explicit /.well-known handlers for Android TWA (assetlinks.json) & Apple Universal Links
  app.get('/.well-known/assetlinks.json', (_req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    const packageNameRegex = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/;
    const sha256Regex = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;
    const normalizeFingerprint = (raw: string) => {
      const cleaned = raw.trim().toUpperCase();
      if (/^[0-9A-F]{64}$/.test(cleaned)) {
        return cleaned.match(/.{1,2}/g)?.join(':') || cleaned;
      }
      return cleaned;
    };

    const envPkgNames = (
      process.env.ANDROID_PACKAGE_NAMES ||
      process.env.ANDROID_PACKAGE_NAME ||
      ''
    )
      .split(',')
      .map((p) => p.trim())
      .filter((p) => packageNameRegex.test(p));

    const envFingerprints = (process.env.ANDROID_SHA256_FINGERPRINTS || '')
      .split(',')
      .map(normalizeFingerprint)
      .filter((fp) => sha256Regex.test(fp));

    const candidates = [
      path.resolve(distPath, '.well-known/assetlinks.json'),
      path.resolve(publicPath, '.well-known/assetlinks.json'),
    ];

    let fileStatements: Array<{
      relation: string[];
      target: { namespace: string; package_name: string; sha256_cert_fingerprints: string[] };
    }> = [];

    for (const filePath of candidates) {
      if (fs.existsSync(filePath)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
          if (Array.isArray(parsed)) {
            fileStatements = parsed;
            break;
          }
        } catch {
          // ignore malformed file
        }
      }
    }

    if (envFingerprints.length > 0) {
      const targetPkgs =
        envPkgNames.length > 0
          ? envPkgNames
          : fileStatements.length > 0
          ? fileStatements.map((s) => s.target.package_name)
          : ['app.run.europe_west2.ais_pre_sd6cv2b4z5hu6hs3umq6jy_830735652794.twa'];

      const baseFingerprints = fileStatements.flatMap(
        (s) => s.target?.sha256_cert_fingerprints || []
      );
      const mergedFingerprints = Array.from(new Set([...baseFingerprints, ...envFingerprints])).filter(
        (fp) => sha256Regex.test(fp)
      );

      const statements = targetPkgs.map((packageName) => ({
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: packageName,
          sha256_cert_fingerprints: mergedFingerprints,
        },
      }));
      return res
        .status(200)
        .type('application/json; charset=utf-8')
        .setHeader('Cache-Control', 'public, max-age=300')
        .send(JSON.stringify(statements, null, 2));
    }

    if (fileStatements.length > 0) {
      return res
        .status(200)
        .type('application/json; charset=utf-8')
        .setHeader('Cache-Control', 'public, max-age=300')
        .send(JSON.stringify(fileStatements, null, 2));
    }
    return res.status(404).json({ error: 'assetlinks.json not found' });
  });

  app.get('/.well-known/apple-app-site-association', (_req, res) => {
    const teamId = (process.env.APPLE_TEAM_ID || '').trim().toUpperCase();
    const bundleId = (process.env.APPLE_BUNDLE_ID || 'cloud.qitahpartscompass.ios').trim();

    if (teamId) {
      const fullAppId = `${teamId}.${bundleId}`;
      const aasaPayload = {
        applinks: {
          apps: [],
          details: [
            {
              appID: fullAppId,
              appIDs: [fullAppId],
              paths: ['*'],
              components: [{ '/': '/*', comment: 'Matches all Qitah deep links' }],
            },
          ],
        },
        webcredentials: {
          apps: [fullAppId],
        },
      };
      return res
        .status(200)
        .type('application/json; charset=utf-8')
        .setHeader('Cache-Control', 'public, max-age=300')
        .send(JSON.stringify(aasaPayload, null, 2));
    }

    const candidates = [
      path.resolve(distPath, '.well-known/apple-app-site-association'),
      path.resolve(publicPath, '.well-known/apple-app-site-association'),
    ];
    for (const filePath of candidates) {
      if (fs.existsSync(filePath)) {
        res.type('application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=300');
        return res.sendFile(filePath);
      }
    }
    return res.status(404).json({ error: 'apple-app-site-association not found' });
  });

  // Apple Pay Web Domain Verification endpoint
  app.get('/.well-known/apple-developer-merchantid-domain-association', (_req, res) => {
    const envVerification = (process.env.APPLE_PAY_DOMAIN_VERIFICATION || '').trim();
    if (envVerification) {
      return res
        .status(200)
        .type('text/plain; charset=utf-8')
        .setHeader('Cache-Control', 'public, max-age=300')
        .send(envVerification);
    }

    const candidates = [
      path.resolve(distPath, '.well-known/apple-developer-merchantid-domain-association'),
      path.resolve(publicPath, '.well-known/apple-developer-merchantid-domain-association'),
      path.resolve(publicPath, '.well-known/apple-developer-merchantid-domain-association.txt'),
    ];
    for (const filePath of candidates) {
      if (fs.existsSync(filePath)) {
        res.type('text/plain; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=300');
        return res.sendFile(filePath);
      }
    }

    return res.status(404).json({
      error: 'Apple Pay domain association token not configured yet',
      hint: 'Set APPLE_PAY_DOMAIN_VERIFICATION env var from your Apple Developer / Saudi Payment Gateway dashboard.',
    });
  });

  // Resolve canonical public origin dynamically for SEO crawlers & mobile app stores
  const resolveCanonicalOrigin = (req: express.Request): string => {
    const envUrl = (process.env.APP_URL || '').trim();
    const defaultOrigin = 'https://remix-remix-remix-qitah-parts-compass-8459.ai.studio';
    const rawHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
    if (
      rawHost &&
      !rawHost.startsWith('localhost') &&
      !rawHost.startsWith('127.0.0.1') &&
      !rawHost.startsWith('0.0.0.0') &&
      !rawHost.startsWith('ais-dev-')
    ) {
      return `https://${rawHost}`;
    }
    if (envUrl && envUrl !== 'MY_APP_URL') {
      try {
        const parsed = new URL(envUrl);
        if (!parsed.hostname.startsWith('ais-dev-') && parsed.hostname !== 'localhost') {
          return parsed.origin;
        }
      } catch {
        // fallback below
      }
    }
    return defaultOrigin;
  };

  // Dynamic robots.txt for Googlebot, Bingbot, Applebot, Yandex & DuckDuckBot
  app.get('/robots.txt', (req, res) => {
    const origin = resolveCanonicalOrigin(req);
    const body = [
      '# Robots.txt for Qitah Parts Compass (All Search Engines)',
      'User-agent: *',
      'Allow: /',
      'Allow: /privacy-policy',
      'Allow: /delete-account',
      'Allow: /manifest.webmanifest',
      'Allow: /.well-known/',
      'Disallow: /assets/aistudio/',
      'Disallow: /api/',
      '',
      'User-agent: Googlebot',
      'Allow: /',
      '',
      'User-agent: Bingbot',
      'Allow: /',
      '',
      'User-agent: Applebot',
      'Allow: /',
      '',
      'User-agent: Yandex',
      'Allow: /',
      '',
      'User-agent: DuckDuckBot',
      'Allow: /',
      '',
      `Sitemap: ${origin}/sitemap.xml`,
      '',
    ].join('\n');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.status(200).type('text/plain; charset=utf-8').send(body);
  });

  // Dynamic XML Sitemap for Google Search Console & global crawlers
  app.get('/sitemap.xml', (req, res) => {
    const origin = resolveCanonicalOrigin(req);
    const today = new Date().toISOString().slice(0, 10);
    const urls = [
      { loc: `${origin}/`, freq: 'daily', priority: '1.0' },
      { loc: `${origin}/#classifieds`, freq: 'hourly', priority: '0.9' },
      { loc: `${origin}/#catalog`, freq: 'daily', priority: '0.9' },
      { loc: `${origin}/#rescue-compass`, freq: 'daily', priority: '0.9' },
      { loc: `${origin}/#stores`, freq: 'daily', priority: '0.8' },
      { loc: `${origin}/#tashaleeh`, freq: 'weekly', priority: '0.8' },
      { loc: `${origin}/#vin-matcher`, freq: 'weekly', priority: '0.7' },
      { loc: `${origin}/privacy-policy`, freq: 'monthly', priority: '0.7' },
      { loc: `${origin}/delete-account`, freq: 'monthly', priority: '0.6' },
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(
        (u) =>
          `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.freq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
      )
      .join('\n')}\n</urlset>\n`;
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.status(200).type('application/xml; charset=utf-8').send(xml);
  });

  // Real-time SEO & Mobile App Stores Readiness Verification Endpoint
  app.get('/api/seo-stores-readiness', (req, res) => {
    const origin = resolveCanonicalOrigin(req);
    const hasFile = (relPath: string) =>
      fs.existsSync(path.resolve(distPath, relPath)) || fs.existsSync(path.resolve(publicPath, relPath));

    const iconsOk =
      hasFile('pwa-192x192.png') &&
      hasFile('pwa-512x512.png') &&
      hasFile('pwa-maskable-512x512.png') &&
      hasFile('apple-touch-icon.png');
    const screenshotsOk =
      hasFile('screenshots/wide-home.png') &&
      hasFile('screenshots/wide-catalog.png') &&
      hasFile('screenshots/narrow-mobile.png');
    const assetLinksOk = hasFile('.well-known/assetlinks.json');
    const aasaOk = hasFile('.well-known/apple-app-site-association');
    const privacyOk = hasFile('privacy-policy.html');
    const offlineOk = hasFile('offline.html');
    const sitemapOk = true;
    const robotsOk = true;
    const manifestOk = true;
    const schemaOk = fs.existsSync(path.resolve(__dirname, 'index.html'));

    const checks = [
      { id: 'manifest', labelAr: 'ملف Manifest التطبيقي الكامل (PWA + TWA)', labelEn: 'Web App Manifest (PWA + TWA)', path: '/manifest.webmanifest', ok: manifestOk },
      { id: 'icons', labelAr: 'أيقونات الجوالات (192 / 512 / Maskable / iOS)', labelEn: 'Mobile App Icons (192/512/Maskable/iOS)', path: '/pwa-512x512.png', ok: iconsOk },
      { id: 'screenshots', labelAr: 'لقطات شاشة المتاجر (جوال + شاشة عريضة)', labelEn: 'App Store Screenshots (Mobile & Wide)', path: '/screenshots/narrow-mobile.png', ok: screenshotsOk },
      { id: 'assetlinks', labelAr: 'توثيق Google Play و Samsung و Huawei (assetlinks.json)', labelEn: 'Android Digital Asset Links (assetlinks.json)', path: '/.well-known/assetlinks.json', ok: assetLinksOk },
      { id: 'aasa', labelAr: 'توثيق Apple App Store الروابط الشاملة (AASA)', labelEn: 'Apple Universal Links (AASA)', path: '/.well-known/apple-app-site-association', ok: aasaOk },
      { id: 'privacy', labelAr: 'صفحة سياسة الخصوصية وحذف الحساب (PDPL + Data Safety)', labelEn: 'Privacy Policy & Account Deletion (PDPL + Data Safety)', path: '/privacy-policy', ok: privacyOk },
      { id: 'deleteAccount', labelAr: 'رابط نموذج حذف الحساب المعتمد لـ Google Play (/delete-account)', labelEn: 'Google Play Account Deletion Endpoint (/delete-account)', path: '/delete-account', ok: privacyOk },
      { id: 'offline', labelAr: 'دعم وضع عدم الاتصال (Offline Service Worker)', labelEn: 'Offline Mode & Service Worker Fallback', path: '/offline.html', ok: offlineOk },
      { id: 'sitemap', labelAr: 'خريطة الموقع XML لمحركات البحث (/sitemap.xml)', labelEn: 'Dynamic XML Sitemap (/sitemap.xml)', path: '/sitemap.xml', ok: sitemapOk },
      { id: 'robots', labelAr: 'ملف توجيه عناكب قوقل وبينج وأبل (/robots.txt)', labelEn: 'Search Crawlers Rules (/robots.txt)', path: '/robots.txt', ok: robotsOk },
      { id: 'schema', labelAr: 'البيانات المنظمة Schema.org + OpenGraph + Twitter Cards', labelEn: 'Schema.org JSON-LD + OpenGraph + Twitter Cards', path: '/', ok: schemaOk },
    ];

    const passedCount = checks.filter((c) => c.ok).length;
    const allGreen = passedCount === checks.length;

    return res.status(200).json({
      allGreen,
      passedCount,
      totalCount: checks.length,
      score: Math.round((passedCount / checks.length) * 100),
      liveOrigin: origin,
      checkedAt: new Date().toISOString(),
      checks,
    });
  });

  // Clean direct page redirects (eliminates broken paths or external redirect wrappers)
  app.get(['/go', '/open', '/launch', '/app', '/store', '/share', '/share-target'], (req, res) => {
    const params = new URLSearchParams();
    const rawQ = typeof req.query.q === 'string' ? req.query.q : typeof req.query.text === 'string' ? req.query.text : '';
    const rawTitle = typeof req.query.title === 'string' ? req.query.title : '';
    if (rawQ.trim()) params.set('q', rawQ.trim().slice(0, 200));
    if (rawTitle.trim()) params.set('title', rawTitle.trim().slice(0, 200));
    const qs = params.toString();
    return res.redirect(302, qs ? `/?${qs}` : '/');
  });

  // Standalone Privacy Policy & Account Deletion pages for Google Play Console / App Store crawlers
  app.get(['/privacy-policy', '/privacy-policy.html', '/privacy', '/delete-account', '/delete-account.html'], (_req, res) => {
    const candidates = [
      path.resolve(distPath, 'privacy-policy.html'),
      path.resolve(publicPath, 'privacy-policy.html'),
    ];
    for (const filePath of candidates) {
      if (fs.existsSync(filePath)) {
        res.type('text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=300');
        return res.sendFile(filePath);
      }
    }
    return res.status(404).send('Privacy policy not found');
  });

  // Public account/data deletion intake endpoint for uninstalled-app requests (Google Play Delete Account URL)
  const deletionRateMap = new Map<string, { count: number; resetAt: number }>();
  app.post('/api/privacy/deletion-request', (req, res) => {
    const clientIp = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
    const now = Date.now();
    const bucket = deletionRateMap.get(clientIp);
    if (bucket && now < bucket.resetAt && bucket.count >= 5) {
      return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    }
    if (!bucket || now >= bucket.resetAt) {
      deletionRateMap.set(clientIp, { count: 1, resetAt: now + 15 * 60 * 1000 });
    } else {
      bucket.count += 1;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().slice(0, 256) : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim().slice(0, 32) : '';
    const scopeRaw = typeof req.body?.scope === 'string' ? req.body.scope.trim() : 'full_account';
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 500) : '';
    const allowedScopes = new Set(['full_account', 'chats_and_favorites', 'ads_and_requests']);
    const scope = allowedScopes.has(scopeRaw) ? scopeRaw : 'full_account';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'A valid registered account email is required.' });
    }

    const referenceId = `QITAH-DEL-${now.toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    return res.status(200).json({
      ok: true,
      referenceId,
      scope,
      hasPhone: Boolean(phone),
      hasReason: Boolean(reason),
      slaBusinessDays: 7,
      receivedAt: new Date(now).toISOString(),
    });
  });

  // Protect accidentally uploaded private chat attachments from public web access
  app.use('/assets/aistudio', (_req, res) => {
    return res.status(403).send('Forbidden');
  });

  app.get(['/manifest.json', '/manifest.webmanifest'], (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    const webmanifest = path.resolve(distPath, 'manifest.webmanifest');
    if (fs.existsSync(webmanifest)) {
      res.type('application/manifest+json; charset=utf-8');
      return res.sendFile(webmanifest);
    }
    const origin = resolveCanonicalOrigin(req);
    return res
      .status(200)
      .type('application/manifest+json; charset=utf-8')
      .json({
        id: '/',
        name: 'قطعة | بوصلة قطع غيار السيارات والتشاليح',
        short_name: 'قطعة',
        description: 'سوق إعلانات التشاليح وسكراب المعادن والشاحنات والسيارات مع البحث الصوتي والضمان وخدمة أسعفني',
        theme_color: '#0c0d12',
        background_color: '#0c0d12',
        display: 'standalone',
        display_override: ['window-controls-overlay', 'standalone'],
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        scope_extensions: [
          { origin, type: 'origin' },
          { origin: 'https://remix-remix-remix-qitah-parts-compass-8459.ai.studio', type: 'origin' },
          { origin: 'https://qitahpartscompass.cloud', type: 'origin' },
        ],
        lang: 'ar',
        dir: 'rtl',
        categories: ['shopping', 'business', 'navigation', 'utilities', 'travel', 'lifestyle'],
        handle_links: 'preferred',
        launch_handler: {
          client_mode: ['navigate-existing', 'auto'],
        },
        edge_side_panel: {
          preferred_width: 440,
        },
        share_target: {
          action: '/',
          method: 'GET',
          params: {
            title: 'title',
            text: 'q',
            url: 'url',
          },
        },
        protocol_handlers: [
          {
            protocol: 'web+qitah',
            url: '/?q=%s',
          },
        ],
        file_handlers: [
          {
            action: '/',
            accept: {
              'application/json': ['.json'],
              'text/plain': ['.txt', '.csv'],
            },
          },
        ],
        prefer_related_applications: false,
        related_applications: [
          {
            platform: 'play',
            url: 'https://play.google.com/store/apps/details?id=app.run.europe_west2.ais_pre_sd6cv2b4z5hu6hs3umq6jy_830735652794.twa',
            id: 'app.run.europe_west2.ais_pre_sd6cv2b4z5hu6hs3umq6jy_830735652794.twa',
          },
        ],
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        screenshots: [
          { src: '/screenshots/wide-home.png', sizes: '1280x720', type: 'image/png', form_factor: 'wide' },
          { src: '/screenshots/wide-catalog.png', sizes: '1280x720', type: 'image/png', form_factor: 'wide' },
          { src: '/screenshots/narrow-mobile.png', sizes: '720x1280', type: 'image/png', form_factor: 'narrow' },
        ],
      });
  });

  app.get(['/pwa-192x192.png', '/pwa-512x512.png', '/pwa-maskable-512x512.png', '/apple-touch-icon.png'], (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    const fileName = req.path.replace(/^\//, '');
    const candidates = [path.resolve(distPath, fileName), path.resolve(publicPath, fileName)];
    for (const filePath of candidates) {
      if (fs.existsSync(filePath)) {
        res.type('image/png');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        return res.sendFile(filePath);
      }
    }
    return next();
  });

  if (!isProduction) {
    // Prevent Vite 8 SendBeforeConnectError if a cached browser tab requests old dev-sw hooks
    app.get('/@vite-plugin-pwa/pwa-entry-point-loaded', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.type('application/javascript; charset=utf-8');
      return res.send('export default function registerDevSW() {}\n');
    });

    app.get('/dev-sw.js', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      res.type('application/javascript; charset=utf-8');
      return res.send(
        "self.addEventListener('install', () => self.skipWaiting());\nself.addEventListener('activate', () => { self.registration.unregister(); });\n"
      );
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distIndexPath)) {
    app.use(express.static(distPath, { maxAge: '1h', index: 'index.html', dotfiles: 'allow' }));
    app.use((req, res, next) => {
      if (
        (req.method === 'GET' || req.method === 'HEAD') &&
        !req.path.startsWith('/api') &&
        !req.path.startsWith('/.well-known')
      ) {
        return res.sendFile(distIndexPath, (err) => {
          if (err && !res.headersSent) {
            res.status(500).send('Internal Server Error');
          }
        });
      }
      return next();
    });
  } else {
    console.warn('Warning: dist/index.html not found in production mode; falling back to Vite middleware.');
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  // Handle /live WebSocket upgrades while letting Vite handle any HMR upgrades
  httpServer.on('upgrade', (request, socket, head) => {
    const pathname = request.url?.split('?')[0];
    if (pathname === '/live') {
      liveWss.handleUpgrade(request, socket, head, (ws) => {
        liveWss.emit('connection', ws, request);
      });
    }
  });

  httpServer.on('error', (err) => {
    console.error('HTTP server error:', err);
    process.exit(1);
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Qitah Parts Compass server running on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    httpServer.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

startServer().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
