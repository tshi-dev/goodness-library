<p align="center"><img src="Example Library/assets/og-image.png" alt="مكتبة الخير" width="560"></p>

<h1 align="center">مكتبة الخير · Goodness Library</h1>

<p align="center" dir="rtl">موقع صدقة جارية باسم من تحب: مصحف المدينة كاملاً، وتلاوة بصوت قرّاء المملكة، وأوقات الصلاة والأذان، والأذكار، والمسبحة، والقبلة، والختمة.<br>يعمل على الجوال مثل التطبيق، وينبّه للصلاة والجوال مقفل، وكل ما فيه مجاني.</p>

<p align="center">A sadaqa jariya website in the name of someone you love: the full Madinah Mushaf, recitations, prayer times with the adhan, adhkar, a tasbeeh counter, the qibla and a khatma tracker.<br>It installs on a phone like an app, sends prayer reminders while the phone is locked, and costs nothing to run.</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/github/license/tshi-dev/goodness-library" alt="AGPL-3.0 licence"></a>
  <img src="https://img.shields.io/badge/PWA-installable-1f4d33" alt="Installable web app">
  <img src="https://img.shields.io/badge/hosting-Vercel_free-000000?logo=vercel" alt="Free hosting on Vercel">
  <img src="https://img.shields.io/badge/Arabic-RTL-b8913a" alt="Arabic, right to left">
</p>

<p align="center"><a href="#كيف-تصنع-مكتبة">العربية</a> | <a href="#make-a-library">English</a></p>

<p align="center"><img src=".github/screens/strip.jpg" alt="The home page, the Mushaf, the recitation player, prayer times, adhkar and the tasbeeh counter" width="100%"></p>

<div dir="rtl">

## وش فيها

- **المصحف:** مصحف المدينة ٦٠٤ صفحات بجودة عالية، صفحة أو صفحتين جنب بعض، مع التفسير الميسر والعلامات، والصفحات التي فتحتها تبقى بدون إنترنت.
- **التلاوة:** ٣٨ قارئاً من المملكة أولاً وكل قرّاء mp3quran بالبحث، وتكمل والجوال مقفل.
- **الصلاة:** أوقات أم القرى لأي مدينة، وأذان تختاره، وتنبيه قبل الأذان.
- **تنبيهات والموقع مقفل:** الأذان، وأذكار الصباح والمساء، وذكر عشوائي خلال اليوم.
- **الأذكار:** ١٤ باباً، من الصباح والمساء إلى الرقية وزيارة القبور، لكل ذكر عدّاد.
- **المسبحة والقبلة والختمة:** ختمتي تحسب بالجزء أو الحزب أو الصفحة، سواء قرأت في الموقع أو من مصحفك.
- **البث المباشر:** الحرم المكي والمسجد النبوي على الصفحة نفسها، وإذاعة القرآن الكريم.
- **انشر الخير:** صورة آية أو حديث أو ذكر للحالة، وفيديو تلاوة بالآيات والقارئ الذي تختاره، مع رمز QR لرابط المكتبة.
- **التبرّع:** زر لحملة في منصة إحسان باسم المتوفى.
- **محتوى موثوق:** الأحاديث من الصحيحين فقط، ولا شيء خارج ما تقبله الفتوى الرسمية في المملكة ([التفاصيل](docs/KSA-PRACTICES.md)).

| | | |
|---|---|---|
| <img src=".github/screens/home.jpg" alt="الرئيسية" width="100%"> | <img src=".github/screens/mushaf.jpg" alt="المصحف" width="100%"> | <img src=".github/screens/listen.jpg" alt="التلاوة" width="100%"> |
| **الرئيسية** | **المصحف** | **التلاوة** |
| <img src=".github/screens/prayer.jpg" alt="الصلاة" width="100%"> | <img src=".github/screens/adhkar.jpg" alt="الأذكار" width="100%"> | <img src=".github/screens/khatma.jpg" alt="ختمتي" width="100%"> |
| **الصلاة** | **الأذكار** | **ختمتي** |

## كيف تصنع مكتبة

**تحتاج:** كمبيوتر عليه Python 3 و Node.js، وحساب مجاني في Vercel.

1. **انسخ المستودع** وحمّل صفحات المصحف مرة وحدة (حوالي ٧٠ ميجا):
   ```
   git clone https://github.com/tshi-dev/goodness-library
   cd goodness-library
   pip install pillow qrcode
   python _tools/fetch_mushaf.py
   ```
2. **انسخ مجلد** `Example Library` وسمّه باسم المكتبة، وعدّل `library.json`: الاسم، و`form` (`m` له، `f` لها، `pl` لهم)، والمدينة، والرابط.
3. **ابنِ الموقع:** `python build.py "اسم المجلد"`
4. **انشره:** `cd "اسم المجلد/quran-site"` ثم `npx vercel deploy --prod`
5. **اختياري:** تنبيهات والموقع مقفل (خطوات مجانية في [HOW-IT-WORKS](docs/HOW-IT-WORKS.md#notifications-with-the-site-closed-web-push))، وحماية الكود (`npm install` داخل `_tools`).

**ما تبرمج؟** افتح مساعداً ذكياً على كمبيوترك (Claude Code أو Codex) والصق:

> اصنع لي مكتبة خير من https://github.com/tshi-dev/goodness-library باسم «…» (له / لها / لهم) ومدينة «…»: اتبع README و docs/HOW-IT-WORKS.md، وابنِ الموقع، واعرضه علي قبل النشر.

</div>

## What you get

- **Mushaf:** the 604-page Madinah Mushaf in high resolution, one or two pages at a time, with التفسير الميسر and bookmarks. Pages you have opened stay available offline.
- **Recitation:** 38 Saudi reciters first, every mp3quran.net reciter by search; keeps playing with the phone locked.
- **Prayer:** Umm al-Qura times for any city, a choice of adhan, a reminder before it.
- **Notifications with the site closed:** the adhan, morning and evening adhkar, and a few dhikr reminders through the day.
- **Adhkar:** 14 sections, from morning and evening to ruqya and visiting graves, each dhikr with its own counter.
- **Tasbeeh, qibla, khatma:** the khatma counts by juz, hizb or page, whether you read on the site or from a printed Mushaf.
- **Live:** Masjid al-Haram and Masjid an-Nabawi on the page itself, and the Saudi Quran Radio.
- **Share:** a status picture of a verse, hadith or dhikr, and a recitation video with the verses and reciter you choose, with a QR code to the library.
- **Donation:** a button to a campaign on Ehsan in the person's name.
- **Careful content:** hadith from Sahih al-Bukhari and Sahih Muslim only, nothing outside the official Saudi fatwa line ([details](docs/KSA-PRACTICES.md)).

## Make a library

**You need:** Python 3, Node.js, and a free Vercel account.

```
git clone https://github.com/tshi-dev/goodness-library
cd goodness-library
pip install pillow qrcode
python _tools/fetch_mushaf.py          # the 604 Mushaf pages, once (about 70 MB)
```

1. Copy `Example Library`, rename it, and edit `library.json`: the name, `form` (`m`, `f` or `pl`, which every dua on the site follows), the city and the address.
2. Replace the pictures in `assets/` if you like (logo, icons, share image).
3. Build: `python build.py "Your Library"`
4. Publish: `cd "Your Library/quran-site"` then `npx vercel deploy --prod`
5. Optional: closed-site notifications ([setup](docs/HOW-IT-WORKS.md#notifications-with-the-site-closed-web-push), free) and code protection (`npm install` in `_tools`).

Every setting, the notification server, the text-fit rules and the build: **[docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md)**.

<details>
<summary><b>More screens</b></summary>

| | | |
|---|---|---|
| <img src=".github/screens/quran.jpg" alt="Quran index" width="100%"> | <img src=".github/screens/tasbeeh.jpg" alt="Tasbeeh" width="100%"> | <img src=".github/screens/qibla.jpg" alt="Qibla" width="100%"> |
| **Quran index** | **Tasbeeh** | **Qibla** |
| <img src=".github/screens/settings.jpg" alt="Settings" width="100%"> | | |
| **Settings** | | |

</details>

## How it is built

- One HTML file with no framework and no build tools beyond `build.py`; each library is a settings file plus its pictures.
- A service worker keeps the site, the Mushaf pages you opened and the adhan sound for offline use, and updates itself when a new version is published.
- Small Vercel functions in `api/`: saving a phone's notification choices, the daily schedule and sending (Upstash QStash), test notifications, and a fresh link to the live broadcast.
- Nothing about visitors is collected. Settings, bookmarks and the khatma stay on the phone; a phone that turns on notifications sends only its push address, city and choices.

## Credits

- Mushaf pages: King Fahd Glorious Quran Printing Complex, via [files.quran.app](https://files.quran.app). Downloaded by each user, not stored in this repository.
- Quran text: [Tanzil](https://tanzil.net) via [alquran.cloud](https://alquran.cloud). Tafsir: «التفسير الميسر», King Fahd Complex.
- Recitations: [mp3quran.net](https://mp3quran.net); per-verse audio for the video: [everyayah.com](https://everyayah.com).
- Adhan recordings: [abodehq/Athan-MP3](https://github.com/abodehq/Athan-MP3).
- Live broadcast: Saudi Broadcasting Authority (Quran TV, Sunnah TV).
- Prayer times: Umm al-Qura method.

## Licence

[AGPL-3.0](LICENSE). Use it freely for any family. If you change it and run it as a website, share your changes under the same licence.

<p align="center" dir="rtl">اللهم اجعله صدقة جارية لكل من صُنعت له مكتبة، ولمن صنعها، ولمن نشرها.</p>
