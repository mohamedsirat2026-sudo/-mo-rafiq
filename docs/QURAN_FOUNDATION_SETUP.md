# ربط المصحف والتلاوات — Quran Foundation

المصحف الداخلي يعمل افتراضيًا عبر AlQuran Cloud دون مفتاح API. هذا المستند يشرح خيار Quran Foundation البديل لمن يريد ربط خادم مخصص. لا تضع أي مفتاح سري في ملفات الواجهة أو داخل GitHub.

## المصدر الافتراضي: AlQuran Cloud

- النص العثماني: `GET https://api.alquran.cloud/v1/surah/{number}/quran-uthmani`
- قائمة طبعات الصوت: `GET https://api.alquran.cloud/v1/edition/format/audio?language=ar`
- تلاوة سورة بقارئ: `GET https://api.alquran.cloud/v1/surah/{number}/{edition}`
- لا يحتاج هذا المسار إلى مفتاح API. يعرض التطبيق النص كما يرده المصدر، ويشغّل الصوت آيةً آيةً دون إعادة استضافة الملفات.
- المصدر: [AlQuran Cloud API](https://alquran.cloud/api) و[شروط الاستخدام](https://alquran.cloud/terms-and-conditions).
- شروط المصدر تسمح بعرض النص مع إبقائه كما هو ونسبة المصدر. التسجيلات لها حقوق خاصة بالقراء؛ راجع الشروط قبل أي استخدام تجاري.

## لماذا قد نحتاج خادمًا اختياريًا؟

الموقع الحالي منشور كواجهة ثابتة على GitHub Pages. إذا اخترت Quran Foundation بدل المصدر الافتراضي، فواجهاته الحديثة تتطلب OAuth2 Client Credentials؛ ويجب أن يبقى `client_secret` على الخادم. لذلك لا يمكن استدعاء Content APIs من JavaScript الموجود في المتصفح مع سر مكشوف.

## ما أُضيف إلى المستودع

- `api/quran.js`: Vercel Serverless Function آمنة للحصول على Token ثم تمرير طلبات القراءة والتلاوات.
- `vercel.json`: إعداد نشر الوظيفة.
- `config.js`: إعداد عام للواجهة، ويحتوي `apiBase` فقط؛ لا تضع فيه أسرارًا.
- الموارد التي تدعمها الوظيفة:
  - `/api/quran?resource=chapters`
  - `/api/quran?resource=verses&chapter=1&page=1&per_page=50` → Quran Foundation `GET /verses/by_chapter/1`
  - `/api/quran?resource=reciters` (قائمة قراء التلاوات الكاملة)
  - `/api/quran?resource=chapter-audio&reciter=RECITER_ID&chapter=1` (معرّف القارئ يجب أن يأتي من `chapter_reciters`)

## إعداد Quran Foundation

1. افتح [Quran Foundation Developer Console](https://developers.quran.foundation/) وأنشئ تطبيقًا من نوع Backend / Server.
2. أنشئ بيانات Client ID وClient Secret لتطبيق Backend/Server مع Client Credentials grant، واستخدم نطاق `content` كما تحدده وثائق Content API.
3. لا ترسل Client Secret في محادثة أو بريد أو ملف داخل المستودع.

## نشر خادم Quran Foundation الاختياري

1. اربط المستودع نفسه مع Vercel أو استورد المشروع إليه؛ سيقرأ Vercel ملف `vercel.json` والملفات داخل `api/`.
2. أضف Environment Variables التالية في إعدادات مشروع Vercel:
   - `QF_CLIENT_ID`
   - `QF_CLIENT_SECRET`
   - `QF_SCOPE=content`
   - `APP_ORIGIN=https://mohamedsirat2026-sudo.github.io`
3. استخدم Production API عند توفر صلاحيات القراءة الكاملة. بيئة Pre-Production في وثائق Quran Foundation محدودة بسورتي الفاتحة والبقرة.
4. بعد النشر، اختبر:
   - `/api/quran?resource=chapters`
   - `/api/quran?resource=verses&chapter=1&page=1`
   - `/api/quran?resource=reciters`
5. ضع عنوان Vercel العام فقط في `config.js` تحت `apiBase`.

## ملاحظات الدقة والترخيص

- لا تغيّر النص القرآني أو تعيد توليده.
- اعرض النص كما يرده المصدر، مع نسبته إلى Quran Foundation.
- لا تعِد استضافة ملفات الصوت. شغّل روابط المصدر وفق شروط المطور الرسمية.
- احتفظ بمصدر كل ترجمة أو تفسير وحقوقه.
- لا تُظهر أي ميزة «تصحيح تلاوة آلي» قبل بناء نموذجها واختباره على بيانات علمية معتمدة ومراجعته مع متخصصين.
