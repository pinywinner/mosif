
/* ===== 3.7 המסלולים שלי ===== */
const ST = {active:'P-013', paused:'P-014', archived:'T-062'};
const FREQ = {daily:'P-047', weekly:'P-048', monthly:'P-056', days:'P-057', occasional:'P-049'};
TEXTS['P-056']={n:'חודשית'}; TEXTS['P-057']={n:'ימים נבחרים'};
function sTracks(){
  const list = S.tracks.filter(x=>x.status===S.sel.tstatus);
  const emptyIco = S.sel.tstatus==='paused' ? 'pause_circle' : S.sel.tstatus==='archived' ? 'inventory_2' : 'checklist';
  return `<section class="screen">${topbar(t('T-036'),{backBtn:false,large:true,actions:settingsBtn})}
    <div class="scroll" style="padding-bottom:176px">
      <div class="fchips">${Object.entries(ST).map(([k,l])=>`<button class="chip" aria-pressed="${S.sel.tstatus===k}" onclick="S.sel.tstatus='${k}';render()">${S.sel.tstatus===k?ic('check'):''}${t(l)} · ${fmt(S.tracks.filter(x=>x.status===k).length)}</button>`).join('')}</div>
      ${!list.length ? `<div class="empty"><div class="art">${shape(8,.1,'var(--pc)')}${ic(emptyIco)}</div><p class="bl">${!S.tracks.length?t('T-019'):t('P-046')}</p>${!S.tracks.length?`<button class="btn" onclick="go('catalog')">${ic('add')}${t('T-013')}</button>`:''}</div>`
        : `<div class="list">${list.map(tr=>{
            const tot = tr.unit?trackTotal(tr.id):trackEvents(tr.id);
            const goalSub = tr.goal ? ` · ${ofGoal(tot, tr.goal)}` : '';
            return `<button class="li" onclick="trackMenu('${tr.id}')">
              <span class="lead ${catCls(tr)}">${ic(tr.custom?'person':CAT_IC[tr.ci]||'star')}</span>
              <span class="txt"><b>${esc(tr.name)}</b><span>${esc(tr.cat)} · ${t(FREQ[tr.freq]||'P-047')}${goalSub}</span></span>
              <span class="trail">${num(tot)} ${esc(unitOf(tr))}</span>
            </button>`;
          }).join('')}</div>`}
    </div>
    <button class="fab" onclick="go('catalog')">${ic('add')}${t('T-013')}</button></section>`;
}
function trackMenu(id){
  const tr=findTrack(id);
  const acts = [['edit','P-018',()=>openNewTrack(id)]];
  if (tr.status!=='active') acts.push(['play_arrow','P-016',()=>setStatus(id,'active')]);
  if (tr.status==='active') acts.push(['pause','P-015',()=>setStatus(id,'paused')]);
  if (tr.status!=='archived') acts.push(['inventory_2','P-017',()=>setStatus(id,'archived')]);
  openSheet(`<h3 class="tl" style="margin-bottom:12px">${esc(tr.name)}</h3><div class="list">${acts.map((a,i)=>`<button class="li" data-a="${i}"><span class="lead">${ic(a[0])}</span><span class="txt"><b>${t(a[1])}</b></span>${ic('chevron_left')}</button>`).join('')}</div>`);
  document.querySelectorAll('#sheet [data-a]').forEach(b=>b.onclick=()=>acts[b.dataset.a][2]());
}
function setStatus(id,st){
  closeSheet();
  if (S.saveResult==='fail'){ snack(t('T-004'),'err'); return; }
  findTrack(id).status=st; snack(t('T-037')); render();
}

/* ===== 3.8 מסלול אישי חדש / עריכה ===== */
function openNewTrack(id){ S.edit = id ? {...findTrack(id)} : {id:null,name:'',cat:t('P-050'),unit:'',step:1,isQty:false,freq:'occasional',remind:'',goal:'',custom:true}; if (id) S.edit.isQty=!!S.edit.unit; go('newtrack'); }
function trackPreviewHTML(f){
  const nm = f.name.trim() || t('T-064');
  const u = f.isQty ? (String(f.unit||'').trim() || t('P-023')) : t('P-100');
  const stp = Math.max(1, +f.step || 1);
  const ci = CATS.indexOf(f.cat);
  const ico = f.custom && ci<0 ? 'person' : (CAT_IC[ci] || 'star');
  const cc = ci>=0 ? 'cat-'+ci : 'cat-u';
  return `<div class="tl2" style="pointer-events:none"><span class="lead ${cc}">${ic(ico)}</span>
    <span class="tx"><b>${esc(nm)}</b><span>${t('P-115',{N:'0','יחידה':esc(u)})}</span></span>
    ${f.isQty ? `<span class="amt">0<small>${t('P-116')}</small></span><span class="pl">${ic('add')}${iso(stp)}</span>` : `<span class="ck">${ic('check')}</span>`}
  </div>`;
}
function sNewTrack(){
  const f = S.edit || {}; const isEdit = !!f.id;
  const locked = isEdit;
  const nameLocked = isEdit && !f.custom;
  after(()=>{
    const nm=$('nf'), gl=$('gf'), sv=$('nsave'), cf=$('cf'), pv=$('tprev');
    const chk = () => {
      f.name = nm.value; f.goal = gl.value; f.cat = cf.value;
      f.unit = $('uf')?.value ?? f.unit; f.step = +($('sf')?.value || 1);
      const goalBad = f.goal!=='' && !(Number.isInteger(+f.goal) && +f.goal>0);
      $('gh').textContent = goalBad ? t('T-028') : ''; $('gwrap').classList.toggle('err', goalBad);
      $('nc').textContent = `${f.name.length}/${RULES.nameMax}`;
      sv.disabled = !f.name.trim() || goalBad || (f.isQty && !String(f.unit).trim());
      if (pv) pv.innerHTML = trackPreviewHTML(f);
    };
    nm.oninput=chk; gl.oninput=chk; cf.onchange=chk;
    if($('uf')) $('uf').oninput=chk; if($('sf')) $('sf').oninput=chk;
    chk();
    sv.onclick = () => {
      if (S.saveResult==='fail'){ snack(t('T-004'),'err'); return; }
      const data = {name:f.name.trim(), cat:$('cf').value, freq:$('ff').value, remind:f.remind||null, goal:f.goal?+f.goal:null};
      if (isEdit) Object.assign(findTrack(f.id), nameLocked?{...data,name:findTrack(f.id).name}:data);
      else S.tracks.push({id:'u'+Date.now(), ...data, ci:-1, unit:f.isQty?f.unit.trim():null, step:f.isQty?Math.max(1,f.step):1, custom:true, status:'active'});
      S.onboarded = true; snack(t('T-003')); S.prev=[]; go(isEdit?'tracks':'today', false);
    };
  });
  return `<section class="screen">${topbar(isEdit?t('P-018'):t('T-038'))}
    <div class="scroll">
      <div class="tprev"><div id="tprev">${trackPreviewHTML(f)}</div></div>
      <div class="field"><label>${t('P-019')}</label><input id="nf" maxlength="${RULES.nameMax}" value="${esc(f.name)}" ${nameLocked?'disabled':''}></div><p class="help" id="nc" style="text-align:end"></p>
      <div class="field sel"><label>${t('P-020')}</label><select id="cf">${[t('P-050'),...CATS].map(c=>`<option ${c===f.cat?'selected':''}>${c}</option>`).join('')}</select></div>
      <p class="sect">${t('P-023')}</p>
      <div class="bgroup" role="group">${[[false,'P-021','touch_app'],[true,'P-022','add_circle']].map(([v,l,i])=>`<button aria-pressed="${!!f.isQty===v}" ${locked?'disabled':''} onclick="S.edit.isQty=${v};render()">${ic(i)}${t(l)}</button>`).join('')}</div>
      ${f.isQty?`<div class="row"><div class="field" style="flex:2"><label>${t('P-023')}</label><input id="uf" maxlength="${RULES.unitMax}" value="${esc(f.unit||'')}" ${locked?'disabled':''}></div>
        <div class="field" style="flex:1"><label>${t('P-024')}</label><input id="sf" inputmode="numeric" value="${esc(f.step||1)}" ${locked?'disabled':''}></div></div><p class="help">${t('T-040')}</p>`:''}
      <div class="field sel"><label>${t('P-025')}</label><select id="ff">${Object.entries(FREQ).map(([k,l])=>`<option value="${k}" ${f.freq===k?'selected':''}>${t(l)}</option>`).join('')}</select></div>
      <div class="field" id="gwrap"><label>${t('P-026')}</label><input id="gf" inputmode="numeric" value="${esc(f.goal??'')}"></div><p class="help err" id="gh"></p>
      ${f.custom?`<div class="card sc row" style="margin-top:8px">${ic('info')}<span class="bm" style="color:inherit">${t('T-039')}</span></div>`:''}
      <button class="btn w" id="nsave" style="margin-top:12px">${t('T-059')}</button>
    </div></section>`;
}

/* ===== 3.9 קרדיטים וחנות פרסים ===== */
function prizeState(p){
  const usedThisMonth = S.redeemed.filter(r=>r.pid===p.id && hmonthKey(parse(r.k))===hmonthKey(TODAY)).length;
  if (p.stock<=0) return 'out';
  if (usedThisMonth>=RULES.monthlyRedeem) return 'limit';
  if (available()<p.price) return 'short';
  return 'ok';
}
function sCredits(){
  const v = S.view.credits || 'normal';
  const bal = balance(), av = available(), b = activeBonus();
  const ps = [...livePrizes()].sort((a,b2)=>{ const o={ok:0,short:1,limit:2,out:3}; return o[prizeState(a)]-o[prizeState(b2)] || a.price-b2.price; });
  const card = p => { const st=prizeState(p);
    if (st==='out') return `<div class="pz2 out"><span class="pic" style="background:var(--sfh);color:var(--onv)">${ic(p.ic)}</span><span class="info"><b>${esc(p.name)}</b><span class="s">${esc(SPONSORS[p.sp])}</span><span class="s">${t('T-047')}</span></span></div>`;
    const pic = `<span class="pic" style="background:var(--${p.tone});color:var(--on${p.tone})">${ic(p.ic,1)}</span>`;
    if (st==='ok') return `<div class="pz2">${pic}<span class="info"><b>${esc(p.name)}</b><span class="s">${esc(SPONSORS[p.sp])}</span><span class="row" style="justify-content:space-between"><span class="badge t">${ic('stars',1)}${fmt(p.price)}</span><button class="btn sm" onclick="redeemStart('${p.id}')">${t('P-005')}</button></span></span></div>`;
    if (st==='limit') return `<div class="pz2">${pic}<span class="info"><b>${esc(p.name)}</b><span class="s">${esc(SPONSORS[p.sp])} · ${fmt(p.price)}</span><span class="go" style="color:var(--onv)">${t('T-050')}</span></span></div>`;
    return `<div class="pz2">${pic}<span class="info"><b>${esc(p.name)}</b><span class="s">${esc(SPONSORS[p.sp])} · ${fmt(p.price)}</span>${wavy(Math.max(av,0)/p.price*100).replace(/var\(--p\)/g,'var(--t)').replace('var(--sc)','var(--tc)')}<span class="go">${t('T-044',{N:fmt(p.price-Math.max(av,0))})}</span></span></div>`; };
  const shop = v==='loading' ? '<div class="skel box" style="height:100px"></div>'.repeat(3)
    : !livePrizes().length ? '' : ps.map(card).join('');
  const recent = S.ledger.slice().reverse().slice(0,5);
  const lab = {report:'P-075', correction:'P-018', redeem:'P-005', refund:'T-051', admin:'P-003'};
  return `<section class="screen">${topbar(t('T-041'),{backBtn:true,large:true,actions:`<button class="ib" onclick="ledgerSheet()" aria-label="${t('P-027')}">${ic('history')}</button>`+settingsBtn})}
    <div class="scroll">
      <div class="balance">${shape(12,.06,'currentColor')}<div class="lab" style="color:inherit;opacity:.88">${t('T-042',{N:''}).trim()}</div>
        <div class="disp" style="${bal<0?'opacity:.85':''}">${num(av)}</div>
        ${pendingCount()?`<span class="badge" style="margin-top:8px">${ic('cloud_upload')}${t('T-005')} · ${iso('+'+(bal-av))}</span>`:''}
        ${bal<0?`<p class="bm" style="color:inherit;margin-top:6px">${t('T-049')}</p>`:''}</div>
      ${b?`<div class="bonus"><div class="star">${shape(8,.16,'var(--t)')}</div><div class="tm">${t('T-025',{N:fmt(b.mult),'תאריך':hdate(parse(b.to)),'נותן חסות':SPONSORS[b.sp]})}</div></div>`:''}
      ${livePrizes().length || v==='loading' ? `<p class="sect">${t('T-043')}</p>${shop}` : ''}
      ${recent.length?`<div class="lhead" style="margin-top:14px"><span>${t('P-027')}</span>${S.ledger.length>5?`<button class="btn txt sm" onclick="ledgerSheet()">${t('P-007')}${ic('chevron_left')}</button>`:''}</div>
        <div class="list">${recent.map(l=>`<div class="li"><span class="lead ${l.amt<0?'t':''}">${ic(l.amt<0?'redeem':'stars',1)}</span>
          <span class="txt"><b>${esc(l.ref)}</b><span>${hdate(parse(l.k))} · ${t(lab[l.src])}${l.pend?' · '+t('T-005'):''}</span></span>
          <span class="trail" style="color:${l.amt<0?'var(--t)':'var(--p)'}">${iso((l.amt>0?'+':'')+l.amt)}</span></div>`).join('')}</div>`:''}
      ${S.redeemed.length?`<p class="sect">${t('P-028')}</p><div class="list">${S.redeemed.slice().reverse().map(r=>{ const p=S.prizes.find(x=>x.id===r.pid)||PRIZES0().find(x=>x.id===r.pid);
        return `<div class="li"><span class="lead t">${ic(p.ic,1)}</span><span class="txt"><b>${esc(p.name)}</b><span dir="ltr" style="text-align:end">${esc(r.code)}</span></span><button class="btn sm txt" onclick="copyCode('${r.code}')">${t('P-029')}</button></div>`; }).join('')}</div>`:''}
    </div></section>`;
}
function ledgerSheet(){
  const L = S.ledger.slice().reverse().slice(0,40);
  const lab = {report:'P-075', correction:'P-018', redeem:'P-005', refund:'T-051', admin:'P-003'};
  openSheet(`<h3 class="tl" style="margin-bottom:12px">${t('P-027')}</h3><div class="list">${L.map(l=>`<div class="li"><span class="lead ${l.amt<0?'t':''}">${ic(l.amt<0?'redeem':'stars',1)}</span>
    <span class="txt"><b>${esc(l.ref)}</b><span>${hdate(parse(l.k))} · ${t(lab[l.src])}${l.pend?' · '+t('T-005'):''}</span></span><span class="trail" style="color:${l.amt<0?'var(--t)':'var(--p)'}">${iso((l.amt>0?'+':'')+l.amt)}</span></div>`).join('')}</div>`);
}
function copyCode(c){ try{ navigator.clipboard.writeText(c).then(()=>snack(t('P-030')),()=>snack(t('P-030'))); }catch(e){ snack(t('P-030')); } }
function redeemStart(pid){
  const p = S.prizes.find(x=>x.id===pid), st = prizeState(p);
  if (st!=='ok') return;
  if (!S.account) return dialog('person_add', t('T-048'), '', [[t('P-004'),closeSheet],[t('T-057'),()=>{closeSheet(); go('settings'); setTimeout(signup,250);},'']]);
  if (!S.online) return snack(t('T-005'),'err');
  dialog('redeem', t('T-045',{'פרס':esc(p.name),N:fmt(p.price)}), esc(SPONSORS[p.sp]), [[t('P-004'),closeSheet],[t('P-005'),()=>redeemGo(p),'']]);
}
function redeemGo(p){
  const b = document.querySelector('#dialog .acts button:last-child'); b.disabled=true; b.innerHTML='<span class="loader" style="width:18px;height:18px;margin:0"></span>';
  setTimeout(()=>{
    closeSheet();
    if (S.raceSoldOut){ p.stock=0; S.raceSoldOut=false; snack(t('T-047'),'err'); render(); renderPanel(); return; }
    if (S.saveResult==='fail'){ snack(t('T-004'),'err'); return; }
    S.ledger.push({k:tk(),src:'redeem',amt:-p.price,ref:p.name}); p.stock--;
    if (S.deliveryFail){ S.ledger.push({k:tk(),src:'refund',amt:p.price,ref:p.name}); p.stock++; snack(t('T-051'),'err'); render(); return; }
    const code = 'MOSIF-'+Math.random().toString(36).slice(2,6).toUpperCase()+'-'+String(1000+Math.floor(Math.random()*9000));
    S.redeemed.push({pid:p.id,k:tk(),code}); render();
    openSheet(`<div style="width:110px;height:110px;margin:4px auto 6px;position:relative;display:grid;place-items:center">${shape(9,.08,'var(--t)')}<span style="position:absolute;color:var(--ont)">${ic(p.ic,1).replace('class="ms f"','class="ms f" style="font-size:44px"')}</span></div>
      <h3 class="hl" style="text-align:center">${t('T-046')}</h3><p class="bm" style="text-align:center;margin-top:4px">${esc(p.name)} · ${esc(SPONSORS[p.sp])}</p>
      <div class="code">${esc(code)}</div><button class="btn w" onclick="copyCode('${code}')">${ic('content_copy')}${t('P-029')}</button>`);
  }, 1100);
}

/* ===== 3.10 ריקאפ ===== */
function recapMonths(){
  const set = new Set([hmonthKey(TODAY)]);
  Object.keys(S.entries).forEach(id=>set.add(hmonthKey(parse(id.split('|')[1]))));
  return [...set].map(mk=>{ let d=null; for (const id of Object.keys(S.entries)){ const dd=parse(id.split('|')[1]); if (hmonthKey(dd)===mk && (!d||dd<d)) d=dd; } return {mk, d:d||TODAY}; })
    .sort((a,b)=>b.d-a.d);
}
function slideBy(d){ const n=document.querySelectorAll('.slide').length, nx=Math.max(0,Math.min(n-1,S.sel.slide+d)); if (nx===S.sel.slide) return; S.sel.slide=nx; render();
  const s=document.querySelector('.slide.on'); if (s && !RM.matches){ s.animate([{transform:`translateX(${d>0?-24:24}%) scale(.94)`,opacity:0},{transform:'none',opacity:1}],{duration:500,easing:SPATIAL}); const b=s.querySelector('.big'); if(b) countUp(b); } }
function countUp(el){ const bd=el.querySelector('bdi'); if(!bd) return; const target=Number(bd.textContent.replace(/[^0-9.-]/g,'')); if(!Number.isFinite(target)||target<2||/[A-Za-z]/.test(bd.textContent)) return;
  const t0=performance.now(), D=700; const step=now=>{ const k=Math.min(1,(now-t0)/D), e=1-Math.pow(1-k,3); bd.textContent=Math.round(target*e).toLocaleString('he-IL'); if(k<1) requestAnimationFrame(step); }; requestAnimationFrame(step); }

/* ===== 3.11 הגדרות וחשבון (פרוטוטייפ) ===== */
function sSettings(){
  const sw = (k,l) => `<div class="li"><span class="txt"><b>${t(l)}</b></span><button class="sw" role="switch" aria-checked="${!!S[k]}" onclick="S['${k}']=!S['${k}'];render()" aria-label="${t(l)}"><i></i></button></div>`;
  return `<section class="screen">${topbar(t('T-055'))}
    <div class="scroll">
      ${S.account ? `<div class="card pc row"><div style="width:56px;height:56px;position:relative;display:grid;place-items:center;flex:none">${shape(9,.07,'var(--p)')}<span style="position:absolute;color:var(--onp);font-weight:600;font-size:22px">פ</span></div>
          <div class="col" style="flex:1"><b class="tm">פיני ו.</b><span class="bm" style="color:inherit" dir="ltr">piny@example.com</span><span class="lab" style="color:inherit">${pendingCount()?t('T-005'):t('P-051')+' · '+iso('09:40')}</span></div>
          <button class="btn sm txt" onclick="S.account=false;snack(t('T-003'));render()">${t('P-052')}</button></div>`
        : `<div class="card pc"><p class="tm" style="margin-bottom:10px">${t('T-048')}</p><button class="btn w" onclick="signup()">${ic('person_add')}${t('T-057')}</button></div>`}
      <div class="list">
        <div class="li"><span class="lead">${ic('translate')}</span><span class="txt"><b>${t('P-031')}</b></span><div class="bgroup" style="margin:0;width:170px"><button aria-pressed="true">עברית</button><button aria-pressed="false" onclick="snack(t('P-058'))">English</button></div></div>
        <div class="li"><span class="lead">${ic('location_city')}</span><span class="txt"><b>${t('P-032')}</b></span><select style="height:40px;border-radius:12px;border:1px solid var(--ol);background:transparent;padding:0 10px">${['בית שמש','ירושלים','בני ברק','צפת','כפר חב״ד','ניו יורק'].map(c=>`<option>${c}</option>`).join('')}</select></div>
      </div>
      <div class="list">${sw('remind','P-033')}${sw('bonusNotif','P-034')}${sw('lock','P-035')}</div>
      <div class="list">
        <button class="li" onclick="exportData('csv')"><span class="lead">${ic('table')}</span><span class="txt"><b>${t('P-036')}</b></span></button>
        <button class="li" onclick="exportData('pdf')"><span class="lead">${ic('picture_as_pdf')}</span><span class="txt"><b>${t('P-037')}</b></span></button>
        <button class="li" onclick="wipeAsk()" style="color:var(--e)"><span class="lead" style="background:var(--ec);color:var(--onec)">${ic('delete')}</span><span class="txt"><b>${t('P-038')}</b></span></button>
      </div>
    </div></section>`;
}
TEXTS['P-058']={n:'תרגום לאנגלית עוד לא אושר'}; TEXTS['P-059']={n:'מעשים'};
function signup(){
  openSheet(`<h3 class="tl" style="margin-bottom:12px">${t('T-057')}</h3>
    <button class="btn tonal w" id="g1">${ic('account_circle')}${t('P-039')}</button>
    <p class="lab" style="text-align:center;margin:12px 0 2px">${t('P-040')}</p>
    <div class="field"><label>Email</label><input id="em" type="email" dir="ltr"></div>
    <div class="field"><label>••••</label><input id="pw" type="password" dir="ltr"></div>
    <button class="btn w" id="g2" style="margin-top:10px">${t('T-057')}</button>`);
  const done = () => { if (S.saveResult==='fail'){ snack(t('T-004'),'err'); return; } S.account=true; closeSheet(); snack(t('T-003')); render(); };
  $('g1').onclick=done; $('g2').onclick=()=>{ if ($('em').value.includes('@') && $('pw').value.length>=6) done(); else $('em').focus(); };
}
function exportData(kind){
  if (S.saveResult==='fail') return snack(t('T-004'),'err');
  const b = event.currentTarget; b.querySelector('.lead').innerHTML='<span class="loader" style="width:20px;height:20px;margin:0;background:var(--onsc)"></span>';
  setTimeout(()=>{ snack(t('T-003')); render(); }, 900);
}
function wipeAsk(){
  dialog('delete_forever', t('A-037'), t('T-056')+' '+t('A-038'), [[t('P-004'),closeSheet,'txt'],[t('A-010'),()=>{ closeSheet(); backupNow(); },'txt'],[t('P-038'),()=>{ closeSheet(); if (S.saveResult==='fail') return snack(t('T-004'),'err');
    Object.assign(S,{tracks:[],entries:{},ledger:[],redeemed:[],account:false,onboarded:false}); S.prev=[]; go('welcome',false); },'err']]);
}

const SCREENS = {welcome:sWelcome, catalog:sCatalog, today:sToday, journal:sJournal, progress:sProgress, tracks:sTracks, newtrack:sNewTrack, credits:sCredits, recap:sRecap, settings:sSettings};
