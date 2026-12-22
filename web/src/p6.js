
/* ===== 3.3 מסך הבית: טבעת סה"כ, תקופות, כרטיסים ועריכה מלאה ===== */
Object.assign(TEXTS, {
  'P-060':{n:'יום'},'P-061':{n:'הוספות'},'P-062':{n:'ממוצע [N]'},'P-063':{n:'שבוע שעבר [N]'},'P-064':{n:'חודש שעבר [N]'},'P-065':{n:'שנה שעברה [N]'},'P-066':{n:'מתוך [N]'},
  'P-067':{m:'עוד [N] ותגיע לממוצע היומי שלך',f:'עוד [N] ותגיעי לממוצע היומי שלך',n:'עוד [N] לממוצע היומי'},
  'P-068':{m:'עברת את הממוצע היומי שלך ב-[N]',f:'עברת את הממוצע היומי שלך ב-[N]',n:'[N] מעל הממוצע היומי'},
  'P-069':{m:'הגעת לממוצע היומי שלך',f:'הגעת לממוצע היומי שלך',n:'בדיוק בממוצע היומי'},
  'P-070':{n:'עוד [N] להשתוות ל[תקופה]'},
  'P-071':{m:'עברת את ה[תקופה] ב-[N]',f:'עברת את ה[תקופה] ב-[N]',n:'[N] מעבר ל[תקופה]'},
  'P-072':{n:'בדיוק כמו ב[תקופה]'},
  'P-073':{n:'עוד [N] לאבן הדרך [M]'},
  'P-074':{n:'הממוצע היומי ייקבע אחרי כמה ימי דיווח'},
  'P-075':{n:'דיווח'},'P-076':{n:'התאמה אישית'},'P-077':{n:'שמירה'},'P-078':{n:'רגילה · [N]'},'P-079':{n:'מורחבת · [N]'},
  'P-080':{n:'הוספת כרטיסים'},'P-081':{n:'הטבעת הגדולה'},'P-082':{n:'סה״כ הוספות'},'P-083':{n:'מסלול אחד'},
  'P-084':{n:'חלקים במסך'},'P-085':{n:'מה נוסף היום'},'P-086':{n:'המסלולים עם הוספה מהירה'},'P-087':{n:'אתמול'},'P-088':{n:'מוצג רק אם נוסף משהו'},
  'P-089':{n:'יחד'},'P-090':{n:'המונה הכללי'},'P-091':{n:'פרס קרוב'},'P-092':{n:'הפרס שהכי קרוב אליך'},'P-093':{n:'סדר המסלולים ברשימה'},'P-094':{n:'חזרה לברירת המחדל'},
  'P-095':{m:'אין מקום פנוי. הסר קודם כרטיס.',f:'אין מקום פנוי. הסירי קודם כרטיס.',n:'אין מקום פנוי. קודם מסירים כרטיס.'},
  'P-096':{n:'כבר מוצג'},'P-097':{n:'יחד היום'},'P-098':{n:'בונוס פעיל'},'P-099':{n:'פי [N] עד [תאריך]'},'P-100':{n:'פעמים'},'P-101':{n:'מסך הבית עודכן'},
  'P-102':{n:'בחירת מסלול לטבעת'},'P-103':{n:'דיווח להיום'},'P-104':{n:'עוד [N] קרדיטים'},'P-105':{n:'אפשר לממש עכשיו'},'P-107':{n:'מקום פנוי'},
  'P-112':{n:'כרטיסי ההתקדמות'},'P-113':{n:'הטבעת במסך הבית'},'P-114':{n:'חלקים במסך הבית'},'P-115':{n:'[N] [יחידה] עד היום'},'P-116':{n:'היום'},'P-117':{n:'[מ] עד [עד]'},'P-108':{n:'חודש'},'P-109':{n:'שנה'},'P-110':{n:'אין בונוס כרגע'},'P-111':{n:'מוצג כשיש מספיק משתתפים'},
});
const HP = [['day','P-060'],['week','P-008'],['month','P-108'],['year','P-109'],['all','P-007']];
const PREV = {week:'שבוע שעבר', month:'חודש שעבר', year:'שנה שעברה'};
const PREVLAB = {week:'P-063', month:'P-064', year:'P-065'};
const hp = () => S.sel.hp || 'day';
const AVG_DAYS = 28, AVG_MIN = 3;

/* --- חישובים --- */
const adds = (tid, from, to) => entriesIn(from,to).filter(([id])=>!tid || id.split('|')[0]===tid).reduce((a,[,e])=>a+e.q,0);
function startOf(p, d=TODAY){
  if (p==='week') return addD(d,-d.getDay());
  if (p==='month'){ const mk=hmonthKey(d); while (hmonthKey(addD(d,-1))===mk) d=addD(d,-1); return d; }
  if (p==='year'){ const y=hyear(d); while (hyear(addD(d,-1))===y) d=addD(d,-1); return d; }
  return d;
}
function dayAvg(tid){
  let sum=0, n=0;
  for (let i=1;i<=AVG_DAYS;i++){ const k=key(addD(TODAY,-i)), v=adds(tid,k,k); if (v>0){ sum+=v; n++; } }
  return n>=AVG_MIN ? Math.round(sum/n) : null;
}
function nextMs(n){
  const r = RULES.milestones.find(x=>x>n); if (r) return r;
  let m = RULES.milestones[RULES.milestones.length-1], i = 0; const f=[2,2.5,2];
  while (m<=n){ m*=f[i%3]; i++; } return m;
}
function stats(p, tid){
  const tr = tid && findTrack(tid);
  if (p==='day'){ const cur=adds(tid,tk(),tk()); return {cur, ref:dayAvg(tid), kind:'avg'}; }
  if (p==='range'){ const [f,to]=rangeOf(); return {cur:adds(tid,f,to), ref:null, kind:'range'}; }
  if (p==='all'){ const cur=adds(tid); const goal=tr?.goal; return {cur, ref: goal || nextMs(cur), kind: goal?'goal':'ms'}; }
  const s=startOf(p), ps=startOf(p, addD(s,-1));
  return {cur:adds(tid,key(s),tk()), ref:adds(tid,key(ps),key(addD(s,-1))), kind:'prev'};
}
const rangeOf = () => { let a=S.sel.from||key(addD(TODAY,-30)), b=S.sel.to||tk(); return a>b?[b,a]:[a,b]; };
const ofGoal = (a,b) => `<bdi dir="ltr">${Number(a).toLocaleString('he-IL')} / ${Number(b).toLocaleString('he-IL')}</bdi>`;
const fracOf = st => st.ref ? st.cur/st.ref : (st.cur>0?1:0);

/* --- הטבעת M3E: מסלול עם מרווח M3 אמיתי + מדליון עוגייה עדין במרכז --- */
function ringSVG(st, p, word){
  const R=81, C=2*Math.PI*R, f=fracOf(st), main=Math.min(f,1), over = st.kind!=='ms' && st.kind!=='goal' && st.ref>0 && st.cur>st.ref ? st.cur-st.ref : 0;
  const lap = Math.min(Math.max(f-1,0),1);
  const flip='transform="translate(200 0) scale(-1 1) rotate(-90 100 100)"';
  const sub = st.ref==null || p==='range' ? '' : p==='day' ? t('P-062',{N:st.ref.toLocaleString('he-IL')}) : (p==='all') ? t('P-066',{N:st.ref.toLocaleString('he-IL')}) : t(PREVLAB[p],{N:st.ref.toLocaleString('he-IL')});
  const n = st.cur>=100000 ? new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(st.cur) : st.cur.toLocaleString('he-IL');
  // M3E track-gap: מרווח נקי בין הקשת הפעילה ליתרת המסלול
  const gap = 36, rem = Math.max(0, C*(1-main) - gap*2);
  const trackEl = main<=0.001
    ? `<circle cx="100" cy="100" r="${R}" fill="none" stroke="var(--ring-track)" stroke-width="24"/>`
    : (rem>4 ? `<circle cx="100" cy="100" r="${R}" fill="none" stroke="var(--ring-track)" stroke-width="24" stroke-linecap="round" stroke-dasharray="${rem.toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${-(C*main + gap).toFixed(1)}" ${flip}/>` : '');
  // מדליון עוגייה M3E (12 צלעות עדינות) במרכז הטבעת
  let cd=''; for (let i=0;i<=360;i+=3){ const th=i*Math.PI/180, r=62*(1+0.032*Math.cos(12*th)), x=100+r*Math.cos(th), y=100+r*Math.sin(th); cd+=(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1); }
  return `<svg viewBox="0 0 200 200" role="img" aria-label="${esc(word)} ${esc(n)} ${esc(sub)}">
    ${trackEl}
    ${main>0?`<circle class="arc" cx="100" cy="100" r="${R}" fill="none" stroke="var(--p)" stroke-width="24" stroke-linecap="round" stroke-dasharray="${(C*main).toFixed(1)} ${C.toFixed(1)}" ${flip}/>`:''}
    ${lap>0?`<circle cx="100" cy="100" r="${R}" fill="none" stroke="var(--t-bright)" stroke-width="24" stroke-linecap="round" stroke-dasharray="${(C*lap).toFixed(1)} ${C.toFixed(1)}" ${flip}/>`:''}
    <path class="cookie-bg" d="${cd}Z" fill="var(--pc)"/>
    ${arcWord(word)}
    <text x="100" y="116" text-anchor="middle" font-size="48" font-weight="800" fill="var(--onpc)" data-max="104" direction="ltr">${n}</text>
    ${sub?`<text x="100" y="138" text-anchor="middle" font-size="12.5" font-weight="500" fill="var(--onpc)" opacity=".84" data-max="92">${esc(sub)}</text>`:''}
    ${over?`<g transform="translate(162 28)"><rect x="-29" y="-15" width="58" height="30" rx="15" fill="var(--t)" stroke="var(--item-bg)" stroke-width="3"/><text y="5" text-anchor="middle" font-size="13.5" font-weight="800" fill="var(--ont)" direction="ltr" data-max="46">+${over.toLocaleString('he-IL')}</text></g>`:''}
  </svg>`;
}
/* מילה מעוקלת בראש העיגול הפנימי — מתכווצת אוטומטית למילים ארוכות */
function arcWord(word, r=52, fs=13.5){
  const cv = arcWord.c || (arcWord.c = document.createElement('canvas').getContext('2d'));
  const ch=[...word];
  let size = fs, ws, gap, total;
  for (let tries=0; tries<8; tries++){
    cv.font = `600 ${size}px Rubik, "Arial Hebrew", Arial, sans-serif`;
    ws = ch.map(c=>cv.measureText(c).width);
    gap = size*.06;
    total = ws.reduce((a,b)=>a+b,0)+gap*(ch.length-1);
    if (total <= r*1.65 || size <= 9) break;
    size -= 1;
  }
  let s = -total/2;
  return '<g aria-hidden="true">'+ch.map((c,i)=>{ const mid=s+ws[i]/2; s+=ws[i]+gap;
    const a=Math.PI/2 + mid/r, x=100+r*Math.cos(a), y=100-r*Math.sin(a), rot=90-a*180/Math.PI;
    return `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="${size}" font-weight="600" fill="var(--onpc)" opacity=".88" text-anchor="middle" transform="rotate(${rot.toFixed(1)} ${x.toFixed(2)} ${y.toFixed(2)})">${esc(c)}</text>`; }).join('')+'</g>';
}
function fitSvg(root=document){
  root.querySelectorAll('svg text[data-max]').forEach(el=>{ let fs=parseFloat(el.getAttribute('font-size')), mx=+el.dataset.max, g=0;
    while (el.getComputedTextLength()>mx && fs>8 && g++<40){ fs-=1; el.setAttribute('font-size',fs); } });
}
function ringFor(H, p){
  const tid = H.ring!=='total' && findTrack(H.ring) ? H.ring : null;
  return ringSVG(stats(p, tid), p, tid ? findTrack(tid).unit || t('P-100') : t('P-061'));
}

/* --- כרטיסים (התקדמות) --- */
function defaultHome(){
  const act = S.tracks.filter(x=>x.status==='active').sort((a,b)=>(b.unit?trackTotal(b.id):trackEvents(b.id))-(a.unit?trackTotal(a.id):trackEvents(a.id)));
  const list = ['credits', ...act.map(x=>'tr:'+x.id)].slice(0,TILE_SLOTS);
  while (list.length<TILE_SLOTS) list.push(null);
  return {ring:'total', tiles:list, sec:[['today',1],['yesterday',1],['community',1],['prize',0]], order:[]};
}
const TILE_SLOTS = 8;
const H = () => S.home || (S.home = defaultHome());
const unitWord = tr => tr.unit || t('P-100');
const commOn = () => S.online && S.view.today!=='lowcount' && S.community>=RULES.counterFloor;
function tileAvail(id){
  if (!id) return false;
  if (id==='community') return commOn();
  if (id==='bonus') return !!activeBonus();
  if (id.startsWith('tr:')){ const tr=findTrack(id.slice(3)); return !!tr && tr.status!=='archived'; }
  return true;
}
function tileHTML(id, p, edit=''){
  let cls='', ico='star', icoCls='', name='', val='', unit='', fill=null, click='';
  if (id.startsWith('tr:')){
    const tr = findTrack(id.slice(3)); if (!tr) return '';
    const st = stats(p, tr.id);
    ico = tr.custom?'person':CAT_IC[tr.ci]||'star';
    icoCls = catCls(tr);
    name = esc(tr.name);
    if (p==='all' && tr.goal){ val = ofGoal(st.cur, tr.goal); unit = esc(unitWord(tr)); }
    else { val = num(st.cur); unit = esc(unitWord(tr)); }
    fill = st.ref!=null ? Math.min(fracOf(st),1)*100 : null;
    click = tr.unit ? `openQty(findTrack('${tr.id}'),tk())` : `openReport()`;
  } else if (id==='credits'){
    cls='t'; ico='stars'; name=t('P-003'); click=`go('credits')`;
    if (p==='all') val = fmt(available());
    else { const from = p==='day'?tk():p==='range'?rangeOf()[0]:key(startOf(p)); val = fmt(S.ledger.filter(l=>l.k>=from && l.k<=tk() && (l.src==='report'||l.src==='correction')).reduce((a,l)=>a+l.amt,0)); }
  } else if (id==='community'){
    ico='groups'; name=t('P-097'); val = commOn()? num(S.community) : '<span style="font-weight:500;font-size:13px">'+t('P-111')+'</span>';
  } else if (id==='bonus'){
    const b=activeBonus(); cls='t'; ico='bolt'; name=t('P-098');
    val = b ? t('P-099',{N:fmt(b.mult),'תאריך':hdate(parse(b.to))}) : '<span style="font-weight:500;font-size:13px">'+t('P-110')+'</span>';
  }
  const bar = fill!=null ? `<div class="pbar"><i style="width:${fill.toFixed(0)}%"></i></div>` : '';
  const inner = `<div class="ptop"><span class="pico ${icoCls}">${ic(ico, cls==='t')}</span><span class="pname">${name}</span></div>
    <div><div class="pval"><b>${val}</b>${unit?`<span>${unit}</span>`:''}</div>${bar}</div>${edit}`;
  return edit || !click ? `<div class="ptile ${cls}">${inner}</div>` : `<button class="ptile ${cls}" onclick="${click}">${inner}</button>`;
}
const visibleTiles = Hh => (Hh.tiles||[]).slice(0,TILE_SLOTS).filter(tileAvail);

/* --- מסך הבית --- */
const byOrder = list => { const o=H().order; return list.slice().sort((a,b)=>{ const ia=o.indexOf(a.id), ib=o.indexOf(b.id); return (ia<0?999:ia)-(ib<0?999:ib); }); };
function cmpLine(p, st){
  const N = v => '<b>'+fmt(v)+'</b>';
  if (p==='all') return t('P-073',{N:N(st.ref-st.cur), M:N(st.ref)});
  if (p==='range'){ const [a,b]=rangeOf(); return t('P-117',{'מ':iso(GF.format(parse(a))),'עד':iso(GF.format(parse(b)))}); }
  if (p==='day'){
    if (st.ref==null) return t('P-074');
    if (st.cur<st.ref) return t('P-067',{N:N(st.ref-st.cur)});
    return st.cur===st.ref ? t('P-069') : t('P-068',{N:N(st.cur-st.ref)});
  }
  if (!st.ref && !st.cur) return '';
  if (st.cur<st.ref) return t('P-070',{N:N(st.ref-st.cur),'תקופה':PREV[p]});
  return st.cur===st.ref ? t('P-072',{'תקופה':PREV[p]}) : t('P-071',{N:N(st.cur-st.ref),'תקופה':PREV[p]});
}
const waveSep = () => `<svg viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true"><path d="M0 5 ${Array.from({length:61},(_,i)=>`L${i*2} ${(5+2.6*Math.sin(i*2/3.5)).toFixed(2)}`).join(' ')}" fill="none" stroke="var(--olv)" stroke-width="2" stroke-linecap="round"/></svg>`;
function secYesterday(){
  const y = key(addD(TODAY,-1));
  const rows = byOrder(S.tracks.filter(tr=>E(tr.id,y)?.q));
  if (!rows.length) return '';
  return `<div class="wsep">${waveSep()}${t('P-087')}${waveSep()}</div>
    <div class="y2">${rows.slice(0,6).map(tr=>`<div class="ycard">
      <span class="yico ${catCls(tr)}">${ic(tr.custom?'person':CAT_IC[tr.ci]||'star')}</span>
      <span class="ytx"><small>${esc(tr.name)}</small><b>${fmt(E(tr.id,y).q)}<span>${esc(unitWord(tr))}</span></b></span>
    </div>`).join('')}</div>`;
}
const secCommunity = () => commOn() ? `<div class="community">${ic('groups')}<span>${t('T-020',{N:'<b>'+fmt(S.community)+'</b>'})}</span></div>` : '';
function secPrize(){
  const av = available(), live = S.prizes.filter(p=>p.status!=='paused' && p.status!=='draft' && p.stock>0);
  if (!live.length) return '';
  const above = live.filter(p=>p.price>av).sort((a,b)=>a.price-b.price)[0];
  const p = above || live.sort((a,b)=>b.price-a.price)[0], ready = !above;
  return `<button class="nearp" onclick="go('credits')"><span class="pic">${ic(p.ic,1)}</span><span class="col"><b>${esc(p.name)}</b>${ready?'':wavy(av/p.price*100)}<span class="lab">${ready?t('P-105'):t('P-104',{N:fmt(p.price-av)})}</span></span>${ic('chevron_left')}</button>`;
}

/* רשימת הדיווח: שורה אחידה ומעודנת לכל מסלול */
function reportRows(){
  const list = byOrder(S.tracks.filter(x=>x.status==='active' || E(x.id,tk())));
  if (!list.length) return `<div class="empty"><div class="art">${shape(8,.09,'var(--pc)')}${ic('add_task')}</div><p class="bm">${t('T-019')}</p><button class="btn" onclick="go('catalog')">${ic('add')}${t('T-024')}</button></div>`;
  return `<div class="lhead"><span>${t('P-085')}</span><button class="btn txt" onclick="go('catalog')">${ic('add')}${t('T-024')}</button></div>
  <div class="tlist">${list.map(x=>{
    const e=E(x.id,tk()), q=e?.q||0, i=ic(x.custom?'person':CAT_IC[x.ci]||'star'), tot=x.unit?trackTotal(x.id):trackEvents(x.id), u=esc(unitWord(x));
    const sub = (x.goal ? `${ofGoal(tot, x.goal)} ${u}` : t('P-115',{N:num(tot),'יחידה':u})) + (e?.pend?' · '+t('T-005'):'');
    const bar = x.goal ? `<div class="gbar">${wavy(Math.min(tot/x.goal,1)*100)}</div>` : '';
    const lead = `<span class="lead ${catCls(x)}">${i}</span>`;
    if (x.unit){
      return `<div class="tl2${q?' added':''}">${lead}
        <button class="tx" data-open="${x.id}"><b>${esc(x.name)}</b><span>${sub}</span>${bar}</button>
        <button class="amt" data-open="${x.id}" aria-label="${esc(x.name)}: ${q} ${u} ${t('P-116')}">${num(q)}<small>${t('P-116')}</small></button>
        <button class="pl" data-plus="${x.id}" aria-label="${t('T-027',{N:x.step})} ${u}">${ic('add')}${iso(x.step)}</button></div>`;
    }
    return `<div class="tl2${q?' added':''}">${lead}
      <button class="tx" data-tap-row="${x.id}"><b>${esc(x.name)}</b><span>${sub}</span>${bar}</button>
      <button class="ck ${q?'on':''}" data-tap="${x.id}" aria-pressed="${!!q}" aria-label="${esc(x.name)}">${ic('check')}</button></div>`;
  }).join('')}</div>`;
}
const SEC = {today:reportRows, yesterday:secYesterday, community:secCommunity, prize:secPrize};

/* 3.3 היום */
function sToday(){
  const Hh = H(), p = HP.some(x=>x[0]===hp()) ? hp() : 'day';
  const tid = Hh.ring!=='total' && findTrack(Hh.ring) ? Hh.ring : null, st = stats(p, tid);
  const b = activeBonus();
  const burst = S.anim ? ' burst' : ''; S.anim = false;
  const over = st.kind!=='ms' && st.kind!=='goal' && st.ref>0 && st.cur>st.ref;
  const cmp = cmpLine(p, st);
  const bonus = b ? `<div class="bonus"><div class="star">${shape(8,.16,'var(--t)')}</div><div class="tm">${t('T-025',{N:fmt(b.mult),'תאריך':hdate(parse(b.to)),'נותן חסות':SPONSORS[b.sp]})}</div></div>` : '';
  after(bindCards); after(()=>fitSvg($('app')));
  return `<section class="screen">
    <div class="vh">
      <button class="dt" onclick="go('journal')" aria-label="${t('T-031')}">
        <span class="dtop"><b>${hdate(TODAY,true)}</b><span class="dcal">${ic('calendar_month')}</span></span>
        <span class="lab">${HW.format(TODAY)} · ${iso(GF.format(TODAY))}</span>
      </button>
      <button class="crchip" onclick="go('credits')" aria-label="${t('P-003')}">${ic('stars',1)}${fmt(available())}</button>
      ${settingsBtn}
    </div>
    <div class="scroll">
      <div class="hstage">
        <div class="ctr2"><div class="hring${burst}">${ringSVG(st, p, tid ? unitWord(findTrack(tid)) : t('P-061'))}</div></div>
        <div class="pseg" role="group">${HP.map(([k,l])=>`<button aria-pressed="${p===k}" onclick="S.sel.hp='${k}';render()">${t(l)}</button>`).join('')}</div>
        ${cmp?`<p class="vcmp${over?' over':''}">${over?ic('auto_awesome',1):''}<span>${cmp}</span></p>`:''}
      </div>
      ${bonus}
      ${Hh.sec.filter(s=>s[1]).map(s=>SEC[s[0]]()).join('')}
    </div></section>`;
}

/* 3.6 התקדמות */
const pp = () => S.sel.pp || 'week';
function sProgress(){
  const p = pp(), st = stats(p, null), all = adds(null);
  const tiles = visibleTiles(H());
  const ms = RULES.milestones.filter(m=>m<=all).pop();
  const cmp = cmpLine(p, st);
  after(()=>fitSvg($('app')));
  const body = !all
    ? `<div class="empty"><div class="art">${shape(7,.1,'var(--pc)')}${ic('insights')}</div><p class="bl">${t('T-019')}</p><button class="btn tonal" style="margin-top:6px" onclick="go('today')">${t('P-001')}</button></div>`
    : `<div class="phero">
         <div class="pdeco">${shape(9,.08,'var(--p)')}</div>
         <div class="bignum">${fmt(st.cur)}</div>
         <div class="psub">${t('P-061')}${cmp?' · '+cmp:''}</div>
       </div>
       <div class="pgrid">${tiles.map(x=>tileHTML(x,p)).join('')}</div>
       ${ms ? `<div class="ms-bad"><div class="burst">${shape(10,.12,'var(--t)')}${ic('military_tech',1)}</div><div class="col"><span class="lab" style="color:var(--ontc);opacity:.8">${t('P-043')}</span><span class="tm">${t('T-034',{N:fmt(ms)})}</span></div></div>` : ''}
       <button class="recap-cta" onclick="go('recap')">
         <div class="rdeco">${shape(8,.14,'#ffffff')}</div>
         <span class="rico">${ic('auto_awesome',1)}</span>
         <span class="col"><b>${t('T-052')}</b><span>${hmonthName(TODAY)}</span></span>
         ${ic('chevron_left')}
       </button>`;
  return `<section class="screen">
    <div class="phead"><h1>${t('T-033')}</h1><button class="ib" onclick="openHomeEdit()" aria-label="${t('P-076')}">${ic('edit')}</button>${settingsBtn}</div>
    <div class="scroll">
      <div class="pseg" role="group" style="margin-bottom:12px">${[...HP,['range','P-011']].map(([k,l])=>`<button aria-pressed="${p===k}" onclick="setPeriod('${k}')">${t(l)}</button>`).join('')}</div>
      ${body}
    </div></section>`;
}
function setPeriod(p){
  if (p==='range'){ openSheet(`<h3 class="tl" style="margin-bottom:8px">${t('P-011')}</h3>
      <div class="field"><label>${t('P-045')} 1</label><input type="date" id="r1" max="${tk()}" value="${S.sel.from||key(addD(TODAY,-30))}"></div>
      <div class="field"><label>${t('P-045')} 2</label><input type="date" id="r2" max="${tk()}" value="${S.sel.to||tk()}"></div>
      <button class="btn w" style="margin-top:14px" id="rok">${t('T-059')}</button>`);
    $('rok').onclick=()=>{ let a=$('r1').value,b=$('r2').value; if(!a||!b) return; if(a>b) [a,b]=[b,a]; Object.assign(S.sel,{from:a,to:b,pp:'range'}); closeSheet(); render(); }; return; }
  S.sel.pp=p; render(); const b=document.querySelector('.bignum'); if (b && !RM.matches) countUp(b);
}
function openReport(){
  const list = byOrder(S.tracks.filter(x=>x.status==='active'));
  openSheet(`<h3 class="tl" style="margin-bottom:12px">${t('P-103')}</h3>${list.length?`<div class="list">${list.map(tr=>{ const q=E(tr.id,tk())?.q||0;
    const trail = tr.unit ? `<button class="btn sm ${q?'tert':'tonal'}" onclick="openQty(findTrack('${tr.id}'),tk())">${fmt(q)} ${esc(tr.unit)}</button>`
      : `<button class="sw" role="switch" aria-checked="${!!q}" aria-label="${esc(tr.name)}" onclick="record(findTrack('${tr.id}'),tk(),${q?0:1});openReport()"><i></i></button>`;
    return `<div class="li"><span class="lead ${catCls(tr)}">${ic(tr.custom?'person':CAT_IC[tr.ci]||'star')}</span><span class="txt"><b>${esc(tr.name)}</b><span>${esc(tr.cat)}</span></span>${trail}</div>`; }).join('')}</div>`
    : `<button class="btn w" onclick="go('catalog')">${ic('add')}${t('T-024')}</button>`}`);
}

/* --- התאמה אישית --- */
function openHomeEdit(){ S.hdraft = JSON.parse(JSON.stringify(H())); go('homeEdit'); }
const D = () => S.hdraft || (S.hdraft = JSON.parse(JSON.stringify(H())));
function sHomeEdit(){
  const d = D(), p = pp();
  const slot = i => { const id=d.tiles[i];
    return id && findTile(id) ? tileHTML(id,p,`<button class="badgeb" onclick="hRemove(${i})" aria-label="הסרה">${ic('remove')}</button>`) : `<div class="slot big">${ic('add_circle_outline')}<span>${t('P-107')}</span></div>`; };
  const used = new Set(d.tiles.filter(Boolean));
  const cands = [...byOrder(S.tracks.filter(x=>x.status==='active')).map(x=>'tr:'+x.id), 'credits','community','bonus'];
  const rtid = d.ring!=='total' && findTrack(d.ring) ? d.ring : null, hpp = HP.some(x=>x[0]===hp()) ? hp() : 'day';
  const trackOpt = rtid || (S.tracks.find(x=>x.status==='active' && x.unit)?.id);
  const secName = {today:['P-085','P-086'], yesterday:['P-087','P-088'], community:['P-089','P-090'], prize:['P-091','P-092']};
  after(()=>{ fitSvg($('app')); dragList('secl', ()=>d.sec, a=>d.sec=a); dragList('ordl', ()=>d.order, a=>d.order=a); });
  return `<section class="screen">
    <div class="edh"><button class="ib" onclick="hLeave()" aria-label="חזרה">${ic('arrow_forward')}</button><h1>${t('P-076')}</h1><button class="btn" onclick="hSave()">${t('P-077')}</button></div>
    <div class="scroll ed">
      <h2 class="edsect" style="margin-top:6px">${t('P-112')}</h2>
      <div class="pgrid">${Array.from({length:TILE_SLOTS},(_,i)=>slot(i)).join('')}</div>
      ${cands.filter(tileAvail).every(id=>used.has(id)) ? '' : `<h2 class="edsect">${t('P-080')}</h2>`}
      <div class="addg" ${cands.filter(tileAvail).every(id=>used.has(id))?'style="display:none"':''}>${cands.map(id=>{ const u=used.has(id);
        return u ? tileHTML(id,p,'').replace('class="ptile','class="ptile used').replace(/<div class="pval">.*?<\/div>/, '<div class="pval"><span style="font-weight:600;color:var(--onv)">'+t('P-096')+'</span></div>')
          : tileHTML(id,p,`<button class="badgeb add" onclick="hAdd('${id}')" aria-label="הוספה">${ic('add')}</button>`); }).join('')}</div>
      <h2 class="edsect" id="bigs">${t('P-113')}</h2>
      <div class="bigs">
        <button aria-pressed="${!rtid}" onclick="D().ring='total';render()"><span class="hring">${ringSVG(stats(hpp,null),hpp,t('P-061'))}</span>${t('P-082')}<span class="lab2"></span>${!rtid?`<span class="badgeb add">${ic('check')}</span>`:''}</button>
        ${trackOpt?`<button aria-pressed="${!!rtid}" onclick="pickRingTrack()"><span class="hring">${ringSVG(stats(hpp,trackOpt),hpp,unitWord(findTrack(trackOpt)))}</span>${t('P-083')}<span class="lab2">${esc(findTrack(trackOpt).name)}</span>${rtid?`<span class="badgeb add">${ic('check')}</span>`:''}</button>`:''}
      </div>
      <h2 class="edsect">${t('P-114')}</h2>
      <div class="secl" id="secl">${d.sec.map(([k,on],i)=>`<div class="r" data-i="${i}"><span class="h" aria-hidden="true">${ic('drag_indicator')}</span><span class="tx2"><b>${t(secName[k][0])}</b><small>${t(secName[k][1])}</small></span>${mvBtns('sec',i,d.sec.length)}<button class="sw" role="switch" aria-checked="${!!on}" aria-label="${t(secName[k][0])}" onclick="D().sec[${i}][1]=${on?0:1};render()"><i></i></button></div>`).join('')}</div>
      <h2 class="edsect">${t('P-093')}</h2>
      <div class="secl" id="ordl">${byOrderD(d).map((tr,i,arr)=>`<div class="r" data-id="${tr.id}"><span class="h" aria-hidden="true">${ic('drag_indicator')}</span><span class="tx2"><b>${esc(tr.name)}</b><small>${esc(unitWord(tr))}</small></span>${mvBtns('ord',i,arr.length)}</div>`).join('')}</div>
      <div style="text-align:center;margin:18px 0 24px"><button class="btn txt" onclick="S.hdraft=defaultHome();render();snack(t('T-003'))">${ic('restart_alt')}${t('P-094')}</button></div>
    </div></section>`;
}
const findTile = id => id && (!id.startsWith('tr:') || findTrack(id.slice(3)));
const byOrderD = d => S.tracks.filter(x=>x.status==='active').sort((a,b)=>{ const ia=d.order.indexOf(a.id), ib=d.order.indexOf(b.id); return (ia<0?999:ia)-(ib<0?999:ib); });
const mvBtns = (list,i,n) => `<span class="mv"><button class="ib" ${i===0?'disabled':''} onclick="hMove('${list}',${i},-1)" aria-label="${t('A-031')}">${ic('arrow_upward')}</button><button class="ib" ${i===n-1?'disabled':''} onclick="hMove('${list}',${i},1)" aria-label="${t('A-032')}">${ic('arrow_downward')}</button></span>`;
function hMove(list, i, dir){ const d=D(); const a = list==='sec' ? d.sec : byOrderD(d).map(x=>x.id); const j=i+dir; if (j<0||j>=a.length) return; [a[i],a[j]]=[a[j],a[i]]; if (list==='ord') d.order=a; render(); }
const hDirty = () => !!S.hdraft && JSON.stringify(S.hdraft)!==JSON.stringify(H());
function hLeave(){ if (!hDirty()){ S.hdraft=null; back(); return; }
  dialog('edit_off', t('A-033'), t('A-034'), [[t('A-035'),closeSheet,'txt'],[t('A-036'),()=>{ closeSheet(); S.hdraft=null; back(); },'err']]); }
function hRemove(i){ D().tiles[i]=null; render(); }
function hAdd(id){ const d=D(), n=TILE_SLOTS; while (d.tiles.length<n) d.tiles.push(null); const i=d.tiles.slice(0,n).findIndex(x=>!x||!findTile(x)); if (i<0) return snack(t('P-095'),'err'); d.tiles[i]=id; render(); }
function hSave(){ if (S.saveResult==='fail'){ snack(t('T-004'),'err'); return; } S.home=D(); S.hdraft=null; back(); snack(t('P-101')); }
function pickRingTrack(){
  const q = S.tracks.filter(x=>x.status==='active' && x.unit);
  openSheet(`<h3 class="tl" style="margin-bottom:12px">${t('P-102')}</h3><div class="list">${q.map(tr=>`<button class="li" onclick="D().ring='${tr.id}';closeSheet();render()"><span class="lead ${catCls(tr)}">${ic(tr.custom?'person':CAT_IC[tr.ci]||'star')}</span><span class="txt"><b>${esc(tr.name)}</b><span>${num(trackTotal(tr.id))} ${esc(tr.unit)}</span></span>${D().ring===tr.id?ic('check'):''}</button>`).join('')}</div>`);
}
function dragList(id, get, set){
  const box=$(id); if (!box) return;
  box.querySelectorAll('.h').forEach(h=>h.onpointerdown=e=>{
    const row=h.closest('.r'); row.classList.add('drag'); h.setPointerCapture(e.pointerId); e.preventDefault();
    h.onpointermove=ev=>{ const rows=[...box.children].filter(r=>r!==row);
      const tgt = rows.find(r=>{ const b=r.getBoundingClientRect(); return ev.clientY>b.top && ev.clientY<b.bottom; });
      if (!tgt) return; const b=tgt.getBoundingClientRect();
      box.insertBefore(row, ev.clientY < b.top+b.height/2 ? tgt : tgt.nextSibling); };
    h.onpointerup=h.onpointercancel=()=>{ h.onpointermove=null; row.classList.remove('drag');
      const rows=[...box.children];
      if (id==='secl'){ const old=get(); set(rows.map(r=>old[+r.dataset.i])); } else set(rows.map(r=>r.dataset.id));
      render(); };
  });
}

/* ===== 3.1 מסך הסבר בכניסה: חמישה שלבים ===== */
Object.assign(TEXTS, {
  'P-120':{n:'התחלת בהתלהבות, ויום אחד שבר הכל?'},
  'P-121':{n:'החלטת להתמיד. החזקת מעמד ימים או שבועות, ואז יום אחד היית עמוס ופספסת.<br><br>מיד הראש מתחיל להלחיץ: "נשבר הרצף". פתאום יש פער שצריך להשלים, מחר מצטברים כבר יומיים, ואז שלושה.<br><br>התחושה הופכת למעיקה, מרגישים שנכשלנו – והייאוש מנצח את ההתמדה.'},
  'P-122':{n:'מוסיף והולך.'},
  'P-123':{n:'בית הלל לימדו אותנו שיש רק כיוון אחד: קדימה.<br><br>כל דף גמרא, כל תפילה במניין, כל מטבע לצדקה או כל מעשה טוב – נצברים לתמיד.<br><br>אצלנו סופרים רק את האור שהוספת, ולא את מה שנשאר מאחור.'},
  'P-135':{n:'"מעלין בקודש ואין מורידין"'},
  'P-124':{n:'כל מעשה עומד בפני עצמו.'},
  'P-125':{n:'ביהדות אין "נפסלת". אין תחרות ואין השוואה לאחרים.<br><br>כאן לא מודדים אותך ברצפים שבירים. כאן תוכל למדוד את עצמך רק בכמה טוב הוספת לעולם ובקצב שלך – בהשוואה לעצמך של שבוע שעבר, ולממוצע שלך.'},
  'P-136':{n:'"עשה מצוה אחת – הכריע את עצמו ואת כל העולם כולו לכף זכות" (רמב"ם)'},
  'P-126':{n:'מוסיפים ברגע.'},
  'P-127':{n:'לחיצה אחת מוסיפה עוד דף, עוד פרק, או עוד מעשה טוב.<br><br>היית עמוס ושכחת לדווח? הכל בסדר. היומן פתוח להשלמה שקטה עד 7 ימים אחורה.'},
  'P-133':{n:'אנחנו לא שומרים אצלנו כלום.'},
  'P-134':{n:'בלי הרשמת משתמש, בלי אחסון בענן, ובלי צורך באינטרנט.<br><br>כל הנתונים, הלימוד והמעשים שלך נשמרים אך ורק בתוך המכשיר שלך. הם שייכים רק לך, ולאף אחד אחר אין שום גישה אליהם לעולם.'},
  'P-128':{n:'דילוג'},'P-129':{n:'הבא'},'P-130':{n:'בחירת המסלולים'},'P-131':{n:'איך מוסיף עובדת'},'P-132':{n:'סגירה'},
});
const INTRO = [
  ['P-120','P-121'],
  ['P-122','P-123','P-135'],
  ['P-124','P-125','P-136'],
  ['P-126','P-127'],
  ['P-133','P-134']
];
let INTRO_DIR = 1;
function introArt(i){
  if (i===0) return `<div class="iart">
      <div style="position:absolute;width:186px;height:186px">${shape(9,.07,'var(--pc)')}</div>
      <div style="position:absolute;width:104px;height:104px;bottom:-16px;inset-inline-end:24px;animation:spin 32s linear infinite reverse">${shape(4,.22,'var(--tc)')}</div>
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;color:var(--onpc)">
        ${ic('restart_alt',1).replace('class="ms f"','class="ms f" style="font-size:66px;color:var(--p)"')}
      </div></div>`;
  if (i===1) return `<div class="iart">
      <div style="position:absolute;width:180px;height:180px;top:14px;inset-inline-start:26px">${shape(9,.07,'var(--pc)')}</div>
      <div style="position:absolute;width:108px;height:108px;bottom:10px;inset-inline-end:24px;animation:spin 30s linear infinite reverse">${shape(4,.22,'var(--tc)')}</div>
      <div style="position:absolute;width:72px;height:72px;top:20px;inset-inline-end:58px;animation:spin 18s linear infinite">${shape(12,.06,'var(--t)')}</div>
      <div style="position:relative;display:flex;align-items:center;gap:14px">
        <span style="font-size:64px;font-weight:700;color:var(--onpc)">${iso('+1')}</span>
        <span style="color:var(--t)">${ic('auto_awesome',1).replace('class="ms f"','class="ms f" style="font-size:40px"')}</span>
      </div></div>`;
  if (i===2) return `<div class="iart"><div class="hring" style="width:186px;height:186px">${ringSVG({cur:1240,ref:1000,kind:'prev'},'week',t('P-061'))}</div></div>`;
  if (i===3) return `<div class="iart" style="display:flex;flex-direction:column;justify-content:center;gap:8px;padding:12px">
      <div class="tl2 added" style="min-height:62px;padding:10px 12px;width:100%"><span class="lead cat-3">${ic('auto_stories')}</span><span class="tx"><b>דף היומי</b><span>${t('P-115',{N:'379','יחידה':'דפים'})}</span></span><span class="amt" style="height:38px;min-width:38px;font-size:17px">1<small>${t('P-116')}</small></span><span class="pl" style="height:38px;min-width:50px">${ic('add')}1</span></div>
      <div class="tl2 added" style="min-height:62px;padding:10px 12px;width:100%"><span class="lead cat-7">${ic('volunteer_activism')}</span><span class="tx"><b>נתינת צדקה</b><span>${t('P-115',{N:'247','יחידה':t('P-100')})}</span></span><span class="ck on" style="width:40px;height:40px">${ic('check')}</span></div>
      <div class="itok">${iso('+1')}</div></div>`;
  return `<div class="iart">
      <div style="position:absolute;width:188px;height:188px">${shape(10,.11,'var(--pc)')}</div>
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;color:var(--onpc)">${ic('verified_user',1).replace('class="ms f"','class="ms f" style="font-size:58px;color:var(--p)"')}<b style="font-size:17px">שמור רק אצלך במכשיר</b></div>
      <div style="position:absolute;bottom:16px;inset-inline-end:28px;width:50px;height:50px;border-radius:18px;background:var(--tc);color:var(--t);display:grid;place-items:center">${ic('lock',1)}</div></div>`;
}
function sWelcome(){
  const i = Math.min(S.sel.intro||0, INTRO.length-1), last = i===INTRO.length-1, again = S.onboarded;
  const done = again ? `S.sel.intro=0;go('today',false)` : `S.sel.intro=0;go('catalog')`;
  after(()=>fitSvg($('app')));
  after(()=>{ const el=document.querySelector('#app .intro'); if (!el) return; let x0=null;
    el.ontouchstart=e=>x0=e.touches[0].clientX;
    el.ontouchend=e=>{ if (x0==null) return; const dx=e.changedTouches[0].clientX-x0; x0=null;
      if (Math.abs(dx)<50) return; introGo(i + (dx<0 ? -1 : 1)); };
  });
  const quote = INTRO[i][2] ? `<div class="iquote">${t(INTRO[i][2])}</div>` : '';
  return `<section class="screen"><div class="intro">
    <div class="itop">
      <span class="ibrand">${MOSIF_LOGO}<span>מוסיף</span></span>
      <button class="btn txt sm" onclick="${done}">${t(again?'P-132':'P-128')}</button>
    </div>
    <div class="islide-wrap"><div class="islide${INTRO_DIR<0?' rev':''}" key="${i}">
      ${introArt(i)}
      <h1 class="ititle">${t(INTRO[i][0])}</h1>
      ${quote}
      <p class="bl ibody">${t(INTRO[i][1])}</p>
    </div></div>
    <div class="ifoot">
      <div class="idots" aria-hidden="true">${INTRO.map((_,k)=>`<span class="${k===i?'on':''}"></span>`).join('')}</div>
      <div class="row" style="gap:6px">
        ${i>0?`<button class="ib tonal" style="width:48px;height:48px" onclick="introGo(${i-1})" aria-label="הקודם">${ic('arrow_forward')}</button>`:''}
        ${last ? `<button class="btn" onclick="${done}">${t(again?'P-132':'P-130')}${ic('arrow_back')}</button>`
               : `<button class="btn" onclick="introGo(${i+1})">${t('P-129')}${ic('arrow_back')}</button>`}
      </div>
    </div>
  </div></section>`;
}
function introGo(n){ if (n<0 || n>=INTRO.length) return; INTRO_DIR = n >= (S.sel.intro||0) ? 1 : -1; S.sel.intro=n; render(); }

SCREENS.homeEdit = sHomeEdit;
