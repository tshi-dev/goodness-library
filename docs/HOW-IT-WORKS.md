# How it works

One site, many libraries. The site lives once in `_template/site/`; each library is a settings file and a few pictures.

```
_template/site/          the shared site: index.html, video.js, sw.js, api/, daily.json, q/, img/
Example Library/
  library.json           the settings (below)
  assets/                logo.png, icon-192.png, icon-512.png, apple-touch-icon.png, og-image.png, site-shot.webp
  custom.css / custom.js optional: anything special to this library only
  quran-site/            the built site: this folder is what you publish
build.py                 python build.py "Example Library"
_tools/fetch_mushaf.py   downloads the 604 Mushaf pages once
_tools/protect.js        optional: scrambles the built code and locks it to your addresses
_tests/check-text.js     text-fit checker, run inside the page
```

Change the site for everyone: edit `_template/site/`, then rebuild each library.
Change one library: edit its `library.json`, or add `custom.css` / `custom.js`.

## library.json

| Field | Meaning |
|---|---|
| `name` | The person's name, shown as «مكتبة …». No quote marks or `< > &`. |
| `short_name` | The name under the icon on the phone's home screen. |
| `form` | `m` = له (one man), `f` = لها (one woman), `pl` = لهم (several people). Every دعاء on the site follows it. |
| `site_url` | The address the site will be published at. Used for the QR code, share links and the domain lock. |
| `extra_hosts` | Other addresses the same build is published at (optional). |
| `city` | Default city for prayer times (Umm al-Qura). Visitors can change it. |
| `ehsan` | Link to a donation campaign for the person on [ehsan.sa](https://ehsan.sa) (optional). |
| `share_name`, `share_form` | A shorter name and form for share pictures and videos (optional). |
| `adhans`, `adhan_default` | Extra adhan recordings: `[["id", "name", "file in assets/"]]`, and which one is chosen first. |
| `bg`, `colors` | Background colour, and CSS variables to override (optional). |
| `version` | Raise it when you change the icons, so phones fetch the new ones. |
| `vapid_public` | The public key for notifications with the site closed (see below). Empty = only open-site notifications. |

## Publishing

Any static host works for the site. Closed-site notifications and the live Haram video need the small server functions in `api/`,
which are written for [Vercel](https://vercel.com) (free Hobby plan):

```
cd "Example Library/quran-site"
npx vercel deploy --prod
```

## Notifications with the site closed (web push)

The phone sends its choices to `api/push-sub` (saved in Upstash Redis, one list per site address). Once a day at 00:01 Saudi time
QStash calls `api/tick` with `{plan}`; it books one QStash call per minute that has anything due (prayer times per city, alerts before
the adhan, morning and evening adhkar, the day's random dhikr). At each booked minute `api/tick` sends to every phone due then.

Setup, once per Vercel project:
1. In Vercel: Storage → add **Upstash for Redis** and **Upstash QStash** (free), and connect both to the project.
2. Make a key pair: `npx web-push generate-vapid-keys`.
3. Add the environment variables `VAPID_PUBLIC`, `VAPID_PRIVATE` and `VAPID_SUBJECT` (your site address or `mailto:` address) to the project.
4. Put the public key in `library.json` as `vapid_public`, rebuild and deploy.

Free limits: QStash 1,000 messages a day (about 20 to 40 per library a day, whatever the number of phones). Redis 500,000 commands a month,
shared by all libraries on one account. Each library takes up to 500 phones.
On iPhone, push works only after the site is added to the Home Screen (iOS 16.4+). Closed-site notifications use the phone's own sound;
the adhan recording plays when the site is open or when the notification is tapped.

## Code protection (optional)

Run `npm install` once in `_tools/`. From then on `build.py` scrambles the page's code and locks it to `site_url` and `extra_hosts`
(plus localhost). A copy opened anywhere else, including a saved file, goes to your site instead. `vercel.json` also stops other sites
from showing yours in a frame. Set `NOPROTECT=1` before building to get readable code while debugging; do not publish that build.
If you add a new address later, add it to `extra_hosts` and rebuild, or that address will send visitors away.

## Share pictures and video: text rules

Pictures (`drawCard` in index.html) and the recitation video (`video.js`) follow the same rules:
1. Text fits its box at the largest size that fits, never smaller than 28 px.
2. Lines are balanced, so no word is left alone on the last line. Accepted exceptions: verses of three words or fewer, and a few verses with very long words.
3. One-line headings and sources shrink to fit their width.
4. A video of several verses stops at the last verse whose text fits the card, and at 59 s (the WhatsApp status limit).

Before publishing a change to these: build, open the site, and paste `_tests/check-text.js` into the browser console.
It checks every daily verse, hadith, dhikr, dua, and every verse of the Quran for the video. Problems must be 0.

## The status advert (صورة للحالة)

The share menu can make a status picture that shows the site on a phone, from `assets/site-shot.webp`: a 390×844 screenshot
of the library's home page at 3×, resized to 780 wide. Retake it when the home page changes.

## Content and limits

- Mushaf: the 604-page Madinah Mushaf, King Fahd Glorious Quran Printing Complex, via files.quran.app (`_tools/fetch_mushaf.py`). Page map from alquran.cloud.
- Quran text: Tanzil (via alquran.cloud). Tafsir: «التفسير الميسر».
- Daily verses and hadith (`daily.json`): hadith from Sahih al-Bukhari and Sahih Muslim only.
- Recitation: mp3quran.net. The recitation video uses everyayah.com (one file per verse).
- Live broadcast: the Saudi Broadcasting Authority's channels (Quran TV and Sunnah TV). Quran radio stream from the mp3quran.net list.
- Religious limits: [KSA-PRACTICES.md](KSA-PRACTICES.md). No counters of deeds, no split group khatma, no anniversaries.
