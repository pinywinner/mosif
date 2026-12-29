
/* ===== 3.10 הסיפור החודשי, גרסה M3E =====
   מספר את החודש העברי במספרים של "הוספות" (HM-01), משווה רק לחודש הקודם של המשתמש,
   ואף פעם לא מציג ירידה, פספוס או רצף. */
Object.assign(TEXTS, {
  'R-001':{n:'החודש שלך במוסיף'},
  'R-002':{n:'עד היום'},
  'R-003':{m:'הוספת',f:'הוספת',n:'נוספו'},
  'R-004':{n:'הוספות, בכל המסלולים'},
  'R-006':{n:'בדיוק כמו ב[חודש]'},
  'R-009':{n:'היום הכי מלא: [יום], עם [N] הוספות'},
  'R-011':{n:'עוד [N] [יחידה] ליעד'},
  'R-012':{n:'היעד הושלם'},
  'R-013':{n:'הכי גדל לעומת [חודש]'},
  'R-014':{n:'אבני דרך החודש'},
  'R-015':{n:'קרדיטים שנצברו'},
  'R-016':{n:'בכל יום קצת יותר.'},
  'R-017':{n:'שיתוף כתמונה'},
  'R-018':{n:'מוסיף · [חודש]'},
  'R-019':{n:'עוד [N] ימים בחודש. כל הוספה נספרת.'},
  'R-020':{n:'[N] ימים עם [מסלול]'},
  'R-021':{n:'עוד החודש'},
  'R-022':{n:'[N] יותר מ[חודש]'},
});
function monthData(mk){
  const months = recapMonths(), m = months.find(x=>x.mk===mk) || months[0];
  const start = startOf('month', m.d); let end = start; while (hmonthKey(addD(end,1))===hmonthKey(start)) end = addD(end,1);
  const cur = hmonthKey(TODAY)===hmonthKey(start), last = cur ? TODAY : end;
  const days = []; for (let d=start; d<=end; d=addD(d,1)) days.push({d, k:key(d), v: d<=last ? adds(null,key(d),key(d)) : null});
  const total = days.reduce((a,x)=>a+(x.v||0),0);
  const ps = startOf('month', addD(start,-1)), pe = addD(start,-1);
  const prevTotal = adds(null, key(ps), key(pe)), prevName = hmonthName(ps);
  const per = {}; Object.entries(S.entries).forEach(([id,e])=>{ const [tid,k]=id.split('|'); if (e.q>0 && k>=key(start) && k<=key(last)) per[tid]=(per[tid]||0)+e.q; });
  const prevPer = tid => adds(tid, key(ps), key(pe));
  const tracks = Object.keys(per).map(findTrack).filter(Boolean).sort((a,b)=>per[b.id]-per[a.id]);
  const grow = tracks.map(x=>({x, p:prevPer(x.id)})).filter(o=>o.p>0 && per[o.x.id]>o.p).sort((a,b)=>per[b.x.id]/b.p-per[a.x.id]/a.p)[0];
  const best = days.filter(x=>x.v).sort((a,b)=>b.v-a.v)[0];
  const tdays = {}; Object.entries(S.entries).forEach(([id,e])=>{ const [tid,k]=id.split('|'); if (e.q>0 && k>=key(start) && k<=key(last)) (tdays[tid]=tdays[tid]||{})[k]=e.q; });
  const before = adds(null, null, key(addD(start,-1)));
  const msHit = RULES.milestones.concat([2000,5000,10000,20000,50000]).filter(x=>x>before && x<=before+total);
  const cr = S.ledger.filter(l=>l.k>=key(start) && l.k<=key(last) && (l.src==='report'||l.src==='correction')).reduce((a,l)=>a+l.amt,0);
  return {m, start, end, cur, last, days, total, tdays, ps, pe, prevTotal, prevName, per, tracks, grow, best, msHit, cr, name:hmonthName(start), left: cur ? diffD(end,TODAY) : 0};
}
const RC_DAYS = 4, RC_SHARE = .1, RC_MAX = 3;
function splitTracks(md){
  const nd = x => Object.keys(md.tdays[x.id]||{}).length;
  const own = md.tracks.filter(x=>nd(x)>=RC_DAYS || md.per[x.id]>=md.total*RC_SHARE).sort((a,b)=>nd(b)-nd(a) || md.per[b.id]-md.per[a.id]).slice(0,RC_MAX);
  return {own, rest: md.tracks.filter(x=>!own.includes(x)), nd};
}
function trackSlide(md, x, nd, k){
  const v = md.per[x.id], tot = x.unit?trackTotal(x.id):trackEvents(x.id), prev = adds(x.id, key(md.ps), key(md.pe));
  const goal = x.goal ? (tot>=x.goal ? t('R-012') : t('R-011',{N:fmt(x.goal-tot),'יחידה':esc(unitWord(x))})) : '';
  const look = [['var(--sc)','var(--onsc)'],['var(--tc)','var(--ontc)'],['var(--pc)','var(--onpc)']][k%3];
  return `<div class="slide" style="background:${look[0]};color:${look[1]}" data-tone="${look[1]}">
    <div class="deco">${shape(8+k,.1,'color-mix(in srgb,currentColor 8%,transparent)')}</div>
    <p class="tm" style="opacity:.82">${esc(x.name)}</p><div class="big">${num(v)}</div><h2>${esc(unitWord(x))}</h2>
    ${prev && v>prev ? `<p class="chipx">${ic('trending_up')}${t('R-022',{N:iso('+'+(v-prev).toLocaleString('he-IL')),'חודש':md.prevName.split(' ')[0]})}</p>` : ''}
    ${monthLine(md, md.tdays[x.id]||{}, 'ml'+k)}<p class="bl">${t('R-020',{N:fmt(nd(x)),'מסלול':esc(x.name)})}</p>
    ${goal?`<div class="rgoal"><span>${goal}</span>${wavy(Math.min(tot/x.goal,1)*100)}</div>`:''}</div>`;
}
function restSlide(md, rest){
  if (!rest.length) return '';
  return `<div class="slide" style="background:var(--sf);color:var(--on)" data-tone="var(--on)"><p class="tm" style="color:var(--p)">${t('R-021')}</p>
    <div class="rlist">${rest.slice(0,7).map(x=>`<div class="rrow"><div><b>${esc(x.name)}</b></div><div class="rv">${num(md.per[x.id])}<small>${esc(unitWord(x))}</small></div></div>`).join('')}</div>
    ${md.grow?`<p class="chipx" style="background:var(--tc);color:var(--ontc)">${ic('trending_up')}${t('R-013',{'חודש':md.prevName.split(' ')[0]})}: <b>${esc(md.grow.x.name)}</b></p>`:''}</div>`;
}
function monthLine(md, only, gid='mlc'){
  const vals = md.days.map(x=>x.v==null?null:(only?(only[x.k]||0):x.v));
  let c=0; const cum = vals.map(v=>v==null?null:(c+=v)); const n=vals.length, W=320, H=140, mx=Math.max(1,c);
  const pts = cum.map((v,i)=>v==null?null:[(i/(n-1))*W, H-(v/mx)*(H-14)]).filter(Boolean);
  if (!pts.length) return '';
  const line = pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+','+p[1].toFixed(1)).join(' '), last = pts[pts.length-1];
  return `<div class="mline"><svg viewBox="-10 -10 ${W+20} ${H+20}" aria-hidden="true">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="currentColor" stop-opacity=".26"/><stop offset="100%" stop-color="currentColor" stop-opacity=".02"/></linearGradient></defs>
    <line x1="0" y1="${H}" x2="${W}" y2="${H}" stroke="currentColor" stroke-opacity=".18" stroke-width="2" stroke-linecap="round"/>
    <path d="${line} L${last[0].toFixed(1)},${H} L0,${H} Z" fill="url(#${gid})"/>
    <path d="${line}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="14" fill="currentColor" opacity=".2"/>
    <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="7.5" fill="currentColor"/></svg>
    <div class="mlab"><span>${hdate(md.start)}</span><span>${md.cur?t('P-116'):hdate(md.end)}</span></div></div>`;
}
function sRecap(){
  const months = recapMonths(); const mk = S.sel.recapMonth || hmonthKey(TODAY);
  const md = monthData(mk), N = v => num(v);
  const pick = `<div class="mpick" role="group">${months.slice(0,6).map(x=>`<button aria-pressed="${x.mk===mk}" onclick="S.sel.recapMonth='${x.mk}';S.sel.slide=0;render()">${esc(hmonthName(x.d).split(' ')[0])}</button>`).join('')}</div>`;
  let slides;
  if (!md.total) slides = [`<div class="slide" style="background:var(--sc);color:var(--onsc)" data-tone="var(--onsc)"><div class="deco">${shape(7,.1,'color-mix(in srgb,currentColor 10%,transparent)')}</div><p class="tm">${md.name}</p><h2>${t('T-053')}</h2></div>`];
  else {
    const diff = md.total - md.prevTotal;
    const cmp = md.prevTotal && diff>0 ? `<p class="chipx">${ic('trending_up')}${t('R-022',{N:'<b>'+iso('+'+diff.toLocaleString('he-IL'))+'</b>','חודש':md.prevName.split(' ')[0]})}</p>`
              : md.prevTotal && diff===0 ? `<p class="chipx">${t('R-006',{'חודש':md.prevName.split(' ')[0]})}</p>` : '';
    const sp = splitTracks(md);
    slides = [
      `<div class="slide" style="background:var(--p);color:var(--onp)" data-tone="var(--onp)"><div class="deco">${shape(9,.07,'color-mix(in srgb,var(--onp) 14%,transparent)')}</div>
        <div style="width:52px;height:52px;border-radius:16px;overflow:hidden;position:relative">${MOSIF_LOGO}</div>
        <p class="tm" style="opacity:.88">${t('R-001')}</p><h2 class="mname">${md.name}</h2>${md.cur?`<p class="bl" style="opacity:.86">${t('R-002')} · ${t('R-019',{N:fmt(md.left)})}</p>`:''}</div>`,
      `<div class="slide" style="background:var(--pc);color:var(--onpc)" data-tone="var(--onpc)"><div class="deco">${shape(12,.06,'color-mix(in srgb,var(--p) 16%,transparent)')}</div>
        <p class="tm" style="opacity:.82">${t('R-003')}</p><div class="big">${N(md.total)}</div><h2>${t('R-004')}</h2>${cmp}
        ${md.best?`<p class="bl" style="opacity:.9">${t('R-009',{'יום':hdate(md.best.d), N:fmt(md.best.v)})}</p>`:''}</div>`,
      ...sp.own.map((x,k)=>trackSlide(md,x,sp.nd,k)),
      restSlide(md, sp.rest),
      `<div class="slide" style="background:var(--t);color:var(--ont)" data-tone="var(--ont)"><div class="deco">${shape(8,.14,'color-mix(in srgb,var(--ont) 14%,transparent)')}</div>
        ${md.msHit.length?`<p class="tm" style="opacity:.88">${t('R-014')}</p><div class="msrow">${md.msHit.map(x=>`<span>${fmt(x)}</span>`).join('')}</div>`:''}
        <p class="tm" style="margin-top:14px;opacity:.88">${t('R-015')}</p><div class="big">${N(md.cr)}</div></div>`,
      `<div class="slide" style="background:var(--pc);color:var(--onpc)" data-tone="var(--onpc)"><div class="deco">${shape(9,.07,'color-mix(in srgb,var(--p) 15%,transparent)')}</div>
        <h2 style="font-size:34px;line-height:40px">${t('R-016')}</h2>${recapCard(md)}</div>`,
    ].filter(Boolean);
  }
  const i = Math.min(S.sel.slide, slides.length-1), isLast = md.total && i===slides.length-1;
  slides[i] = slides[i].replace('class="slide"','class="slide on"');
  const tone = (slides[i].match(/data-tone="([^"]+)"/)||[])[1] || 'var(--on)';
  after(()=>{ const el=document.querySelector('#app .screen'); if (!el) return; let x0=null, y0=null;
    el.ontouchstart=e=>{ if (e.target.closest('.mpick') || e.touches.length!==1){ x0=null; return; } x0=e.touches[0].clientX; y0=e.touches[0].clientY; };
    el.ontouchend=e=>{ if (x0==null) return; const dx=e.changedTouches[0].clientX-x0, dy=e.changedTouches[0].clientY-y0; x0=null;
      if (dy>95 && dy>Math.abs(dx)*1.4){ go('progress',false); return; }
      if (Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.3) slideBy(dx>0 ? 1 : -1); };
  });
  return `<section class="screen" style="inset:0;z-index:8"><div class="slides">${slides.join('')}</div>
    <div class="dots" style="color:${tone}">${slides.map((_,j)=>`<i class="${j<=i?'on':''}"></i>`).join('')}</div>
    <div class="slidebar" style="color:${tone}"><button class="ib" style="color:inherit" onclick="go('progress')" aria-label="${t('P-006')}">${ic('close')}</button><span class="smn">${esc(md.name)}</span></div>
    ${i===0?`<div class="mpickwrap" style="color:${tone}">${pick}</div>`:''}
    ${isLast?`<div class="rsharewrap"><button class="btn w" onclick="shareRecapImage()">${ic('ios_share')}${t('R-017')}</button></div>`:''}
    <button class="tapzone" style="inset-inline-start:0" onclick="slideBy(-1)" aria-label="הקודם"></button><button class="tapzone" style="inset-inline-end:0" onclick="slideBy(1)" aria-label="${t('P-054')}"></button>
  </section>`;
}
/* כרטיס סיכום שמשותף כתמונה */
function recapCard(md){
  return `<div class="rcard" id="rcard"><div class="rch"><b>${t('R-018',{'חודש':md.name})}</b><span style="width:24px;height:24px;display:inline-block">${MOSIF_LOGO}</span></div>
    <div class="rcn">${N2(md.total)}<small>${t('R-004')}</small></div>${monthLine(md, null, 'mlcard')}
    <div class="rct">${md.tracks.slice(0,3).map(x=>`<span>${esc(x.custom?t('T-064'):x.name)} · ${N2(md.per[x.id])} ${esc(unitWord(x))}</span>`).join('')}</div></div>`;
}
const N2 = v => iso(Number(v).toLocaleString('he-IL'));

/* --- שיתוף כתמונה: ציור הכרטיס על canvas (1080×1350) --- */
async function recapImage(md){
  try { await document.fonts.load('800 40px Rubik'); await document.fonts.load('500 20px Rubik'); } catch(e){}
  const cs = getComputedStyle($('device')), V = n => cs.getPropertyValue(n).trim();
  const W=1080, H=1350, c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d');
  const F = (w,s) => `${w} ${s}px Rubik, "Arial Hebrew", Arial, sans-serif`;
  g.fillStyle=V('--pc'); g.fillRect(0,0,W,H);
  // צורת עוגייה עדינה ברקע
  g.save(); g.beginPath();
  for (let i=0;i<=360;i+=3){ const th=i*Math.PI/180, r=320*(1+.07*Math.cos(9*th)), x=140+r*Math.cos(th), y=1260+r*Math.sin(th); i?g.lineTo(x,y):g.moveTo(x,y); }
  g.closePath(); g.fillStyle=V('--p'); g.globalAlpha=.14; g.fill(); g.restore();
  // כרטיס פנימי
  g.fillStyle=V('--item-bg') || V('--sf'); rr(g,60,60,W-120,H-120,72); g.fill();
  g.direction='rtl'; g.textAlign='right';
  g.fillStyle=V('--p'); g.font=F(700,40); g.fillText(`מוסיף · ${md.name}`, W-130, 175);
  g.fillStyle=V('--on'); g.font=F(800,196); g.fillText(md.total.toLocaleString('he-IL'), W-130, 385);
  g.fillStyle=V('--onv'); g.font=F(500,40); g.fillText(t('R-004'), W-130, 455);
  // הקו המצטבר עם מילוי גרדיאנט
  const vals=md.days.map(x=>x.v==null?null:x.v); let cu=0; const cum=vals.map(v=>v==null?null:(cu+=v)); const n=vals.length, X0=130, X1=W-130, Y0=530, Y1=875, mx=Math.max(1,cu);
  const pts=cum.map((v,i)=>v==null?null:[X0+(i/(n-1))*(X1-X0), Y1-(v/mx)*(Y1-Y0)]).filter(Boolean);
  if (pts.length){
    g.save(); g.strokeStyle=V('--olv'); g.lineWidth=4; g.beginPath(); g.moveTo(X0,Y1); g.lineTo(X1,Y1); g.stroke(); g.restore();
    g.beginPath(); pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); const l=pts[pts.length-1];
    g.save(); g.lineTo(l[0],Y1); g.lineTo(X0,Y1); g.closePath();
    const grd = g.createLinearGradient(0,Y0,0,Y1); grd.addColorStop(0, V('--p')); grd.addColorStop(1, V('--pc'));
    g.globalAlpha=.22; g.fillStyle=grd; g.fill(); g.restore();
    g.beginPath(); pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.strokeStyle=V('--p'); g.lineWidth=14; g.lineCap='round'; g.lineJoin='round'; g.stroke();
    g.save(); g.beginPath(); g.arc(l[0],l[1],34,0,Math.PI*2); g.fillStyle=V('--t-bright')||V('--t'); g.globalAlpha=.24; g.fill(); g.restore();
    g.beginPath(); g.arc(l[0],l[1],20,0,Math.PI*2); g.fillStyle=V('--t'); g.fill();
  }
  g.font=F(500,32); g.fillStyle=V('--onv'); g.textAlign='left'; g.fillText(hdate(md.start), X0, Y1+56); g.textAlign='right'; g.fillText(md.cur?t('P-116'):hdate(md.end), X1, Y1+56);
  // מסלולים (מסלול אישי בלי השם)
  g.font=F(600,40); g.fillStyle=V('--on');
  md.tracks.slice(0,3).forEach((x,i)=>g.fillText(`${x.custom?t('T-064'):x.name} · ${md.per[x.id].toLocaleString('he-IL')} ${unitWord(x)}`, W-130, 1015+i*64));
  g.font=F(700,36); g.fillStyle=V('--p'); g.fillText(t('R-016'), W-130, H-115);
  return c.toDataURL('image/png');
}
function rr(g,x,y,w,h,r){ g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); }
async function shareRecapImage(){
  const md = monthData(S.sel.recapMonth || hmonthKey(TODAY)), url = await recapImage(md), name = `mosif-${md.start.getFullYear()}-${md.start.getMonth()+1}.png`;
  if (window.MosifAndroid && MosifAndroid.shareImage){ MosifAndroid.shareImage(url.split(',')[1], name); return; }
  try { const blob = await (await fetch(url)).blob(), file = new File([blob], name, {type:'image/png'});
    if (navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file]}); return; } } catch(e){}
  const a=document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove();
}
SCREENS.recap = sRecap;
