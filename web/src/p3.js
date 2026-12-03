
/* ===== עזרים ===== */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso = v => '<bdi>' + v + '</bdi>';
const fmt = n => iso(Number(n).toLocaleString('he-IL'));
/* מעל 5 ספרות: מקוצר, עם הערך המלא לקורא מסך */
const num = n => Math.abs(n) >= 100000
  ? `<span aria-label="${Number(n).toLocaleString('he-IL')}">${iso(new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(n))}</span>`
  : fmt(n);
function t(id, vars={}){
  const e = TEXTS[id]; if (!e) return '⚠ ' + id;
  let s = e[S.gender] ?? e.n;
  for (const [k,v] of Object.entries(vars)){
    if (Array.isArray(v)){ let i=0; s = s.split('['+k+']').reduce((a,b,j)=> j ? a + v[Math.min(i++, v.length-1)] + b : b, ''); }
    else s = s.split('['+k+']').join(v);
  }
  return s;
}
const ic = (n,f) => `<span class="ms${f?' f':''}" aria-hidden="true">${n}</span>`;

/* צורות M3E: עוגייה, תלתן, שמש. r = R(1 + a·cos(nθ)) */
function shape(n, a, fill, extra=''){
  let d=''; for (let i=0;i<=360;i+=3){ const th=i*Math.PI/180, r=46*(1+a*Math.cos(n*th)), x=50+r*Math.cos(th), y=50+r*Math.sin(th); d+=(i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2); }
  return `<svg viewBox="0 0 100 100" aria-hidden="true" ${extra}><path d="${d}Z" fill="${fill}"/></svg>`;
}
/* פס התקדמות גלי (M3E): גלי בחלק המלא, ישר בשאר */
function wavy(pct){
  const W=300, x=Math.max(4, W*Math.min(pct,100)/100); let d='M0 7';
  for (let i=0;i<=x;i+=2) d+=` L${i} ${(7+3.2*Math.sin(i/6.5)).toFixed(2)}`;
  const rest = x < W-10 ? `<line x1="${x+8}" y1="7" x2="${W-3}" y2="7" stroke="var(--sc)" stroke-width="4" stroke-linecap="round"/><circle cx="${W-2}" cy="7" r="2" fill="var(--p)"/>` : '';
  return `<svg class="wavy" viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true" style="transform:scaleX(-1)"><path d="${d}" fill="none" stroke="var(--p)" stroke-width="4" stroke-linecap="round"/>${rest}</svg>`;
}

/* ===== דומיין ===== */
const allTracks = () => S.tracks;
const findTrack = id => S.tracks.find(x=>x.id===id);
const E = (tid,k) => S.entries[tid+'|'+k];
const tk = () => key(TODAY);
const inWindow = k => { const d=diffD(TODAY, parse(k)); return d>=0 && d<=RULES.windowDays; };
const entriesIn = (from, to) => Object.entries(S.entries).filter(([id,e])=>{ const k=id.split('|')[1]; return e.q>0 && (!from||k>=from) && (!to||k<=to); });
const eventsToday = () => entriesIn(tk(), tk()).length;
const creditsToday = () => S.ledger.filter(l=>l.k===tk() && (l.src==='report'||l.src==='correction')).reduce((a,l)=>a+l.amt,0);
const balance = () => S.ledger.reduce((a,l)=>a+l.amt,0);
const available = () => S.ledger.filter(l=>!l.pend).reduce((a,l)=>a+l.amt,0);
const pendingCount = () => Object.values(S.entries).filter(e=>e.pend).length + S.ledger.filter(l=>l.pend).length;
const trackTotal = (tid, from, to) => entriesIn(from,to).filter(([id])=>id.split('|')[0]===tid).reduce((a,[,e])=>a+e.q,0);
const trackEvents = (tid, from, to) => entriesIn(from,to).filter(([id])=>id.split('|')[0]===tid).length;
const unitOf = tr => tr.unit || t('P-012');

/* דיווח: TR-01..TR-06, TR-10, KR-01, KR-07 */
function validQty(raw){
  if (raw === '' || raw == null) return {err:'empty'};
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0) return {err:'T-028'};
  if (n > RULES.maxQty) return {err:'T-029'};
  return {n};
}
function record(tr, k, q, opts={}){
  if (diffD(TODAY, parse(k)) < 0) return false;                              // TR-06
  if (!inWindow(k) || opts.expired){ snack(t('T-030',{N:fmt(RULES.windowDays)}),'err'); return false; } // TR-03
  if (S.saveResult==='fail'){ snack(t('T-004'),'err'); render(); return false; }
  const id = tr.id+'|'+k, old = S.entries[id];
  const cr = creditsFor(tr, q, k);
  const delta = cr - (old?.cr || 0);
  if (q > (old?.q||0) && S.screen==='today') S.anim = true;
  if (q === 0) delete S.entries[id]; else S.entries[id] = {q, cr, pend:!S.online};
  if (delta) S.ledger.push({k:tk(), src: old ? 'correction' : 'report', amt:delta, ref:tr.name, pend:!S.online});
  const per = tr.unit ? (tr.unitValue ?? RULES.unitValue) : RULES.tapValue;
  if (balance() < 0 && delta < 0) snack(t('T-049'));
  else if (!S.online) snack(t('T-005'));
  else if (q === 0 || tr.custom || delta <= 0) snack(t('T-003'));
  else if (q*per > RULES.dailyCap) snack(t('T-023'));
  else snack(t('T-022',{N:fmt(delta)}));
  render(); return true;
}
function goOnline(on){
  S.online = on;
  if (on && pendingCount()){ Object.values(S.entries).forEach(e=>e.pend=false); S.ledger.forEach(l=>l.pend=false); setTimeout(()=>snack(t('T-003')),300); }
  $('netic').textContent = on ? 'signal_cellular_alt' : 'signal_cellular_off';
}

/* ===== תשתית UI ===== */
function snack(msg, kind){ const el=$('snack'); el.innerHTML = ic(kind==='err'?'error':'check_circle',1) + '<span>'+msg+'</span>'; el.classList.toggle('err', kind==='err'); el.classList.add('on'); clearTimeout(el._h); el._h=setTimeout(()=>el.classList.remove('on'),2600); }
function asnack(msg){ const el=$('asnack'); el.innerHTML = ic('check_circle',1)+'<span>'+msg+'</span>'; el.classList.add('on'); clearTimeout(el._h); el._h=setTimeout(()=>el.classList.remove('on'),2400); }
function openSheet(html){ const sh=$('sheet'); sh.innerHTML='<div class="handle"></div>'+html; sh.classList.add('on'); $('veil').classList.add('on'); $('dialog').classList.remove('on'); }
function closeSheet(){ $('sheet').classList.remove('on'); $('dialog').classList.remove('on'); $('veil').classList.remove('on'); }
function dialog(icon, title, body, acts){
  const d=$('dialog'); d.innerHTML = `<span class="ico">${ic(icon,1)}</span><h3>${title}</h3>${body?`<p>${body}</p>`:''}<div class="acts">${acts.map((a,i)=>`<button class="btn sm ${a[2]||'txt'}" data-i="${i}">${a[0]}</button>`).join('')}</div>`;
  d.querySelectorAll('button').forEach(b=>b.onclick=()=>acts[b.dataset.i][1]());
  $('sheet').classList.remove('on'); d.classList.add('on'); $('veil').classList.add('on');
}
$('veil').onclick = closeSheet;
document.addEventListener('keydown', e => { if (e.key==='Escape'){ if (S.screen==='recap') go('progress'); closeSheet(); }
  if (S.screen==='recap' && (e.key==='ArrowLeft'||e.key==='ArrowRight')) slideBy(e.key==='ArrowLeft'?1:-1); });

const TABS = [['today','today','P-001'],['progress','insights','P-002'],['tracks','checklist','T-036']];
/* מעברי מסך M3E: ציר משותף אופקי בניווט קדימה ואחורה (RTL: המסך החדש נכנס משמאל),
   fade through בין לשוניות, container transform לריקאפ, ו-fade+scale לחזרה לבית מכל מקום */
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const SPATIAL = 'cubic-bezier(.38,1.21,.22,1)', EFFECT = 'cubic-bezier(.34,.88,.34,1)';
function transition(oldEl, mode){
  const nw = $('app').firstElementChild; if (!nw || !oldEl || RM.matches) return;
  const dev = $('device'); oldEl.style.pointerEvents='none'; oldEl.style.zIndex=1; nw.style.zIndex=2;
  $('app').appendChild(oldEl);
  const out = o => oldEl.animate(o.k, {duration:o.d, easing:o.e||EFFECT, fill:'forwards'}).finished.then(()=>oldEl.remove()).catch(()=>oldEl.remove());
  const inn = (k,d,e,delay=0) => nw.animate(k, {duration:d, easing:e, delay, fill:'backwards'});
  const dir = mode==='back' ? -1 : 1;  // RTL: קדימה = המסך הבא נכנס משמאל
  if (mode==='fwd' || mode==='back'){
    out({k:[{transform:'none',opacity:1},{transform:`translateX(${dir*30}%)`,opacity:0}], d:300});
    inn([{transform:`translateX(${-dir*30}%)`,opacity:0},{transform:'none',opacity:1}], 500, SPATIAL);
  } else if (mode==='tab'){
    out({k:[{opacity:1},{opacity:0}], d:90});
    inn([{opacity:0,transform:'scale(.92)'},{opacity:1,transform:'none'}], 360, EFFECT, 90);
  } else if (mode==='container'){
    out({k:[{opacity:1},{opacity:0,transform:'scale(.96)'}], d:250});
    inn([{clipPath:'inset(70% 12% 8% 12% round 36px)',opacity:.4},{clipPath:'inset(0 0 0 0 round 0px)',opacity:1}], 600, SPATIAL);
  } else if (mode==='close'){
    oldEl.style.zIndex=3; nw.style.zIndex=1;
    out({k:[{clipPath:'inset(0 0 0 0 round 0px)',opacity:1},{clipPath:'inset(70% 12% 8% 12% round 36px)',opacity:0}], d:420, e:SPATIAL});
  }
}
const isTab = n => TABS.some(x=>x[0]===n);
function go(name, push=true){
  if (name==='admin'){ S.screen='admin'; $('phone').classList.add('hide'); $('desk').classList.remove('hide'); renderAdmin(); renderPanel(); return; }
  const from = S.screen, wasAdmin = $('phone').classList.contains('hide');
  $('phone').classList.remove('hide'); $('desk').classList.add('hide');
  const oldEl = (!wasAdmin && from!==name) ? $('app').firstElementChild?.cloneNode(true) : null;
  if (push && from!==name && from!=='admin') S.prev.push(from);
  S.screen = name; closeSheet();
  if (name==='recap') S.sel.slide = 0;
  render(); renderPanel();
  const sc = document.querySelector('#app .scroll'); if (sc) sc.scrollTop = 0;
  const mode = name==='recap' ? 'container' : from==='recap' ? 'close' : (isTab(from) && isTab(name)) ? 'tab' : push ? 'fwd' : 'back';
  transition(oldEl, mode);
  if (name==='recap' || name==='progress'){ const b=document.querySelector(name==='recap'?'.slide.on .big':'.bignum'); if (b && !RM.matches) countUp(b); }
}
function back(){ go(S.prev.pop() || 'today', false); }

function render(){
  const d = $('device'); d.classList.toggle('dark', S.theme==='dark'); $('adevice').classList.toggle('dark', S.theme==='dark');
  const fn = SCREENS[S.screen]; $('app').innerHTML = fn ? fn() : '';
  const main = TABS.some(x=>x[0]===S.screen);
  $('nav').classList.toggle('hide', !main);
  $('nav').innerHTML = TABS.map(([k,i,txt])=>`<button class="${S.screen===k?'on':''}" onclick="go('${k}')" aria-current="${S.screen===k}"><span class="pill">${ic(i)}</span>${t(txt)}</button>`).join('');
  bindAfter();
}
let AFTER = []; const after = fn => AFTER.push(fn);
function bindAfter(){ const a=AFTER; AFTER=[]; a.forEach(f=>f()); }
const topbar = (title, {backBtn=true, actions='', large=false}={}) =>
  `<div class="bar${large?' large':''}">${backBtn?`<button class="ib" onclick="back()" aria-label="חזרה">${ic('arrow_forward')}</button>`:''}<h1>${title}</h1>${large?'<span class="grow"></span>':''}${actions}</div>`;
const settingsBtn = `<button class="ib" onclick="go('settings')" aria-label="${t('T-055')}">${ic('settings')}</button>`;

/* ===== 3.1 קבלת פנים ===== */
function sWelcome(){
  return `<section class="screen"><div class="scroll" style="padding-top:20px;display:flex;flex-direction:column">
    <div style="position:relative;height:300px;margin:0 -16px">
      <div style="position:absolute;width:210px;height:210px;top:10px;inset-inline-start:20px">${shape(9,.07,'var(--pc)')}</div>
      <div style="position:absolute;width:140px;height:140px;top:130px;inset-inline-end:28px;animation:spin 30s linear infinite reverse">${shape(4,.22,'var(--tc)')}</div>
      <div style="position:absolute;width:96px;height:96px;top:30px;inset-inline-end:60px;animation:spin 18s linear infinite">${shape(12,.05,'var(--p)')}</div>
      <div style="position:absolute;top:84px;inset-inline-start:84px;font-size:72px;font-weight:700;color:var(--onpc)">${iso('+1')}</div>
      <div style="position:absolute;top:166px;inset-inline-end:76px;color:var(--ontc)">${ic('volunteer_activism',1).replace('class="ms f"','class="ms f" style="font-size:44px"')}</div>
    </div>
    <h1 class="disp" style="font-size:44px;line-height:50px;text-wrap:balance">${t('T-010')}</h1>
    <p class="bl" style="margin:14px 0 8px;color:var(--onv)">${t('T-011')}</p>
    <p class="tm" style="color:var(--p)">${t('T-002')}</p>
    <span class="grow" style="flex:1;min-height:24px"></span>
    <button class="btn w" onclick="go('catalog')">${t('T-012')}${ic('arrow_back')}</button>
  </div></section>`;
}

/* ===== 3.2 קטלוג ===== */
function sCatalog(){
  const v = S.view.catalog || 'normal';
  const q = S.sel.search.trim().replace(/["״׳']/g,'');
  const norm = s => s.replace(/["״׳']/g,'');
  const active = S.tracks.filter(x=>x.status==='active').length;
  let body;
  if (v==='loading') body = '<div class="skel box" style="height:64px"></div>'.repeat(6);
  else {
    const vis = CATALOG.filter(c=>!c.hidden && (!q || norm(c.name).includes(q) || norm(c.cat).includes(q)));
    if (!vis.length) body = `<div class="empty"><div class="empty art">${shape(6,.12,'var(--sfh)')}</div><p class="bl">${t('T-015')}</p><button class="btn tonal" style="margin-top:14px" onclick="openNewTrack()">${ic('add')}${t('T-016')}</button></div>`;
    else body = CATS.map((cat,ci)=>{
      const items = vis.filter(c=>c.ci===ci); if (!items.length) return '';
      const open = q || S.sel.openCat===ci;
      return `<div class="list" style="margin-bottom:8px">
        <button class="li" onclick="S.sel.openCat=${open&&!q?'null':ci};render()" aria-expanded="${!!open}">
          <span class="lead">${ic(CAT_IC[ci])}</span><span class="txt"><b>${cat}</b><span>${fmt(items.length)}</span></span>${ic(open?'expand_less':'expand_more')}</button>
        ${open ? items.map(c=>{ const mine=findTrack(c.id), on=mine?.status==='active';
          return `<div class="li" style="padding-inline-start:70px"><span class="txt"><b>${c.name}</b><span>${c.unit?c.unit:t('P-021')}</span></span>
            ${on?`<span class="badge p">${ic('check')}${t('T-060')}</span>`:`<button class="btn sm tonal" onclick="addTrack('${c.id}')">${t('T-061')}</button>`}</div>`; }).join('') : ''}
      </div>`; }).join('');
  }
  after(()=>{ const qi=$('q'); if(!qi) return; qi.oninput=()=>{ S.sel.search=qi.value; render(); const n=$('q'); n.focus(); n.setSelectionRange(n.value.length,n.value.length); }; });
  return `<section class="screen">${topbar(t('T-013'),{backBtn:S.onboarded})}
    <div class="scroll" style="padding-bottom:110px">
      <label class="search">${ic('search')}<input id="q" placeholder="${t('T-014')}" value="${esc(S.sel.search)}" aria-label="${t('T-014')}">${S.sel.search?`<button class="ib" onclick="S.sel.search='';render()" aria-label="${t('P-004')}">${ic('close')}</button>`:''}</label>
      ${!S.online?`<div class="badge" style="margin-bottom:10px">${ic('cloud_off')}${t('T-005')}</div>`:''}
      <button class="btn tonal w" style="margin-bottom:12px" onclick="openNewTrack()">${ic('add')}${t('T-016')}</button>
      ${body}
    </div>
    <div style="position:absolute;bottom:0;inset-inline:0;padding:12px 16px 20px;background:var(--sfc)"><button class="btn w" ${active?'':'disabled'} onclick="S.onboarded=true;go('today')">${t('T-017',{N:active})}</button></div>
  </section>`;
}
function addTrack(cid){
  if (S.saveResult==='fail'){ snack(t('T-004'),'err'); return; }
  const ex = findTrack(cid);
  if (ex) ex.status='active'; else { const c=CATALOG.find(x=>x.id===cid); S.tracks.push({...c, status:'active', goal:null, freq:'daily', remind:null}); }
  render();
}

/* הוספה מעופפת: אסימון "+N" עף מהכפתור אל העוגייה הגדולה, ורק כשהוא נוחת המספר מתעדכן */
function flyTo(src, label, done){
  const dev=$('device'), sc=document.querySelector('#app .scroll'), tg=()=>document.querySelector('#app .hring');
  if (!src || !tg() || RM.matches || S.saveResult==='fail') return done();
  const launch = () => {
    const s = dev.getBoundingClientRect().width / dev.offsetWidth, dr = dev.getBoundingClientRect();
    const a = src.getBoundingClientRect(), b = tg().getBoundingClientRect();
    const x0=(a.left+a.width/2-dr.left)/s, y0=(a.top+a.height/2-dr.top)/s, x1=(b.left+b.width/2-dr.left)/s, y1=(b.top+b.height/2-dr.top)/s;
    const dx=x1-x0, dy=y1-y0;
    const el=document.createElement('div'); el.className='token'; el.style.left=x0+'px'; el.style.top=y0+'px';
    el.innerHTML = shape(9,.08,'var(--t)') + `<span>${iso(label)}</span>`; dev.appendChild(el);
    src.animate([{transform:'scale(1)'},{transform:'scale(.88)'},{transform:'scale(1)'}],{duration:260,easing:SPATIAL});
    el.animate([
      {transform:'translate(-50%,-50%) scale(.6) rotate(0)',opacity:0},
      {transform:'translate(-50%,-50%) scale(1.1) rotate(20deg)',opacity:1,offset:.12},
      {transform:`translate(calc(-50% + ${dx*.45+40}px),calc(-50% + ${dy*.55-50}px)) scale(1.15) rotate(110deg)`,opacity:1,offset:.55},
      {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.35) rotate(220deg)`,opacity:.7}
    ],{duration:700,easing:'cubic-bezier(.45,.05,.3,1)',fill:'forwards'}).finished.then(()=>{ el.remove(); done(); });
  };
  const top = sc.getBoundingClientRect().top;
  if (tg().getBoundingClientRect().top < top - 20){ sc.scrollTo({top:0,behavior:'smooth'}); setTimeout(launch,320); } else launch();
}
function bindCards(){
  document.querySelectorAll('[data-open]').forEach(el=>el.onclick=()=>openQty(findTrack(el.dataset.open), tk()));
  document.querySelectorAll('[data-plus]').forEach(el=>el.onclick=()=>{ const tr=findTrack(el.dataset.plus), q=(E(tr.id,tk())?.q||0)+tr.step;
    if (q>RULES.maxQty) return snack(t('T-029',{N:RULES.maxQty.toLocaleString('he-IL'),'יחידה':tr.unit}),'err');
    if (el.dataset.busy) return; el.dataset.busy=1; flyTo(el, '+'+tr.step, ()=>record(tr,tk(),q)); });
  document.querySelectorAll('[data-tap]').forEach(el=>el.onclick=()=>{ const tr=findTrack(el.dataset.tap), q=E(tr.id,tk())?.q||0;
    if (q) return record(tr,tk(),0);
    if (el.dataset.busy) return; el.dataset.busy=1; el.classList.add('done'); flyTo(el.querySelector('.ck'), '+1', ()=>record(tr,tk(),1)); });
}

/* ===== 3.4 דיווח כמות ===== */
function openQty(tr, k, preset, opts={}){
  const cur = E(tr.id,k)?.q;
  const start = preset ?? (cur ?? tr.step);
  openSheet(`<p class="lab" style="text-align:center">${esc(tr.name)} · ${hdate(parse(k))}</p>
    <h3 class="tl" style="text-align:center;margin:6px 0 8px">${t('T-026',{'יחידה':esc(tr.unit)})}</h3>
    <div class="qty"><button class="ib" id="qm" aria-label="−">${ic('remove')}</button><input id="qi" inputmode="numeric" value="${esc(start)}" aria-label="${esc(tr.unit)}"><button class="ib" id="qp" aria-label="${t('T-027',{N:tr.step})}">${ic('add')}</button></div>
    <div style="display:flex;justify-content:center"><button class="btn sm tonal" id="qstep">${iso(t('T-027',{N:tr.step}))}</button></div>
    <p class="help err" id="qh" style="text-align:center"></p>
    <div class="preview" id="qpv"></div>
    <button class="btn w" id="qs"></button>`);
  const inp=$('qi'), h=$('qh'), pv=$('qpv'), sv=$('qs');
  const upd = () => {
    const r = validQty(inp.value.trim());
    h.textContent = r.err==='T-028' ? t('T-028') : r.err==='T-029' ? t('T-029',{N:RULES.maxQty.toLocaleString('he-IL'),'יחידה':tr.unit}) : '';
    sv.disabled = !!r.err;
    sv.innerHTML = r.n===0 ? t('T-058') : t('T-059');
    sv.className = 'btn w' + (r.n===0 ? ' outl' : '');
    if (tr.custom) pv.innerHTML = t('T-039');
    else if (!r.err){ const c=creditsFor(tr,r.n,k); pv.innerHTML = ic('stars',1)+t('T-021',{N:fmt(c)}) + (r.n*(tr.unitValue??RULES.unitValue)>RULES.dailyCap?' · '+iso('max'):''); }
    else pv.innerHTML='';
  };
  const bump = d => { const r=validQty(inp.value); const n=Math.max(0,(r.n??0)+d); inp.value = Math.min(n,RULES.maxQty); upd(); };
  $('qm').onclick=()=>bump(-tr.step); $('qp').onclick=()=>bump(tr.step); $('qstep').onclick=()=>bump(tr.step);
  inp.oninput = upd; upd();
  sv.onclick = () => { const r=validQty(inp.value.trim()); if (r.err) return;
    const prev = E(tr.id,k)?.q||0, src = document.querySelector(`.big[data-open="${tr.id}"]`);
    if (S.screen==='today' && k===tk() && r.n>prev && !opts.expired && src){ closeSheet(); setTimeout(()=>flyTo(src,'+'+(r.n-prev),()=>record(tr,k,r.n)),180); }
    else if (record(tr,k,r.n,opts)) closeSheet(); };
}

/* ===== 3.5 יומן ===== */
function sJournal(){
  const k = S.sel.date, d = parse(k), editable = inWindow(k);
  const strip = Array.from({length:RULES.windowDays+1},(_,i)=>addD(TODAY,-(RULES.windowDays-i)));
  const rows = S.tracks.filter(x=> E(x.id,k) || (editable && x.status==='active'));
  const W = ['א','ב','ג','ד','ה','ו','ש'];
  return `<section class="screen">${topbar(t('T-031'),{actions:`<button class="ib tonal" onclick="pickDate()" aria-label="${t('P-045')}">${ic('calendar_month')}</button>`})}
    <div class="scroll">
      <div class="dscroll" id="dsc">${strip.slice().reverse().map(x=>{ const kk=key(x), has=Object.keys(S.entries).some(id=>id.endsWith('|'+kk)), on=kk===k;
        return `<button class="dc ${on?'on':''}" aria-pressed="${on}" onclick="S.sel.date='${kk}';render()">${on?shape(9,.06,'var(--p)'):''}<small>${W[x.getDay()]}</small><b>${gem(hparts(x).day)}</b><i style="${has?'':'background:none'}"></i></button>`; }).join('')}</div>
      <div class="row" style="justify-content:space-between;margin:4px 4px 12px"><div class="col"><span class="hl">${hdate(d,true)}</span><span class="lab">${HW.format(d)} · ${iso(GF.format(d))}</span></div>${editable?'':`<span class="badge">${ic('visibility')}${t('T-032')}</span>`}</div>
      ${rows.length?`<div class="list">${rows.map(tr=>{ const e=E(tr.id,k), q=e?.q||0;
        const trail = !editable ? `<span class="trail">${tr.unit?fmt(q)+' '+esc(tr.unit):ic('check')}</span>`
          : tr.unit ? `<button class="btn sm ${q?'tert':'tonal'}" onclick="openQty(findTrack('${tr.id}'),'${k}')">${fmt(q)} ${esc(tr.unit)}</button>`
          : `<button class="sw" role="switch" aria-checked="${!!q}" aria-label="${esc(tr.name)}" onclick="record(findTrack('${tr.id}'),'${k}',${q?0:1})"><i></i></button>`;
        return `<div class="li"><span class="lead">${ic(tr.custom?'person':CAT_IC[tr.ci]||'star')}</span><span class="txt"><b>${esc(tr.name)}</b><span>${esc(tr.cat)}${e?.pend?' · '+t('T-005'):''}</span></span>${trail}</div>`; }).join('')}</div>`:''}
    </div></section>`;
}
function pickDate(){
  openSheet(`<h3 class="tl" style="margin-bottom:6px">${t('P-045')}</h3>
    <div class="field"><label>${t('P-045')}</label><input type="date" id="pd" max="${tk()}" value="${S.sel.date}"></div>
    <button class="btn w" style="margin-top:12px" id="pdok">${t('T-059')}</button>`);
  $('pdok').onclick=()=>{ const v=$('pd').value; if (v && v<=tk()){ S.sel.date=v; closeSheet(); render(); } };
}

/* ===== 3.6 התקדמות ===== */
function periodRange(){
  const p=S.sel.period, today=TODAY;
  if (p==='week') return [key(addD(today,-today.getDay())), tk()];
  if (p==='month'){ const mk=hmonthKey(today); let d=today; while (hmonthKey(addD(d,-1))===mk) d=addD(d,-1); return [key(d),tk()]; }
  if (p==='year'){ const y=hyear(today); let d=today; while (hyear(addD(d,-1))===y) d=addD(d,-1); return [key(d),tk()]; }
  if (p==='range') return [S.sel.from||key(addD(today,-30)), S.sel.to||tk()];
  return [null,null];
}
function sProgress(){
  const v = S.view.progress || 'normal';
  const [from,to] = periodRange();
  const ev = entriesIn(from,to).length, all = entriesIn().length;
  const ms = RULES.milestones.filter(m=>m<=all).pop();
  const rows = S.tracks.filter(x=>trackEvents(x.id,from,to)>0);
  const P = [['all','P-007'],['week','P-008'],['month','P-009'],['year','P-010'],['range','P-011']];
  let body;
  if (v==='loading') body = '<div class="skel" style="height:72px;width:60%"></div>'+'<div class="skel box" style="height:76px"></div>'.repeat(4);
  else body = `<div class="card" style="padding:22px">
      <div class="bignum">${num(ev)}</div><div class="tm" style="color:var(--onv)">${t('P-012')}${S.sel.period==='range'?' · '+iso(GF.format(parse(from)))+' – '+iso(GF.format(parse(to))):''}</div></div>
    ${ms && ev ? `<div class="card tc ms-bad"><div class="burst">${shape(10,.12,'var(--t)')}${ic('military_tech',1)}</div><div class="tm">${t('T-034',{N:fmt(ms)})}</div></div>` : ''}
    ${!all ? `<div class="empty"><div class="empty art">${shape(7,.1,'var(--sfh)')}</div><p class="bl">${t('T-019')}</p><button class="btn tonal" style="margin-top:12px" onclick="go('today')">${t('P-001')}</button></div>` : ''}
    ${rows.map(tr=>{ const sum = tr.unit ? trackTotal(tr.id,from,to) : trackEvents(tr.id,from,to), allSum = tr.unit?trackTotal(tr.id):trackEvents(tr.id);
      return `<div class="card"><div class="row"><span class="lead" style="width:40px;height:40px;border-radius:14px;display:grid;place-items:center;background:var(--sc);color:var(--onsc)">${ic(tr.custom?'person':CAT_IC[tr.ci]||'star')}</span>
        <div class="col" style="flex:1"><b class="tm">${esc(tr.name)}</b>${tr.status==='archived'?`<span><span class="badge">${t('T-062')}</span></span>`:''}</div>
        <span class="tl" style="white-space:nowrap">${num(sum)} <span class="lab">${esc(unitOf(tr))}</span></span></div>
        ${tr.goal?`${wavy(allSum/tr.goal*100)}<span class="lab">${t('T-035',{N:[fmt(allSum),fmt(tr.goal)],'יחידה':esc(unitOf(tr))})}</span>`:''}</div>`; }).join('')}
    ${all?`<button class="btn tert w" style="margin-top:6px" onclick="go('recap')">${ic('auto_awesome',1)}${t('T-052')}</button>`:''}`;
  return `<section class="screen">${topbar(t('T-033'),{backBtn:false,large:true,actions:settingsBtn})}
    <div class="scroll"><button class="credrow" onclick="go('credits')">${ic('stars',1)}<span class="tm" style="flex:1">${t('T-042',{N:fmt(available())})}</span>${ic('chevron_left')}</button><div class="bgroup" role="group">${P.map(([k,l])=>`<button aria-pressed="${S.sel.period===k}" onclick="setPeriod('${k}')">${t(l)}</button>`).join('')}</div>${body}</div></section>`;
}
function setPeriod(p){
  if (p==='range'){ openSheet(`<h3 class="tl">${t('P-011')}</h3>
      <div class="field"><label>${t('P-045')} 1</label><input type="date" id="r1" max="${tk()}" value="${S.sel.from||key(addD(TODAY,-30))}"></div>
      <div class="field"><label>${t('P-045')} 2</label><input type="date" id="r2" max="${tk()}" value="${S.sel.to||tk()}"></div>
      <button class="btn w" style="margin-top:12px" id="rok">${t('T-059')}</button>`);
    $('rok').onclick=()=>{ let a=$('r1').value,b=$('r2').value; if(!a||!b) return; if(a>b) [a,b]=[b,a]; Object.assign(S.sel,{from:a,to:b,period:'range'}); closeSheet(); render(); }; return; }
  S.sel.period=p; render(); const b=document.querySelector('.bignum'); if (b && !RM.matches) countUp(b);
}
