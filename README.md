# قِطْعَة | بوصلة قطع غيار السيارات والتشاليح (`Qitah Parts Compass`)

دليل النشر الاحترافي على نطاق خاص (مثل `qitahpartscompass.cloud` عبر **Vercel** أو **Cloud Run** أو **Firebase Hosting**) وإعداد التحقق الرقمي لنظام أندرويد (`assetlinks.json`) لإطلاق تطبيق **TWA / APK / AAB** بملء الشاشة بالكامل وبدون ظهور شريط المتصفح.

---

## 1. المتطلبات الأساسية وملفات المشروع

- **اسم الحزمة الرسمي لأندرويد (`Package Name`)**: `cloud.qitahpartscompass.app`
- **ملف التحقق الرقمي (`Digital Asset Links`)**: `public/.well-known/assetlinks.json`
- **صفحة العمل دون إنترنت (`Offline Fallback`)**: `public/offline.html` + Service Worker عبر `vite-plugin-pwa`
- **بيانات التطبيق (`Manifest`)**: مُولّدة تلقائياً في `vite.config.ts` على المسار `/manifest.webmanifest` (مع اسم بديل `/manifest.json` في `server.ts`)
- **متغيرات البيئة**: راجع `.env.example`

### التشغيل والبناء محلياً
```bash
npm install
npm run dev       # تشغيل خادم التطوير (Express + Vite) على المنفذ 3000
npm run lint      # فحص TypeScript
npm run build     # بناء نسخة الإنتاج في مجلد dist/
npm run start     # تشغيل نسخة الإنتاج عبر server.ts
```

---

## 2. ربط التطبيق بنطاق خاص (Custom Domain)

> **مهم جداً:** لإخفاء رابط بيئة التطوير ولإخفاء شريط المتصفح في تطبيق أندرويد، يجب توليد حزمة APK/AAB من **نطاقك الخاص** وليس من رابط المعاينة.

### الخيار أ: النشر عبر Vercel (مع دعم النطاق الخاص)

1. ارفع المشروع إلى مستودع **GitHub** خاص بك.
2. افتح لوحة تحكم [Vercel](https://vercel.com) واضغط **Add New → Project** واختر المستودع.
3. في إعدادات البناء (`Build & Development Settings`):
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. أضف متغيرات البيئة (`Environment Variables`) مثل `GEMINI_API_KEY` و`VITE_GOOGLE_MAPS_API_KEY` إذا لزم الأمر.
5. **ربط النطاق الخاص في Vercel**:
   - ادخل إلى **Project → Settings → Domains**.
   - أضف نطاقك الخاص (مثلاً `qitahpartscompass.cloud`).
   - في لوحة تحكم مسجّل النطاق (مثل GoDaddy أو Cloudflare أو Namecheap)، أضف السجلات التي تطلبها Vercel:
     - سجل **A** للنطاق الرئيسي `@` يشير إلى `76.76.21.21`
     - سجل **CNAME** للفرعي `www` يشير إلى `cname.vercel-dns.com`
6. انتظر تفعيل شهادة **SSL/HTTPS** التلقائية (ضرورية لتشغيل PWA وTWA).

> **ملاحظة حول Vercel ومجلد `.well-known`:** يقوم `npm run build` بنسخ `public/.well-known/assetlinks.json` تلقائياً إلى `dist/.well-known/assetlinks.json`. ولضمان عودة ملف `assetlinks.json` بصيغة `application/json` بدون تحويله لصفحة React، أضف أو حدّث ملف `vercel.json` في الجذر بالصيغة التالية إذا استخدمت إعادة توجيه SPA:
> ```json
> {
>   "headers": [
>     {
>       "source": "/.well-known/(.*)",
>       "headers": [
>         { "key": "Content-Type", "value": "application/json; charset=utf-8" }
>       ]
>     }
>   ],
>   "rewrites": [
>     { "source": "/((?!\\.well-known/|api/|assets/|offline\\.html|manifest\\.webmanifest|sw\\.js).*)", "destination": "/index.html" }
>   ]
> }
> ```
> *(وإذا كنت تحتاج تشغيل مسارات `/api/*` و`/live` WebSocket الموجودة في `server.ts` على نفس الخادم بالكامل، يُفضَّل النشر عبر **Cloud Run** أو **Render** أو **Railway** بالأمر `npm run build && npm run start` مع ربط النطاق الخاص).*

### الخيار ب: النشر الكامل عبر Cloud Run (يشغّل الواجهة + خادم Express معاً)

1. انشر التطبيق عبر **Deploy** على Google Cloud Run مع تعيين متغيرات البيئة المطلوبة (`GEMINI_API_KEY` و`ANDROID_SHA256_FINGERPRINTS`).
2. من **Google Cloud Console → Cloud Run → Manage Custom Domains**:
   - اربط نطاقك الخاص (`qitahpartscompass.cloud`) بالخدمة وأضف سجلات DNS (`A`/`AAAA` أو `CNAME`) لدى مزود النطاق.

### خطوة إجبارية بعد ربط النطاق: تفعيل النطاق في Firebase Auth
حتى يعمل تسجيل الدخول عبر Google وحفظ المفضلة والمتاجر على النطاق الجديد:
1. افتح **Firebase Console → Authentication → Settings → Authorized domains**.
2. اضغط **Add domain** وأضف نطاقك الجديد (مثلاً `qitahpartscompass.cloud`).

---

## 3. استخراج بصمة التوقيع (`SHA-256`) وإضافتها في `assetlinks.json`

يشترط نظام **Trusted Web Activity (TWA)** في أندرويد تطابق بصمة شهادة توقيع التطبيق (`SHA-256`) مع الملف المنشور على الرابط:
`https://YOUR_DOMAIN/.well-known/assetlinks.json`

بدون هذه المطابقة سيظهر شريط عنوان Chrome في أعلى التطبيق.

### كيف تحصل على بصمة `SHA-256`؟

1. **إذا استخدمت PWABuilder لتوليد `.aab` / `.apk`**:
   - عند تنزيل الحزمة المضغوطة من PWABuilder ستجد بداخلها ملف `assetlinks.json` يحتوي جاهزاً على بصمة التوقيع المولّدة لمفتاحك.
2. **إذا رفعت التطبيق على Google Play Console (الأهم للنشر الرسمي)**:
   - افتح **Google Play Console → اختر تطبيقك → Release (أو Test and release) → Setup → App integrity → App signing**.
   - انسخ قيمة **SHA-256 certificate fingerprint** تحت قسم **App signing key certificate**.
   - *(ملاحظة احترافية: أضف بصمة **App signing key** وبصمة **Upload key** معاً داخل المصفوفة ليعمل التطبيق بملء الشاشة سواء ثبّته من المتجر أو كملف اختبار APK مباشرة)*.
3. **إذا كان لديك ملف Keystore محلي (`.jks` / `.keystore`)**:
   ```bash
   keytool -list -v -keystore my-release-key.jks -alias my-key-alias
   ```
   ثم انسخ السطر المقابل لـ `SHA256:`.

---

## 4. تحديث `assetlinks.json` (بطريقتين)

### الطريقة 1: تعديل الملف مباشرة قبل البناء
افتح الملف `public/.well-known/assetlinks.json` واستبدل الأصفار ببصمتك الحقيقية:

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "cloud.qitahpartscompass.app",
      "sha256_cert_fingerprints": [
        "AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99"
      ]
    }
  }
]
```
*(تستطيع أيضاً توليد هذا الملف ونسخه أو تحميله جاهزاً من داخل التطبيق عبر نافذة **«متاجر الجوال والنشر»**).*

### الطريقة 2: عبر متغير البيئة في الخادم (بدون إعادة بناء)
عند تشغيل التطبيق عبر `server.ts` (مثل Cloud Run)، يدعم الخادم متغيرات البيئة التالية تلقائياً:
```env
ANDROID_PACKAGE_NAME="cloud.qitahpartscompass.app"
ANDROID_SHA256_FINGERPRINTS="بصمة_App_Signing,بصمة_Upload_Key"
```
بمجرد حفظ المتغيرات وإعادة تشغيل الخدمة، سيُرجع الخادم الملف محدَّثاً فوراً على `/.well-known/assetlinks.json` بنوع `application/json`.

---

## 5. توليد حزمة أندرويد (`.aab` / `.apk`) باسم الحزمة الاحترافي

بعد ربط النطاق الخاص وتحديث `assetlinks.json`:

1. تأكد من فتح الروابط التالية في المتصفح بنجاح (حالة `200 OK`):
   - `https://YOUR_DOMAIN/manifest.webmanifest`
   - `https://YOUR_DOMAIN/.well-known/assetlinks.json`
   - `https://YOUR_DOMAIN/offline.html`
2. افتح موقع [PWABuilder](https://www.pwabuilder.com) وأدخل رابط **نطاقك الخاص** (`https://YOUR_DOMAIN`).
3. اختر **Package For Stores → Android** وتأكد من الإعدادات:
   - **Package ID**: `cloud.qitahpartscompass.app`
   - **App name**: `قطعة`
   - **Display mode**: `standalone`
   - **Status bar / Splash background color**: `#020617`
4. أو باستخدام أداة سطر الأوامر **Bubblewrap CLI**:
   ```bash
   npx @bubblewrap/cli init --manifest=https://YOUR_DOMAIN/manifest.webmanifest
   npx @bubblewrap/cli build
   ```

---

## 6. التحقق النهائي من اختفاء شريط المتصفح

1. تأكد عبر أداة فحص Google الرسمية أن الرابط معتمد:
   `https://digitalassetlinks.googleapis.com/v1/statementlists:check?source.web.site=https://YOUR_DOMAIN&relation=delegate_permission/common.handle_all_urls&target.android_app.package_name=cloud.qitahpartscompass.app&target.android_app.sha256_cert_fingerprint=YOUR_SHA256`
   يجب أن ترى `"linked": true`.
2. ثبّت التطبيق على جهاز أندرويد:
   - إذا كانت هناك نسخة قديمة مثبتة، احذفها أولاً أو امسح بيانات تطبيق Chrome/التطبيق حتى لا يحتفظ بالكاش القديم للتحقق.
   - عند الفتح سيعمل التطبيق بملء الشاشة بدون شريط عنوان Chrome، وبانسيابية مع زر الرجوع وشاشة البداية الداكنة ودعم العمل دون اتصال.
