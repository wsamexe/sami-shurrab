# موقع سامي شرّاب

موقع من صفحة واحدة لتسويق سامي شرّاب (SEO لمتاجر سلة وزد)، مبني على هوية «قلم المدقّق».

## الملفات
- `src/body.html`: المحتوى (عربي وإنجليزي جنبًا إلى جنب: `.ar` و`.en`).
- `src/style.css`: التوكنز من نظام الهوية، والتنسيق، والوضعان الورقي والليلي.
- `src/app.js`: الحركة (GSAP + ScrollTrigger + Lenis)، والتبديل بين اللغتين والوضعين.
- `src/head.html`: وسوم SEO والبيانات المنظمة للنسخة المستضافة.
- `assets/`: الشعار (Emblem 02) وصورة سامي.

## البناء والمعاينة
```
bash build/build.sh
```
ينتج `index.html` (للاستضافة الفعلية مع مجلد `assets/`) و`artifact/index.html` (لمعاينة claude.ai).
للمعاينة المحلية: `powershell -File build/serve.ps1` ثم افتح http://localhost:5173

## قبل النشر
- ضع رقم واتساب في `CONFIG.whatsapp` أعلى `src/app.js` (أرقام فقط، مثل 9665XXXXXXXX)، ثم أعد البناء.
- أرقام الناسج تُضاف حين تظهر في Search Console.
