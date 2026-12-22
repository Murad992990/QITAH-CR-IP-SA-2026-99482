# خطوات استكمال نشر تطبيق «قطعة» على Google Play

تم بناء وتوقيع حزمة الأندرويد (`.aab` / `.apk`) بنجاح عبر PWABuilder.

## ما تم إنجازه بالفعل
- تحديث ملف `manifest.webmanifest` مع `scope_extensions` (`type: "origin"`).
- ترقية جميع أيقونات التطبيق إلى صيغة `32-bit RGBA sRGB PNG` (`192×192`, `512×512`, `maskable 512×512`).
- إنشاء وتفعيل صفحة سياسة الخصوصية وحذف البيانات المباشرة:
  `https://ais-pre-sd6cv2b4z5hu6hs3umq6jy-830735652794.europe-west2.run.app/privacy-policy`
- تجهيز مسار التحقق الرقمي للأندرويد:
  `https://ais-pre-sd6cv2b4z5hu6hs3umq6jy-830735652794.europe-west2.run.app/.well-known/assetlinks.json`
- حجب الوصول العام عن الملفات الشخصية المرفقة سابقاً (`/assets/aistudio`).

## الخطوات المتبقية عند الاستكمال غداً
1. **حفظ مفاتيح التوقيع بأمان:** الاحتفاظ بملفي `signing.keystore` و `signing-key-info.txt` من ملف الـ `.zip` المحمّل من PWABuilder.
2. **تفعيل الشاشة الكاملة (إخفاء شريط Chrome):** فتح ملف `assetlinks.json` داخل ملف الـ `.zip` ولصق محتواه (اسم الحزمة + بصمة `SHA-256`) في المحادثة لتحديث `public/.well-known/assetlinks.json`.
3. **الرفع على Google Play Console:**
   - رفع ملف `.aab` في الإصدار الجديد.
   - إضافة رابط سياسة الخصوصية: `https://ais-pre-sd6cv2b4z5hu6hs3umq6jy-830735652794.europe-west2.run.app/privacy-policy`
   - رفع أيقونة `512×512` ولقطات الشاشة (متوفرة للتحميل المباشر داخل نافذة المتاجر في التطبيق).
   - بعد تفعيل **Google Play App Signing**، إضافة بصمة `SHA-256` الثانية من قسم **App Integrity** داخل `assetlinks.json`.
4. **(اختياري) موقع تبوك — حي الورود:** تحديد طريقة إضافة موقع حي الورود بتبوك (`28.4138, 36.5817`) في التطبيق.
