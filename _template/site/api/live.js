// A fresh link to the official live broadcast (Saudi Broadcasting Authority, aloula.sba.sa):
// Quran TV (Masjid al-Haram) and Sunnah TV (Masjid an-Nabawi). The official API cannot be called from the browser
// and its links expire within seconds, so the page asks here right before playing.
const CH = { haram: 7, nabawi: 6 };

export async function GET(request) {
  const id = CH[new URL(request.url).searchParams.get('ch')];
  if (!id) return Response.json({ error: 'unknown channel' }, { status: 400 });
  try {
    const r = await fetch(`https://aloula.faulio.com/api/v1.1/channels/${id}/player/live`, { headers: { Accept: 'application/json' } });
    const j = await r.json();
    const hls = j && j.streams && j.streams.hls;
    // only the broadcaster's own video host, never another address
    if (typeof hls !== 'string' || !/^https:\/\/live\.kwikmotion\.com\//.test(hls)) throw new Error('no stream');
    return Response.json({ hls }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return Response.json({ error: 'unavailable' }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
