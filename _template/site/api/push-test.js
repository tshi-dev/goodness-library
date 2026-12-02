// Test notifications for a closed site: answers at once, then sends after `delay` seconds.
// {sample:true} sends one of each kind (adhan, before the adhan, adhkar, dhikr, dua), a few seconds apart.
import { waitUntil } from '@vercel/functions';
import { webpush, okSub, cleanCfg, NOTE, samples } from './_lib.js';

export async function POST(request) {
  let b; try { b = await request.json(); } catch (e) { return Response.json({ error: 'bad json' }, { status: 400 }); }
  const { sub, delay, sample, cfg } = b || {};
  if (!okSub(sub)) return Response.json({ error: 'bad subscription' }, { status: 400 });
  if (!process.env.VAPID_PUBLIC || !process.env.VAPID_PRIVATE) return Response.json({ error: 'push keys missing' }, { status: 500 });
  const wait = Math.min(Math.max(Number(delay) || 20, 5), 40) * 1000;
  const list = sample ? samples(cleanCfg(cfg)) : [NOTE.test()];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  waitUntil((async () => {
    await sleep(wait);
    for (const [i, n] of list.entries()) {
      // each sample its own tag so they stay side by side instead of replacing each other
      await webpush.sendNotification(sub, JSON.stringify({ ...n, tag: n.tag + (sample ? '-s' + i : '') }), { TTL: 600, urgency: 'high' }).catch(e => console.error('push failed', e && e.statusCode));
      if (i < list.length - 1) await sleep(3500);
    }
  })());
  return Response.json({ ok: true, seconds: wait / 1000, count: list.length });
}
