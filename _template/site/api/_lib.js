// Shared by the push functions (files starting with _ are not endpoints on Vercel).
// Settings come from the Vercel project: VAPID_*, KV_REST_API_URL/TOKEN (Upstash Redis), QSTASH_* (Upstash QStash).
import webpush from 'web-push';
import { Redis } from '@upstash/redis';
import { Client, Receiver } from '@upstash/qstash';

export const redis = new Redis({ url: process.env.KV_REST_API_URL, token: process.env.KV_REST_API_TOKEN });
export const qstash = new Client({ token: process.env.QSTASH_TOKEN, baseUrl: process.env.QSTASH_URL });
export const receiver = new Receiver({ currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY, nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY });
if (process.env.VAPID_PUBLIC && process.env.VAPID_PRIVATE) webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'https://github.com/tshi-dev/goodness-library', process.env.VAPID_PUBLIC, process.env.VAPID_PRIVATE);
export { webpush };

// only real push services, never an arbitrary address
const PUSH_HOSTS = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
export function okSub(sub) {
  try { return !!(sub && sub.keys && sub.keys.p256dh && sub.keys.auth && PUSH_HOSTS.test(new URL(sub.endpoint).hostname)); } catch (e) { return false; }
}
export const subsKey = host => 'subs:' + host;
export async function subId(endpoint) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return [...new Uint8Array(h)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}

// ---- prayer times: the same calculation as the site (Umm al-Qura: Fajr 18.5°, Isha 90 min, 120 in Ramadan) ----
const R = Math.PI / 180, sin = d => Math.sin(d * R), cos = d => Math.cos(d * R), tan = d => Math.tan(d * R);
const asin = x => Math.asin(x) / R, acos = x => Math.acos(x) / R, atan2 = (y, x) => Math.atan2(y, x) / R, acot = x => Math.atan(1 / x) / R;
const fixA = a => a - 360 * Math.floor(a / 360), fixH = h => h - 24 * Math.floor(h / 24);
function julian(y, m, d) { if (m <= 2) { y--; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
function sunPos(j) { const D = j - 2451545, g = fixA(357.529 + .98560028 * D), q = fixA(280.459 + .98564736 * D), L = fixA(q + 1.915 * sin(g) + .02 * sin(2 * g)), e = 23.439 - .00000036 * D; const RA = fixH(atan2(cos(e) * sin(L), cos(L)) / 15); return { decl: asin(sin(e) * sin(L)), eqt: q / 15 - RA }; }
function hijriMonth(dateUTC) { try { return +new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', timeZone: 'UTC' }).format(dateUTC); } catch (e) { return 0; } }
// local times in hours for local date y-m-d at UTC offset tz (hours)
export function calcTimes(y, m, d, lat, lng, tz) {
  const J = julian(y, m, d) - lng / 360, mid = t => fixH(12 - sunPos(J + t).eqt);
  const ang = (a, t, ccw) => { const dc = sunPos(J + t).decl, v = acos((-sin(a) - sin(dc) * sin(lat)) / (cos(dc) * cos(lat))) / 15; return mid(t) + (ccw ? -v : v); };
  const asr = (f, t) => { const dc = sunPos(J + t).decl; return ang(-acot(f + tan(Math.abs(lat - dc))), t); };
  const r = { fajr: ang(18.5, 5 / 24, 1), dhuhr: mid(12 / 24), asr: asr(1, 13 / 24), maghrib: ang(.833, 18 / 24) };
  for (const k in r) r[k] += tz - lng / 15;
  r.isha = r.maghrib + (hijriMonth(new Date(Date.UTC(y, m - 1, d))) === 9 ? 120 : 90) / 60;
  return r;
}
export const PN = { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
const RZ = ['أستغفر الله وأتوب إليه', 'سبحان الله وبحمده، سبحان الله العظيم', 'لا إله إلا الله وحده لا شريك له', 'اللهم صلِّ وسلّم على نبينا محمد', 'لا حول ولا قوة إلا بالله', 'سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر', 'حسبي الله لا إله إلا هو، عليه توكلت'];
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

// the wording of every notification, in one place
export const NOTE = {
  adhan: (k, city) => ({ title: 'أذان ' + PN[k], body: 'حان وقت صلاة ' + PN[k] + (city ? ' في ' + city : ''), url: '#/adhan/' + k, tag: 'adhan' }),
  pre: (k, min) => ({ title: 'أذان ' + PN[k] + ' بعد ' + ar(min) + ' دقائق', body: 'تهيّأ للصلاة', url: '#/prayer', tag: 'pre' }),
  az: (when, i) => ({ title: 'أذكار ' + when, body: 'حان وقت أذكار ' + when + '، اضغط للبدء', url: '#/adhkar/' + i, tag: 'az' }),
  dhikr: text => ({ title: text, body: '', url: '#/tasbeeh', tag: 'rz' }),
  test: () => ({ title: 'تجربة التنبيه', body: 'التنبيهات تعمل على جوالك والموقع مغلق', url: '#/settings', tag: 'test' }),
};
// one of each kind, for the samples button
export const samples = c => [NOTE.adhan('dhuhr', c.city), NOTE.pre('asr', 10), NOTE.az('الصباح', 0), NOTE.dhikr(RZ[1]), ...(c.dua ? [NOTE.dhikr(c.dua)] : [])];

// keep only what we understand from a phone's settings
export function cleanCfg(c) {
  c = c || {}; const a = c.adhan || {}, r = c.remind || {}, p = a.p || {};
  const num = (v, lo, hi, def) => (typeof v === 'number' && v >= lo && v <= hi) ? v : def;
  return {
    lat: num(c.lat, -90, 90, 26.3), lng: num(c.lng, -180, 180, 44.8), tz: Math.round(num(c.tz, -720, 840, 180)),
    city: String(c.city || '').slice(0, 40).replace(/[<>&"]/g, ''),
    dua: /^[؀-ۿ\s،]{0,80}$/.test(c.dua || '') ? c.dua : '',
    adhan: { on: !!a.on, pre: [0, 5, 10, 15].includes(a.pre) ? a.pre : 0, p: Object.fromEntries(Object.keys(PN).map(k => [k, p[k] !== 0 && p[k] !== false])) },
    remind: { az: !!r.az, rnd: !!r.rnd, n: [3, 5, 8, 12].includes(r.n) ? r.n : 4 },
  };
}
export const anyOn = c => c.adhan.on || c.remind.az || c.remind.rnd;

// random dhikr: the same 12 moments for every phone of a library on a given day (so one scheduled call serves them all)
function slots(dayKey) {
  let h = 2166136261; for (const ch of dayKey) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return Array.from({ length: 12 }, (_, i) => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return 8 * 60 + Math.floor((i + (h % 1000) / 1000) * 70); }); // 8:00 to 22:00
}
// everything due for one phone on its local day y-m-d: [{t (UTC ms, whole minute), title, body, url, tag}]
export function eventsFor(c, y, m, d) {
  const out = [], tzh = c.tz / 60, base = Date.UTC(y, m - 1, d) - tzh * 3600000, at = h => Math.round((base + h * 3600000) / 60000) * 60000;
  const T = calcTimes(y, m, d, c.lat, c.lng, tzh);
  if (c.adhan.on) for (const k of Object.keys(PN)) if (c.adhan.p[k]) {
    out.push({ t: at(T[k]), ...NOTE.adhan(k, c.city) });
    if (c.adhan.pre) out.push({ t: at(T[k] - c.adhan.pre / 60), ...NOTE.pre(k, c.adhan.pre) });
  }
  if (c.remind.az) {
    out.push({ t: at(T.fajr + 1 / 3), ...NOTE.az('الصباح', 0) });
    out.push({ t: at(T.asr + 1 / 3), ...NOTE.az('المساء', 1) });
  }
  if (c.remind.rnd) {
    const S = slots(`${y}-${m}-${d}`), list = c.dua ? RZ.concat(c.dua) : RZ;
    for (let i = 0; i < c.remind.n; i++) { const min = S[Math.floor(i * 12 / c.remind.n)]; out.push({ t: at(min / 60), ...NOTE.dhikr(list[Math.floor(Math.random() * list.length)]) }); }
  }
  return out;
}
// the phone's local dates that overlap [from, to]
export function localDays(c, from, to) {
  const days = [], seen = new Set();
  for (let t = from - 86400000; t <= to + 86400000; t += 3600000) {
    const l = new Date(t + c.tz * 60000), k = l.toISOString().slice(0, 10);
    if (!seen.has(k)) { seen.add(k); days.push([l.getUTCFullYear(), l.getUTCMonth() + 1, l.getUTCDate()]); }
  }
  return days;
}
export function eventsBetween(c, from, to) {
  return localDays(c, from, to).flatMap(([y, m, d]) => eventsFor(c, y, m, d)).filter(e => e.t >= from && e.t <= to);
}

// ask QStash to call /api/tick at each of these minutes; the same minute is only booked once per library
export async function book(origin, host, minutes) {
  const uniq = [...new Set(minutes)].filter(t => t > Date.now() + 20000);
  await Promise.all(uniq.map(t => qstash.publishJSON({
    url: origin + '/api/tick', body: { t }, notBefore: Math.floor(t / 1000), deduplicationId: (host + '-' + t).replace(/[^a-zA-Z0-9-]/g, '-'), retries: 2,
  }).catch(e => console.error('book failed', t, e && e.message))));
  return uniq.length;
}
