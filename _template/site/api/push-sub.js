// A phone saves (or removes) its notification choices. Then the minutes it needs until the next daily plan are booked,
// and the daily plan for this library is made sure to exist (once a day just after midnight in Saudi Arabia).
import { redis, qstash, okSub, subsKey, subId, cleanCfg, anyOn, eventsBetween, book } from './_lib.js';

const MAX_PHONES = 500; // per library, keeps the free plans safe

export async function POST(request) {
  let body; try { body = await request.json(); } catch (e) { return Response.json({ error: 'bad json' }, { status: 400 }); }
  const { sub, cfg } = body || {};
  if (!okSub(sub)) return Response.json({ error: 'bad subscription' }, { status: 400 });
  const url = new URL(request.url), host = url.host, origin = 'https://' + host, key = subsKey(host), id = await subId(sub.endpoint);
  const c = cleanCfg(cfg);

  if (!anyOn(c)) { await redis.hdel(key, id); return Response.json({ ok: true, removed: true }); }
  if (!(await redis.hexists(key, id)) && (await redis.hlen(key)) >= MAX_PHONES) return Response.json({ error: 'full' }, { status: 429 });
  await redis.hset(key, { [id]: JSON.stringify({ sub: { endpoint: sub.endpoint, keys: sub.keys }, cfg: c, at: Date.now() }) });

  // this phone's moments from now until a little after tomorrow's plan
  const now = Date.now(), booked = await book(origin, host, eventsBetween(c, now, now + 27 * 3600000).map(e => e.t));
  // the daily plan for this library (same id every time, so it is created once and then just kept)
  await qstash.schedules.create({ scheduleId: ('plan-' + host).replace(/[^a-zA-Z0-9-]/g, '-'), destination: origin + '/api/tick', cron: '1 21 * * *', body: JSON.stringify({ plan: true }), headers: { 'Content-Type': 'application/json' } })
    .catch(e => console.error('schedule failed', e && e.message));
  return Response.json({ ok: true, booked });
}
