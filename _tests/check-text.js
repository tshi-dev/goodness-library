// Text check for the share pictures and the recitation video. Run it before every deploy:
// open the built site in the preview, paste this file into the console (or javascript_tool), read the result.
// Rules checked, for every text the site can put on a picture or video:
//   1. it fits its box at a size of at least 28 px
//   2. no line holds a single word at the end of the text (verse markers do not count as words)
//   3. one-line labels (heading, source) fit their width
// Uses the page's own fitLines / fitOne / vLayout, so it tests the real code.
(async () => {
  await loadDaily(); await document.fonts.ready;
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const maxW = 1080 - 300, maxH = 1380 - 590, bad = [], okLong = [];
  const lone = L => L.length > 1 && L.at(-1).trim().split(/\s+/).length < 2;
  const card = (text, what, big) => {
    const t = fitLines(x, text, maxW, maxH, big, 28, 400, 1.8);
    if (t.lines.length * t.lh > maxH) bad.push(['too long', what, t.fs]);
    else if (lone(t.lines)) bad.push(['word alone', what, t.lines.at(-1)]);
  };
  DAILY.v.forEach(v => card('﴿' + v[2] + '﴾', 'verse ' + v[0] + ':' + v[1], 92));
  DAILY.h.forEach((h, i) => { card('«' + h[0] + '»', 'hadith ' + i, 92); if (fitOne(x, h[1], maxW, 32, 20, 400) < 20) bad.push(['source too wide', 'hadith ' + i]); });
  Object.keys(ADHKAR).forEach(k => ADHKAR[k].forEach((z, i) => card(z.t.replace(/\s+/g, ' ').trim(), 'dhikr ' + k + ' ' + i, 92)));
  (typeof DUAS !== 'undefined' ? DUAS : []).forEach((d, i) => card(d, 'dua ' + i, 92));
  card('«إذا مات الإنسان انقطع عنه عمله إلا من ثلاثة: إلا من صدقة جارية، أو علم يُنتفع به، أو ولد صالح يدعو له»', 'invite', 78);
  // video: every single verse, and the first 15-verse range of every surah
  let vids = 0;
  if (typeof vLayout === 'function') for (let s = 1; s <= 114; s++) {
    const rows = await loadSurah(s), check = (a, n) => {
      const lay = m => vLayout(x, rows.slice(a - 1, a - 1 + m).map(r => r[0]), a, maxW, maxH); vids++;
      let L = lay(n); while (n > 1 && L.lines.length * L.fs * 1.8 > maxH) L = lay(--n); // same rule as the video: drop verses that do not fit
      if (L.lines.length * L.fs * 1.8 > maxH) bad.push(['video too long', s + ':' + a + '+' + n, L.fs]);
      else if (L.lines.length > 1 && L.lines.at(-1).filter(t => !t.m).length < 2) {
        // accepted: verses of 3 words or fewer (2 + 1 is the only split), and very long words at the largest size
        const w = rows.slice(a - 1, a - 1 + n).map(r => r[0]).join(' ').split(' ').filter(Boolean).length;
        if (w > 3) (L.fs >= 90 ? okLong : bad).push(['video word alone', s + ':' + a + '+' + n]);
      }
    };
    for (let a = 1; a <= rows.length; a++) check(a, 1);
    check(1, Math.min(15, rows.length));
  }
  return { checked: { verses: DAILY.v.length, hadith: DAILY.h.length, videoLayouts: vids }, acceptedLongWords: okLong.length, problems: bad.length, first: bad.slice(0, 15) };
})();
