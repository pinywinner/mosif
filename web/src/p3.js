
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
const catCls = tr => (!tr || tr.custom || tr.ci == null || tr.ci < 0) ? 'cat-u' : 'cat-' + tr.ci;
const MOSIF_LOGO = `<svg viewBox="0 0 108 108" aria-hidden="true"><rect width="108" height="108" rx="26" fill="#104273"/><path fill="#D2E7FF" transform="translate(29.3 74) scale(0.07 -0.07)" d="M396 387 64 386Q53 386 45.0 394.0Q37 402 37 413V544Q37 555 45.0 563.0Q53 571 64 571H432Q502 571 558.0 547.5Q614 524 646.5 470.5Q679 417 679 327V27Q679 16 671.0 8.0Q663 0 652 0H370Q359 0 351.0 8.0Q343 16 343 27V148Q343 159 351.0 167.0Q359 175 370 175H456V317Q456 342 448.5 357.5Q441 373 427.5 380.0Q414 387 396 387ZM57 0Q46 0 36.5 8.0Q27 16 30 27L153 434Q156 445 162.5 453.0Q169 461 180 461H321Q332 461 341.5 450.5Q351 440 348 429L247 27Q247 16 239.0 8.0Q231 0 220 0Z M276.2,175 L329.2,400 L470,400 L470,175 Z M369,317 L369,304 L356,304 A21,21 0 0 1 356,262 L369,262 L369,249 A21,21 0 0 1 411,249 L411,262 L424,262 A21,21 0 0 1 424,304 L411,304 L411,317 A21,21 0 0 1 369,317 Z"/></svg>`;

/* צורות M3E: עוגייה, תלתן, שמש. r = R(1 + a·cos(nθ)) */
function shape(n, a, fill, extra=''){
  let d=''; for (let i=0;i<=360;i+=3){ const th=i*Math.PI/180, r=46*(1+a*Math.cos(n*th)), x=50+r*Math.cos(th), y=50+r*Math.sin(th); d+=(i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2); }
  return `<svg viewBox="0 0 100 100" aria-hidden="true" ${extra}><path d="${d}Z" fill="${fill}"/></svg>`;
}
/* פס התקדמות גלי (M3E): גלי בחלק המלא, ישר בשאר, בלי מתיחה מעוותת */
function wavy(pct){
  const W=240, p=Math.max(0,Math.min(pct,100)), x=Math.max(6, W*p/100);
  let d='M2 6';
  for (let i=2;i<=x;i+=2) d+=` L${i} ${(6+2.6*Math.sin(i/5.5)).toFixed(2)}`;
  const rest = x < W-10 ? `<line x1="${x+7}" y1="6" x2="${W-3}" y2="6" stroke="var(--sc)" stroke-width="3.5" stroke-linecap="round"/><circle cx="${W-2}" cy="6" r="2" fill="var(--p)"/>` : '';
  return `<svg class="wavy" viewBox="0 0 ${W} 12" preserveAspectRatio="none" aria-hidden="true" style="transform:scaleX(-1)"><path d="${d}" fill="none" stroke="var(--p)" stroke-width="3.5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>${rest}</svg>`;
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
  if (diffD(TODAY, parse(k)) < 0) return false;
  if (!inWindow(k) || opts.expired){ snack(t('T-030',{N:fmt(RULES.windowDays)}),'err'); return false; }
  if (S.saveResult==='fail'){ snack(t('T-004'),'err'); render(); return false; }
  const id = tr.id+'|'+k, old = S.entries[id], ledN = S.ledger.length;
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
  else snack(delta===1?t('T-022s'):t('T-022',{N:fmt(delta)}));
  if (q > (old?.q||0)){ UNDO = {id, old, ledN}; snackUndo(); }
  render(); return true;
}
function goOnline(on){
  S.online = on;
  if (on && pendingCount()){ Object.values(S.entries).forEach(e=>e.pend=false); S.ledger.forEach(l=>l.pend=false); setTimeout(()=>snack(t('T-003')),300); }
  $('netic').textContent = on ? 'signal_cellular_alt' : 'signal_cellular_off';
}

/* ===== תשתית UI ===== */
let UNDO = null;
function snackUndo(){ const el=$('snack'); el.insertAdjacentHTML('beforeend', `<button class="sact" onclick="undoLast()">${t('A-030')}</button>`); clearTimeout(el._h); el._h=setTimeout(()=>{ el.classList.remove('on'); UNDO=null; },5000); }
function undoLast(){ const u=UNDO; if (!u) return; UNDO=null; if (u.old) S.entries[u.id]=u.old; else delete S.entries[u.id]; S.ledger.length=u.ledN; $('snack').classList.remove('on'); render(); }
function snack(msg, kind){ const el=$('snack'); el.innerHTML = ic(kind==='err'?'error':'check_circle',1) + '<span>'+msg+'</span>'; el.classList.toggle('err', kind==='err'); el.classList.add('on'); clearTimeout(el._h); el._h=setTimeout(()=>el.classList.remove('on'),2600); }
function asnack(msg){ const el=$('asnack'); el.innerHTML = ic('check_circle',1)+'<span>'+msg+'</span>'; el.classList.add('on'); clearTimeout(el._h); el._h=setTimeout(()=>el.classList.remove('on'),2400); }
function openSheet(html, keepScroll=false){
  $('snack').classList.remove('on');
  const sh=$('sheet'), vl=$('veil');
  const prevTop = keepScroll && sh.classList.contains('on') ? sh.scrollTop : 0;
  sh.style.transition=''; sh.style.transform=''; vl.style.transition=''; vl.style.opacity='';
  sh.innerHTML='<div class="handle"></div>'+html;
  sh.scrollTop=prevTop; sh.classList.add('on'); vl.classList.add('on'); $('dialog').classList.remove('on');
}
function closeSheet(){
  const sh=$('sheet'), vl=$('veil');
  sh.style.transition=''; sh.style.transform=''; vl.style.transition=''; vl.style.opacity='';
  sh.classList.remove('on'); $('dialog').classList.remove('on'); vl.classList.remove('on');
}
/* גרירה למטה לסגירת חלון תחתון (M3E Bottom Sheet swipe-to-dismiss) */
(() => {
  const sh=$('sheet'), vl=$('veil');
  let y0=0, dy=0, t0=0, active=false, locked=false;
  sh.addEventListener('touchstart', e => {
    if (!sh.classList.contains('on') || e.touches.length!==1) return;
    if (e.target.closest('input,select,textarea')) return;
    if (sh.scrollTop > 0) return;
    y0=e.touches[0].clientY; dy=0; t0=performance.now(); active=true; locked=false;
  }, {passive:true});
  sh.addEventListener('touchmove', e => {
    if (!active) return;
    const d=e.touches[0].clientY - y0;
    if (!locked){
      if (Math.abs(d) < 6) return;
      if (d < 0 || sh.scrollTop > 0){ active=false; return; }
      locked=true; sh.style.transition='none'; vl.style.transition='none';
    }
    e.preventDefault();
    dy=Math.max(0, d);
    sh.style.transform=`translateY(${dy}px)`;
    const h=sh.offsetHeight || 360;
    vl.style.opacity=String(Math.max(0, 1 - dy/(h*1.1)));
  }, {passive:false});
  const end = () => {
    if (!active) return;
    active=false;
    if (!locked) return;
    const vy=dy / Math.max(1, performance.now()-t0), h=sh.offsetHeight || 360;
    if (dy > Math.min(110, h*0.28) || vy > 0.45) closeSheet();
    else { sh.style.transition=''; sh.style.transform=''; vl.style.transition=''; vl.style.opacity=''; }
  };
  sh.addEventListener('touchend', end, {passive:true});
  sh.addEventListener('touchcancel', end, {passive:true});
})();
/* כשהמקלדת נפתחת באנדרואיד — גוללים את השדה הפעיל למרכז האזור הגלוי */
document.addEventListener('focusin', e => {
  const el = e.target;
  if (!el || !el.matches || !el.matches('input,select,textarea') || el.id==='q') return;
  setTimeout(() => { try { el.scrollIntoView({block:'center', behavior:'smooth'}); } catch(_){} }, 260);
});
function dialog(icon, title, body, acts){
  $('snack').classList.remove('on');
  const d=$('dialog'); d.innerHTML = `<span class="ico">${ic(icon,1)}</span><h3>${title}</h3>${body?`<p>${body}</p>`:''}<div class="acts">${acts.map((a,i)=>`<button class="btn sm ${a[2]||'txt'}" data-i="${i}">${a[0]}</button>`).join('')}</div>`;
  d.querySelectorAll('button').forEach(b=>b.onclick=()=>acts[b.dataset.i][1]());
  $('sheet').classList.remove('on'); d.classList.add('on'); $('veil').classList.add('on');
}
$('veil').onclick = closeSheet;
document.addEventListener('keydown', e => { if (e.key==='Escape'){ if (S.screen==='recap') go('progress'); closeSheet(); }
  if (S.screen==='recap' && (e.key==='ArrowLeft'||e.key==='ArrowRight')) slideBy(e.key==='ArrowLeft'?1:-1); });

const TABS = [['today','today','P-001'],['progress','insights','P-002'],['tracks','checklist','T-036']];
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const SPATIAL = 'cubic-bezier(.38,1.21,.22,1)', EFFECT = 'cubic-bezier(.34,.88,.34,1)';
function transition(oldEl, mode){
  const nw = $('app').firstElementChild; if (!nw || !oldEl || RM.matches) return;
  oldEl.style.pointerEvents='none'; oldEl.style.zIndex=1; nw.style.zIndex=2;
  $('app').appendChild(oldEl);
  const out = o => oldEl.animate(o.k, {duration:o.d, easing:o.e||EFFECT, fill:'forwards'}).finished.then(()=>oldEl.remove()).catch(()=>oldEl.remove());
  const inn = (k,d,e,delay=0) => nw.animate(k, {duration:d, easing:e, delay, fill:'backwards'});
  const dir = mode==='back' ? -1 : 1;
  if (mode==='fwd' || mode==='back'){
    out({k:[{transform:'none',opacity:1},{transform:`translateX(${dir*26}%)`,opacity:0}], d:260});
    inn([{transform:`translateX(${-dir*26}%)`,opacity:0},{transform:'none',opacity:1}], 440, SPATIAL);
  } else if (mode==='tab'){
    out({k:[{opacity:1},{opacity:0}], d:90});
    inn([{opacity:0,transform:'scale(.95)'},{opacity:1,transform:'none'}], 300, EFFECT, 70);
  } else if (mode==='container'){
    out({k:[{opacity:1},{opacity:0,transform:'scale(.96)'}], d:220});
    inn([{clipPath:'inset(70% 10% 8% 10% round 32px)',opacity:.4},{clipPath:'inset(0 0 0 0 round 0px)',opacity:1}], 520, SPATIAL);
  } else if (mode==='close'){
    oldEl.style.zIndex=3; nw.style.zIndex=1;
    out({k:[{clipPath:'inset(0 0 0 0 round 0px)',opacity:1},{clipPath:'inset(70% 10% 8% 10% round 32px)',opacity:0}], d:380, e:SPATIAL});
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
  const old = $('app').querySelector('.scroll'), keep = old && render.last===S.screen ? old.scrollTop : 0;
  const oldDsc = $('dsc'), keepX = oldDsc && render.last===S.screen ? oldDsc.scrollLeft : null;
  const fn = SCREENS[S.screen]; $('app').innerHTML = fn ? fn() : '';
  if (keep){ const sc=$('app').querySelector('.scroll'); if (sc) sc.scrollTop = keep; }
  if (keepX!=null){ const nd=$('dsc'); if (nd) nd.scrollLeft = keepX; }
  render.last = S.screen;
  const main = TABS.some(x=>x[0]===S.screen);
  d.classList.toggle('has-nav', main);
  $('nav').classList.toggle('hide', !main);
  $('nav').innerHTML = TABS.map(([k,i,txt])=>`<button class="${S.screen===k?'on':''}" onclick="go('${k}')" aria-current="${S.screen===k}"><span class="pill">${ic(i)}</span>${t(txt)}</button>`).join('');
  bindAfter();
}
let AFTER = []; const after = fn => AFTER.push(fn);
function bindAfter(){ const a=AFTER; AFTER=[]; a.forEach(f=>f()); }
const topbar = (title, {backBtn=true, actions='', large=false}={}) =>
  `<div class="bar${large?' large':''}">${backBtn?`<button class="ib" onclick="back()" aria-label="חזרה">${ic('arrow_forward')}</button>`:''}<h1>${title}</h1>${large?'<span class="grow"></span>':''}${actions}</div>`;
const settingsBtn = `<button class="ib" onclick="go('settings')" aria-label="${t('T-055')}">${ic('settings')}</button>`;

/* ===== 3.2 קטלוג ===== */
function catalogBodyHTML(){
  const v = S.view.catalog || 'normal';
  const q = S.sel.search.trim().replace(/["״׳']/g,'');
  const norm = s => s.replace(/["״׳']/g,'');
  if (v==='loading') return '<div class="skel box" style="height:64px"></div>'.repeat(6);
  const vis = CATALOG.filter(c=>!c.hidden && (!q || norm(c.name).includes(q) || norm(c.cat).includes(q)));
  if (!vis.length) return `<div class="empty"><div class="art">${shape(6,.12,'var(--pc)')}${ic('search_off')}</div><p class="bl">${t('T-015')}</p><button class="btn tonal" style="margin-top:6px" onclick="openNewTrack()">${ic('add')}${t('T-016')}</button></div>`;
  return CATS.map((cat,ci)=>{
    const items = vis.filter(c=>c.ci===ci); if (!items.length) return '';
    const open = q || S.sel.openCat===ci;
    const addedInCat = items.filter(c=>findTrack(c.id)?.status==='active').length;
    return `<div class="list" style="margin-bottom:10px">
      <button class="li" onclick="S.sel.openCat=${open&&!q?'null':ci};render()" aria-expanded="${!!open}">
        <span class="lead cat-${ci}">${ic(CAT_IC[ci])}</span>
        <span class="txt"><b>${cat}</b><span>${fmt(items.length)}${addedInCat?' · '+fmt(addedInCat)+' '+t('T-060'):''}</span></span>
        ${ic(open?'expand_less':'expand_more')}
      </button>
      ${open ? items.map(c=>{ const mine=findTrack(c.id), on=mine?.status==='active';
        return `<div class="li cat-sub"><span class="txt"><b>${c.name}</b><span>${c.unit?c.unit:t('P-021')}</span></span>
          ${on?`<span class="badge p">${ic('check')}${t('T-060')}</span>`:`<button class="btn sm tonal" onclick="addTrack('${c.id}')">${ic('add')}${t('T-061')}</button>`}</div>`; }).join('') : ''}
    </div>`;
  }).join('');
}
function sCatalog(){
  const active = S.tracks.filter(x=>x.status==='active').length;
  after(()=>{
    const qi=$('q'), list=$('catlist'), clr=$('qclear');
    if (!qi || !list) return;
    qi.oninput = () => {
      S.sel.search = qi.value;
      list.innerHTML = catalogBodyHTML();
      if (clr) clr.style.display = qi.value ? '' : 'none';
    };
  });
  return `<section class="screen">${topbar(t('T-013'),{backBtn:S.onboarded})}
    <div class="scroll" style="padding-bottom:116px">
      <label class="search">${ic('search')}<input id="q" placeholder="${t('T-014')}" value="${esc(S.sel.search)}" aria-label="${t('T-014')}"><button class="ib" id="qclear" style="${S.sel.search?'':'display:none'}" onclick="S.sel.search='';render()" aria-label="${t('P-004')}">${ic('close')}</button></label>
      ${!S.online?`<div class="badge" style="margin-bottom:10px">${ic('cloud_off')}${t('T-005')}</div>`:''}
      <button class="btn tonal w" style="margin-bottom:12px" onclick="openNewTrack()">${ic('add')}${t('T-016')}</button>
      <div id="catlist">${catalogBodyHTML()}</div>
    </div>
    <div class="cat-foot"><p class="help" id="cathelp" style="text-align:center;margin:0 0 8px;${active?'display:none':''}">${t('A-039')}</p><button class="btn w" id="catdone" ${active?'':'disabled'} onclick="S.onboarded=true;go('today')">${t('T-017',{N:active})}</button></div>
  </section>`;
}
function addTrack(cid){
  if (S.saveResult==='fail'){ snack(t('T-004'),'err'); return; }
  const ex = findTrack(cid);
  if (ex) ex.status='active'; else { const c=CATALOG.find(x=>x.id===cid); S.tracks.push({...c, status:'active', goal:null, freq:'daily', remind:null}); }
  if (S.screen==='catalog' && $('catlist')){
    $('catlist').innerHTML = catalogBodyHTML();
    const active = S.tracks.filter(x=>x.status==='active').length;
    const btn=$('catdone'), h=$('cathelp');
    if (btn){ btn.disabled = !active; btn.textContent = t('T-017',{N:active}); }
    if (h) h.style.display = active ? 'none' : '';
    if (typeof saveState==='function') saveState();
    return;
  }
  render();
}

/* הוספה מעופפת לא-חוסמת: מעדכנת מיד (תומכת בלחיצות מהירות רצופות) ולא מקפיצה את הגלילה */
function flyFromRect(a, label){
  const dev=$('device'), sc=document.querySelector('#app .scroll'), tg=document.querySelector('#app .hring');
  if (!a || !dev || RM.matches) return;
  const s = dev.getBoundingClientRect().width / dev.offsetWidth, dr = dev.getBoundingClientRect();
  const top = sc ? sc.getBoundingClientRect().top : dr.top;
  const b = tg && tg.getBoundingClientRect().bottom > top + 20 ? tg.getBoundingClientRect() : null;
  const x0=(a.left+a.width/2-dr.left)/s, y0=(a.top+a.height/2-dr.top)/s;
  const x1=b ? (b.left+b.width/2-dr.left)/s : dr.width/(2*s);
  const y1=b ? (b.top+b.height/2-dr.top)/s : Math.max(24, (top-dr.top)/s + 12);
  const dx=x1-x0, dy=y1-y0;
  const el=document.createElement('div'); el.className='token'; el.style.left=x0+'px'; el.style.top=y0+'px';
  el.innerHTML = shape(9,.09,'var(--t)') + `<span>${iso(label)}</span>`; dev.appendChild(el);
  el.animate([
    {transform:'translate(-50%,-50%) scale(.55) rotate(0)',opacity:0},
    {transform:'translate(-50%,-50%) scale(1.12) rotate(18deg)',opacity:1,offset:.14},
    {transform:`translate(calc(-50% + ${dx*.45+30}px),calc(-50% + ${dy*.55-42}px)) scale(1.12) rotate(105deg)`,opacity:1,offset:.56},
    {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.3) rotate(210deg)`,opacity:0}
  ],{duration:560,easing:'cubic-bezier(.45,.05,.3,1)',fill:'forwards'}).finished.then(()=>el.remove()).catch(()=>el.remove());
}
function bindCards(){
  document.querySelectorAll('[data-open]').forEach(el=>el.onclick=()=>openQty(findTrack(el.dataset.open), tk()));
  document.querySelectorAll('[data-plus]').forEach(el=>el.onclick=()=>{ const tr=findTrack(el.dataset.plus), q=(E(tr.id,tk())?.q||0)+tr.step;
    if (q>RULES.maxQty) return snack(t('T-029',{N:RULES.maxQty.toLocaleString('he-IL'),'יחידה':tr.unit}),'err');
    const r = el.getBoundingClientRect();
    if (record(tr,tk(),q)) flyFromRect(r, '+'+tr.step); });
  document.querySelectorAll('[data-tap]').forEach(el=>el.onclick=()=>{ const tr=findTrack(el.dataset.tap), q=E(tr.id,tk())?.q||0;
    if (q) return record(tr,tk(),0);
    const r = el.getBoundingClientRect();
    if (record(tr,tk(),1)) flyFromRect(r, '+1'); });
  document.querySelectorAll('[data-tap-row]').forEach(el=>el.onclick=()=>{ const btn=el.closest('.tl2')?.querySelector('[data-tap]'); if (btn) btn.click(); });
}

/* ===== 3.4 דיווח כמות ===== */
function openQty(tr, k, preset, opts={}){
  const cur = E(tr.id,k)?.q;
  const start = preset ?? (cur ?? tr.step);
  const steps = tr.step === 1 ? [1, 2, 5, 10] : [tr.step, tr.step*2, tr.step*5];
  openSheet(`<div class="qty-head">
      <span class="qty-pill">${esc(tr.name)} · ${hdate(parse(k))}</span>
      <h3 class="tl">${t('T-026',{'יחידה':esc(tr.unit)})}</h3>
    </div>
    <div class="qty">
      <button class="ib" id="qm" aria-label="−">${ic('remove')}</button>
      <input id="qi" inputmode="numeric" enterkeyhint="done" value="${esc(start)}" aria-label="${esc(tr.unit)}">
      <button class="ib" id="qp" aria-label="${t('T-027',{N:tr.step})}">${ic('add')}</button>
    </div>
    <div class="qpresets">${steps.map(s=>`<button type="button" data-qadd="${s}">${iso(t('T-027',{N:s}))}</button>`).join('')}</div>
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
    if (tr.custom) pv.innerHTML = ic('info') + '<span>' + t('T-039') + '</span>';
    else if (!r.err){ const c=creditsFor(tr,r.n,k); pv.innerHTML = ic('stars',1)+'<span>'+(c===1?t('T-021s'):t('T-021',{N:fmt(c)})) + (r.n*(tr.unitValue??RULES.unitValue)>RULES.dailyCap?' · '+iso('max'):'')+'</span>'; }
    else pv.innerHTML='';
  };
  const bump = d => { const r=validQty(inp.value); const n=Math.max(0,(r.n??0)+d); inp.value = Math.min(n,RULES.maxQty); upd(); };
  $('qm').onclick=()=>bump(-tr.step);
  $('qp').onclick=()=>bump(tr.step);
  document.querySelectorAll('#sheet [data-qadd]').forEach(b=>b.onclick=()=>bump(+b.dataset.qadd));
  inp.onfocus = () => setTimeout(()=>inp.select(), 0);
  inp.onkeydown = e => { if (e.key==='Enter'){ e.preventDefault(); sv.click(); } };
  inp.oninput = upd; upd();
  sv.onclick = () => { const r=validQty(inp.value.trim()); if (r.err) return;
    const prev = E(tr.id,k)?.q||0, src = document.querySelector(`.amt[data-open="${tr.id}"]`) || document.querySelector(`.tl2 [data-open="${tr.id}"]`);
    const rect = src ? src.getBoundingClientRect() : null;
    if (record(tr,k,r.n,opts)){ closeSheet(); if (S.screen==='today' && k===tk() && r.n>prev && rect) flyFromRect(rect, '+'+(r.n-prev)); } };
}

/* ===== 3.5 יומן ===== */
function sJournal(){
  const k = S.sel.date, d = parse(k), editable = inWindow(k);
  const strip = Array.from({length:RULES.windowDays+1},(_,i)=>addD(TODAY,-(RULES.windowDays-i)));
  const rows = S.tracks.filter(x=> E(x.id,k) || (editable && x.status==='active'));
  const dayTotal = adds(null, k, k);
  const W = ['א','ב','ג','ד','ה','ו','ש'];
  const todayK = tk();
  return `<section class="screen">${topbar(t('T-031'),{actions:`<button class="ib tonal" onclick="pickDate()" aria-label="${t('P-045')}">${ic('calendar_month')}</button>`})}
    <div class="scroll">
      <div class="dscroll" id="dsc">${strip.slice().reverse().map(x=>{ const kk=key(x), has=Object.keys(S.entries).some(id=>id.endsWith('|'+kk)), on=kk===k;
        return `<button class="dc ${on?'on':''}" aria-pressed="${on}" onclick="S.sel.date='${kk}';render()">${on?shape(9,.06,'var(--p)'):''}<small>${kk===todayK?t('P-116'):W[x.getDay()]}</small><b>${gem(hparts(x).day)}</b><i style="${has?'':'background:none'}"></i></button>`; }).join('')}</div>
      <div class="jhead">
        <div class="col"><span class="hl">${hdate(d,true)}</span><span class="lab">${HW.format(d)} · ${iso(GF.format(d))}</span></div>
        ${!editable?`<div class="col" style="align-items:flex-end;gap:6px"><span class="badge">${ic('visibility')}${t('T-032')}</span><button class="btn sm" style="height:32px;padding:0 12px;font-size:13px" onclick="S.sel.date=tk();render()">${t('P-116')}</button></div>`
          :dayTotal?`<span class="badge p">${fmt(dayTotal)} ${t('P-061')}</span>`:''}
      </div>
      ${rows.length?`<div class="list">${rows.map(tr=>{ const e=E(tr.id,k), q=e?.q||0;
        const trail = !editable ? `<span class="trail">${tr.unit?fmt(q)+' '+esc(tr.unit):ic('check')}</span>`
          : tr.unit ? `<button class="btn sm ${q?'tert':'tonal'}" onclick="openQty(findTrack('${tr.id}'),'${k}')">${fmt(q)} ${esc(tr.unit)}</button>`
          : `<button class="jck ${q?'on':''}" aria-pressed="${!!q}" aria-label="${esc(tr.name)}" onclick="record(findTrack('${tr.id}'),'${k}',${q?0:1})">${ic('check')}</button>`;
        return `<div class="li"><span class="lead ${catCls(tr)}">${ic(tr.custom?'person':CAT_IC[tr.ci]||'star')}</span><span class="txt"><b>${esc(tr.name)}</b><span>${esc(tr.cat)}${e?.pend?' · '+t('T-005'):''}</span></span>${trail}</div>`; }).join('')}</div>`
      :`<div class="empty"><div class="art">${shape(7,.1,'var(--pc)')}${ic('event_note')}</div><p class="bm">${t('T-002')}</p></div>`}
    </div></section>`;
}
function pickDate(){
  openSheet(`<h3 class="tl" style="margin-bottom:8px">${t('P-045')}</h3>
    <div class="field"><label>${t('P-045')}</label><input type="date" id="pd" max="${tk()}" value="${S.sel.date}"></div>
    <button class="btn w" style="margin-top:14px" id="pdok">${t('T-059')}</button>`);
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
