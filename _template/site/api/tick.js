// Called only by QStash (signature checked):
//  {t}: a booked minute. Every phone of this library that has something due at that minute gets it now.
//  {plan:true}: once a day. Books every minute needed in the next 27 hours, one call per minute for all phones.
import { redis, receiver, webpush, subsKey, cleanCfg, anyOn, eventsBetween, book } from './_lib.js';

export async function POST(request) {
  const raw = await request.text();
  const ok = await receiver.verify({ signature: request.headers.get('upstash-signature') || '', body: raw }).catch(() => false);
  if (!ok) return new Response('not from the scheduler', { status: 401 });
  let body = {}; try { body = JSON.parse(raw); } catch (e) { /* empty */ }
  const host = new URL(request.url).host, origin = 'https://' + host, key = subsKey(host);
  const all = (await redis.hgetall(key)) || {};
  const phones = Object.entries(all).map(([id, v]) => { try { const o = typeof v === 'string' ? JSON.parse(v) : v; return { id, sub: o.sub, cfg: cleanCfg(o.cfg) }; } catch (e) { return null; } }).filter(p => p && anyOn(p.cfg));

  if (body.plan) {
    const now = Date.now(), mins = phones.flatMap(p => eventsBetween(p.cfg, now, now + 27 * 3600000).map(e => e.t));
    return Response.json({ ok: true, phones: phones.length, booked: await book(origin, host, mins) });
  }

  const t = Number(body.t); if (!t) return Response.json({ error: 'no time' }, { status: 400 });
  let sent = 0, gone = 0;
  await Promise.all(phones.map(async p => {
    const due = eventsBetween(p.cfg, t - 30000, t + 30000);
    for (const e of due) {
      try { await webpush.sendNotification(p.sub, JSON.stringify({ title: e.title, body: e.body, url: e.url, tag: e.tag }), { TTL: 900, urgency: 'high' }); sent++; }
      catch (err) { if (err && (err.statusCode === 404 || err.statusCode === 410)) { await redis.hdel(key, p.id); gone++; break; } console.error('push failed', err && err.statusCode); }
    }
  }));
  return Response.json({ ok: true, sent, gone });
}
