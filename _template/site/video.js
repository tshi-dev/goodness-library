// Recitation video for sharing (WhatsApp status). Uses globals from index.html:
// drawCard, recCur, loadSurah, SURAHS, ar, pad, ic, sheet, closeSheet, toast, NAME, FROM, PRAY, SITE.
// Audio per verse from everyayah.com (it sends CORS headers, so it can be recorded; mp3quran.net does not).
// The job lives in its sheet: closing the sheet (X, cancel, Escape, page change) cancels it.
const EA=[['العفاسي','Alafasy_128kbps','مشاري العفاسي'],['الشريم','Saood_ash-Shuraym_128kbps','سعود الشريم'],['السديس','Abdurrahmaan_As-Sudais_192kbps','عبدالرحمن السديس'],['المعيقلي','MaherAlMuaiqly128kbps','ماهر المعيقلي'],['الحصري','Husary_128kbps','محمود خليل الحصري'],['المنشاوي','Minshawy_Murattal_128kbps','محمد صديق المنشاوي'],['عبدالباسط','Abdul_Basit_Murattal_192kbps','عبدالباسط عبدالصمد'],['الغامدي','Ghamadi_40kbps','سعد الغامدي'],['الدوسري','Yasser_Ad-Dussary_128kbps','ياسر الدوسري'],
 // more reciters known in the Kingdom (checked on everyayah.com, Dec 2026)
 ['القطامي','Nasser_Alqatami_128kbps','ناصر القطامي'],['الجهني','Abdullaah_3awwaad_Al-Juhaynee_128kbps','عبدالله عواد الجهني'],['علي جابر','Ali_Jaber_64kbps','علي جابر'],
 ['الشاطري','Abu_Bakr_Ash-Shaatree_128kbps','أبو بكر الشاطري'],['فارس عباد','Fares_Abbad_64kbps','فارس عباد'],['محمد أيوب','Muhammad_Ayyoub_128kbps','محمد أيوب'],
 ['بصفر','Abdullah_Basfar_192kbps','عبدالله بصفر'],['الرفاعي','Hani_Rifai_192kbps','هاني الرفاعي'],['الأخضر','Ibrahim_Akhdar_32kbps','إبراهيم الأخضر'],
 ['القحطاني','Khaalid_Abdullaah_al-Qahtaanee_192kbps','خالد القحطاني'],['بوخاطر','Salaah_AbdulRahman_Bukhatir_128kbps','صلاح بوخاطر'],['جبريل','Muhammad_Jibreel_128kbps','محمد جبريل'],
 ['العجمي','ahmed_ibn_ali_al_ajamy_128kbps','أحمد العجمي'],['الحذيفي','Hudhaify_128kbps','علي الحذيفي'],['البدير','Salah_Al_Budair_128kbps','صلاح البدير'],
 ['القاسم','Muhsin_Al_Qasim_192kbps','عبدالمحسن القاسم'],['المطرود','Abdullah_Matroud_128kbps','عبدالله المطرود']];
const VMAX=59,VSPAN=15; // a WhatsApp status is at most 60 s; at most 15 verses to pick from
// WhatsApp needs MP4 (H.264 + AAC). Safari only makes that; Chrome 126+ makes it when asked by name. Never WebM.
const vMime=()=>window.MediaRecorder&&HTMLCanvasElement.prototype.captureStream&&(window.AudioContext||window.webkitAudioContext)&&['video/mp4;codecs="avc1.42E01E,mp4a.40.2"','video/mp4;codecs=avc1,mp4a.40.2','video/mp4'].find(m=>MediaRecorder.isTypeSupported(m));
const vRec=()=>Math.max(0,EA.findIndex(e=>recCur()[1].includes(e[0]))); // the site's reciter if everyayah has him, else Alafasy
// verses side by side, Mushaf style: words, then ﴿n﴾ in gold; shrink until it fits the card's text box
// text rules (same as the pictures): fits the box, 92 px down to 28 px; never one word alone on the last line
function vLayout(x,vs,a,maxW,maxH){
 const lay=(fs,W)=>{x.font=`400 ${fs}px Amiri, FreeSerif, serif`;const sp=x.measureText(' ').width,lines=[[]];let lw=0;
  vs.forEach((t,i)=>{const ws=t.split(' ').filter(Boolean),m='﴿'+ar(a+i)+'﴾',mw=x.measureText(m).width;
   ws.forEach((s,j)=>{const w=x.measureText(s).width,need=w+(j===ws.length-1?sp+mw:0); // a verse's last word keeps its marker on the same line
    if(lw&&lw+sp+need>W){lines.push([]);lw=0}lw+=(lw?sp:0)+w;lines.at(-1).push({s,w,v:i})});
   lw+=sp+mw;lines.at(-1).push({s:m,w:mw,v:i,m:1})});
  return{fs,sp,lines}};
 // balanced lines (balanceW in index.html): narrowest width with the same number of lines
 const words=l=>l.filter(t=>!t.m).length,lone=B=>B.lines.length>1&&words(B.lines.at(-1))<2;
 const best=fs=>{const B=lay(fs,balanceW(w=>lay(fs,w).lines.length,maxW)),n=B.lines.length,wd=l=>l.reduce((s,t)=>s+t.w,0)+B.sp*(l.length-1);
  // one word (with its verse number) alone at the end: the line above hands it its last word (a number moves with its word)
  if(n>1&&words(B.lines[n-1])<2&&words(B.lines[n-2])>2){const p=B.lines[n-2].slice(),mv=[p.pop()];if(mv[0].m)mv.unshift(p.pop());const nl=[...mv,...B.lines[n-1]];if(wd(nl)<=maxW){B.lines[n-2]=p;B.lines[n-1]=nl}}
  return B};
 for(let fs=92;;fs-=2){const L=lay(fs,maxW);if(L.lines.length*fs*1.8<=maxH||fs<=28){
  let B=best(fs);
  // still alone: a slightly smaller size (up to 12 px less) often splits the lines evenly
  for(let f=fs-2;lone(B)&&f>=Math.max(28,fs-12);f-=2){const T=best(f);if(!lone(T)){B=T;break}}
  return B}}}function vDrawText(x,L,top,bot,cur){
 const lh=L.fs*1.8;let y=top+((bot-top)-L.lines.length*lh)/2+L.fs*1.1;
 x.font=`400 ${L.fs}px Amiri, FreeSerif, serif`;x.direction='rtl';x.textAlign='right';x.textBaseline='alphabetic';
 for(const ln of L.lines){let X=540+(ln.reduce((n,t)=>n+t.w,0)+L.sp*(ln.length-1))/2;
  for(const t of ln){x.fillStyle=t.m?'#b8913a':t.v===cur?'#17301f':'rgba(23,48,31,.32)';x.fillText(t.s,X,y);X-=t.w+L.sp}y+=lh}}
const vProg='<p id="vt"></p><div class="bar"><div id="vf"></div></div><p class="mut" id="vn"></p><button class="btn o b2" onclick="closeSheet()">إلغاء</button>';

// the sheet: surah, from verse, to verse (at most VSPAN verses), reciter
async function shareAyahVideo(s,a){
 let rows=await loadSurah(s).catch(()=>null);if(!rows)return toast('تعذّر التحميل، تحقق من الاتصال');
 const d=sheet(`<div class="shh"><div><h3>فيديو التلاوة</h3><span class="mut">اختر الآيات والقارئ</span></div><button class="sq" onclick="closeSheet()" aria-label="إغلاق">${ic('x')}</button></div><div id="vb" style="padding:16px 0"></div>`),b=d.querySelector('#vb');
 if(!vMime()){b.innerHTML='<p>هذا المتصفح لا يصنع الفيديو بصيغة MP4 التي يقبلها واتساب.</p><p class="mut" style="margin-top:8px">افتح الموقع في Safari على الآيفون، أو Chrome على أندرويد والحاسب.</p>';return}
 const opts=(from,to,sel)=>{let o='';for(let i=from;i<=to;i++)o+=`<option value="${i}"${i===sel?' selected':''}>${ar(i)}</option>`;return o};
 b.innerHTML=`<label class="mut" for="vsu">السورة</label><select id="vsu" style="margin:8px 0 12px">${SURAHS.map((n,i)=>`<option value="${i+1}"${i+1===s?' selected':''}>${ar(i+1)}. ${n}</option>`).join('')}</select>
 <div style="display:flex;gap:12px"><div style="flex:1"><label class="mut" for="vfr">من الآية</label><select id="vfr" style="margin:8px 0 12px"></select></div><div style="flex:1"><label class="mut" for="vto">إلى الآية</label><select id="vto" style="margin:8px 0 12px"></select></div></div>
 <label class="mut" for="vqr">القارئ</label><select id="vqr" style="margin-top:8px">${EA.map((e,i)=>`<option value="${i}"${i===vRec()?' selected':''}>${e[2]}</option>`).join('')}</select><p class="mut" style="margin:12px 0">حالة واتساب لا تزيد على دقيقة، فإن طالت الآيات اختُصر المقطع.</p><button class="btn g b2" id="vgo">${ic('play')}صنع الفيديو</button>`;
 const su=b.querySelector('#vsu'),fr=b.querySelector('#vfr'),to=b.querySelector('#vto');
 const fillTo=()=>{const f=+fr.value,keep=Math.max(f,Math.min(+to.value||f,f+VSPAN-1));to.innerHTML=opts(f,Math.min(rows.length,f+VSPAN-1),keep)};
 const fillFr=sel=>{fr.innerHTML=opts(1,rows.length,Math.min(sel,rows.length));to.innerHTML='';fillTo()};
 fillFr(a);fr.onchange=fillTo;
 su.onchange=async()=>{const n=+su.value,r=await loadSurah(n).catch(()=>null);if(!r)return toast('تعذّر التحميل، تحقق من الاتصال');s=n;rows=r;fillFr(1)};
 b.querySelector('#vgo').onclick=()=>vMake(s,+fr.value,+to.value,EA[+b.querySelector('#vqr').value],rows,d,b)}

async function vMake(s,a,z,[,dir,rname],rows,d,b){
 const ac=new(window.AudioContext||window.webkitAudioContext)();ac.resume(); // must run inside the tap, or iOS keeps the audio suspended
 const live=()=>document.body.contains(d),cnt=z-a+1;
 let tk,wl,rec,srcs=[];
 b.innerHTML=vProg;
 const say=(t,f,n)=>{if(!live())return;b.querySelector('#vt').textContent=t;b.querySelector('#vf').style.width=f*100+'%';if(n!=null)b.querySelector('#vn').textContent=n};
 try{
  let got=0;say('تحميل التلاوة',0,'');
  const auds=await Promise.all(Array.from({length:cnt},(_,i)=>fetch(`https://everyayah.com/data/${dir}/${pad(s)}${pad(a+i)}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(buf=>new Promise((ok,no)=>ac.decodeAudioData(buf,ok,no))).then(x=>{say('تحميل التلاوة',++got/cnt);return x})));
  if(!live())return;
  // keep the verses that fit in one status; at[i] = when verse i starts
  const GAP=.4,LEAD=.5,TAIL=1.6,at=[LEAD];  // a longer quiet tail: iPhone's recorder can drop the last moments
  let k=1,dur=LEAD+auds[0].duration+TAIL;
  while(k<cnt&&dur+GAP+auds[k].duration<=VMAX){at.push(dur-TAIL+GAP);dur+=GAP+auds[k].duration;k++}
  if(dur>VMAX){
   b.innerHTML=`<p>${cnt>1?'الآية '+ar(a)+' وحدها':'هذه الآية'} طولها ${ar(Math.round(dur))} ثانية، وحالة واتساب لا تزيد على ٦٠ ثانية.</p><p class="mut" style="margin:8px 0">يمكنك صنع الفيديو وإرساله في محادثة، أو قصّه في واتساب عند وضعه في الحالة.</p><button class="btn g b2" id="vok">صنع الفيديو</button><button class="btn o b2" onclick="closeSheet()">إلغاء</button>`;
   const ok=b.querySelector('#vok');await new Promise(r=>{ok.onclick=r;const t=setInterval(()=>{if(!live()){clearInterval(t);r()}},300)});
   if(!live())return;b.innerHTML=vProg}
  say('تجهيز الصورة',0,'');
  // drawCard gives the frame (header, panel, source, QR, names) with an empty text box; the verses go on top, one picture per highlighted verse
  const mk=n=>drawCard({label:'سورة '+SURAHS[s-1]+' · '+(n>1?'من الآية '+ar(a)+' إلى '+ar(a+n-1):'الآية '+ar(a)),text:'',src:'بصوت القارئ '+rname});
  let base=await mk(k);
  if(!live())return;
  const [top,bot]=base.tb||[590,(base.pb||1530)-140],q=720/1080,kt=k,lay=n=>vLayout(base.getContext('2d'),rows.slice(a-1,a-1+n).map(r=>r[0]),a,1080-300,bot-top);
  // text rule: every verse must fit the card at 28 px or more; if not, stop at the last verse that fits
  let L=lay(k);while(k>1&&L.lines.length*L.fs*1.8>bot-top){k--;L=lay(k)}
  if(k<kt){base=await mk(k);dur=at[k-1]+auds[k-1].duration+TAIL}
  const cut=k<cnt?'اختُصر المقطع حتى الآية '+ar(a+k-1)+(k<kt?' ليتّسع له النص':' ليبقى أقل من دقيقة')+'. ':'';
  say('تجهيز الصورة',0,cut);
  const cards=Array.from({length:k},(_,i)=>{const c=document.createElement('canvas');c.width=720;c.height=1280;const g=c.getContext('2d');g.drawImage(base,0,0,720,1280);g.scale(q,q);vDrawText(g,L,top,bot,i);return c});
  const V=document.createElement('canvas');V.width=720;V.height=1280;const x=V.getContext('2d'),y=((base.pb||1530)-58)*q,w=(1080-340)*q;
  const draw=(i,f)=>{x.drawImage(cards[i],0,0,720,1280);x.fillStyle='rgba(184,145,58,.25)';x.fillRect(170*q,y,w,4);x.fillStyle='#2e6a47';x.fillRect(170*q+w*(1-f),y,w*f,4)};
  draw(0,0);
  const dst=ac.createMediaStreamDestination();
  srcs=auds.slice(0,k).map(buf=>{const n=ac.createBufferSource();n.buffer=buf;n.connect(dst);return n});
  const st=new MediaStream([...V.captureStream(30).getVideoTracks(),...dst.stream.getAudioTracks()]),parts=[];
  rec=new MediaRecorder(st,{mimeType:vMime(),videoBitsPerSecond:2e6});rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
  const done=new Promise(r=>rec.onstop=r);
  try{wl=await navigator.wakeLock.request('screen')}catch(e){} // phones: keep the screen on while recording
  await ac.resume();rec.start(); // one piece: iPhone Safari loses the last pieces of a recording made in 1-second slices
 const t0=ac.currentTime;srcs.forEach((n,i)=>n.start(t0+at[i]));
  const note=cut+'أبقِ هذه الصفحة مفتوحة حتى ينتهي.';
  // a worker clock keeps frames coming in a background tab, where page timers slow to once a second
  tk=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'],{type:'text/javascript'})));
  let shown=-1;
  await new Promise(r=>tk.onmessage=()=>{const el=ac.currentTime-t0;if(!live()||el>=dur)return r();let i=0;while(i+1<k&&el>=at[i+1]-GAP/2)i++;draw(i,Math.min(1,el/dur));
   const sec=Math.floor(el);if(sec!==shown){shown=sec;say(k>1?'جارٍ التسجيل · الآية '+ar(a+i)+'، من '+ar(a)+' إلى '+ar(a+k-1):'جارٍ التسجيل',el/dur,note)}});
  await new Promise(r=>setTimeout(r,400));rec.stop();await done;await new Promise(r=>setTimeout(r,150));if(!live())return; // let the recorder hand over everything
  const blob=new Blob(parts,{type:'video/mp4'}),fl=new File([blob],'tilawa.mp4',{type:'video/mp4'}),url=URL.createObjectURL(blob),name='تلاوة-'+SURAHS[s-1]+'-'+a+(k>1?'-'+(a+k-1):'')+'.mp4';
  const canSh=navigator.canShare&&navigator.canShare({files:[fl]}),msg='صدقة جارية عن '+NAME+' '+FROM+'، '+PRAY+'\n'+SITE;
  // sharing needs a fresh tap: the one that started the recording has expired by now
  b.innerHTML=`<video src="${url}" controls playsinline style="display:block;width:100%;max-height:46dvh;border-radius:12px;background:#000;margin-bottom:12px"></video>${canSh?`<button class="btn g b2" id="vsh">${ic('share')}مشاركة</button>`:''}<button class="btn ${canSh?'o':'g'} b2" id="vsv">حفظ في الجهاز</button>`;
  if(canSh)b.querySelector('#vsh').onclick=()=>navigator.share({files:[fl],text:msg}).catch(()=>{});
  b.querySelector('#vsv').onclick=()=>{const e=document.createElement('a');e.href=url;e.download=name;document.body.appendChild(e);e.click();e.remove();toast('حُفظ الفيديو في جهازك')};
 }catch(e){console.error('video',e);if(live())b.innerHTML='<p>تعذّر صنع الفيديو، تحقق من الاتصال ثم أعد المحاولة.</p>'}
 finally{tk&&tk.terminate();wl&&wl.release().catch(()=>{});srcs.forEach(n=>{try{n.stop()}catch(e){}});if(rec&&rec.state!=='inactive')rec.stop();ac.close&&ac.close()}}
