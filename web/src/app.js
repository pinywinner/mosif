
/* ===== מוסיף · שכבת האפליקציה =====
   כל הנתונים נשמרים במכשיר בלבד (localStorage). אין חשבון, אין שרת, אין מעקב.
   הקובץ הזה בא אחרי קבצי המסכים, ומחליף את לוח המצבים של הפרוטוטייפ. */
const APP_VERSION = '2.4.1';
const STORE_KEY = 'mosif.v2';
const REPO_URL = 'https://github.com/pinywinner/mosif';

Object.assign(TEXTS, {
  'A-001':{n:'חנות הפרסים תיפתח כשיצטרפו נותני חסות. הקרדיטים שלך נשמרים ומחכים לך.'},
  'A-002':{n:'מראה'},'A-003':{n:'לפי המכשיר'},'A-004':{n:'בהיר'},'A-005':{n:'כהה'},
  'A-006':{n:'פנייה'},'A-007':{n:'זכר'},'A-008':{n:'נקבה'},'A-009':{n:'ללא'},
  'A-010':{n:'גיבוי הנתונים'},'A-011':{n:'שחזור מגיבוי'},'A-012':{n:'ייצוא לטבלה (CSV)'},
  'A-013':{n:'כל הנתונים נשמרים רק במכשיר שלך. אין חשבון, אין שרת ואין מעקב. כדאי לשמור גיבוי מדי פעם.'},
  'A-014':{n:'גרסה [N]'},'A-015':{n:'קוד המקור ב-GitHub'},
  'A-016':{n:'הגיבוי שוחזר'},'A-017':{n:'הקובץ הזה לא נראה כמו גיבוי של מוסיף'},
  'A-018':{n:'שחזור ימחק את מה שיש עכשיו במכשיר ויחליף אותו בגיבוי.'},'A-019':{n:'שחזור'},
  'A-020':{n:'הקובץ נשמר'},'A-023':{n:'כללי'},'A-021':{n:'נתונים ופרטיות'},'A-022':{n:'הקובץ לא נשמר'},
  'A-030':{n:'ביטול'},'A-031':{n:'העברה למעלה'},'A-032':{n:'העברה למטה'},
  'A-033':{n:'לצאת בלי לשמור?'},'A-034':{n:'השינויים בהתאמה האישית לא יישמרו.'},'A-035':{n:'המשך עריכה'},'A-036':{n:'ביטול השינויים'},
  'A-037':{n:'למחוק את כל הנתונים?'},'A-038':{n:'הנתונים שמורים רק במכשיר הזה, אז כדאי לשמור גיבוי לפני.'},'A-039':{m:'בחר לפחות מסלול אחד כדי להמשיך',f:'בחרי לפחות מסלול אחד כדי להמשיך',n:'צריך לבחור לפחות מסלול אחד כדי להמשיך'},
});

/* --- מצב התחלתי: ריק, בלי נתוני דמו --- */
function freshState(){
  return {
    screen:'welcome', prev:[], gender:'n', theme:'light', themePref:'system', online:true, saveResult:'ok', account:false,
    onboarded:false, bonus:null, remind:false, bonusNotif:false, lock:false, community:0,
    tracks:[], entries:{}, ledger:[], redeemed:[], prizes:[], home:null,
    view:{}, sel:{date:key(TODAY), period:'all', hp:'day', tstatus:'active', search:'', openCat:null, recapMonth:null, slide:0, from:null, to:null},
    admin:{tab:'params', role:'main', draft:{}, pendingApproval:false}, deliveryFail:false, raceSoldOut:false,
  };
}
const KEEP = ['tracks','entries','ledger','redeemed','onboarded','gender','themePref','home'];
function loadState(){
  const s = freshState();
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw){ const d = JSON.parse(raw); KEEP.forEach(k=>{ if (d[k]!==undefined) s[k]=d[k]; }); if (d.hp) s.sel.hp=d.hp; if (d.pp) s.sel.pp=d.pp; if (s.onboarded) s.screen='today'; }
    const RENAMED = {'שלושה פרקים ביום':'רמב״ם שלושה פרקים','פרק אחד ביום':'רמב״ם פרק אחד'};   // 2.1: שמות ברורים יותר
    s.tracks.forEach(x=>{ if (!x.custom && RENAMED[x.name]) x.name=RENAMED[x.name]; });
  } catch(e){}
  return s;
}
function saveState(){
  try { const d={v:1, savedAt:new Date().toISOString(), hp:S.sel.hp, pp:S.sel.pp}; KEEP.forEach(k=>d[k]=S[k]); localStorage.setItem(STORE_KEY, JSON.stringify(d)); return true; }
  catch(e){ return false; }
}
function applyTheme(){
  const dark = S.themePref==='dark' || (S.themePref==='system' && matchMedia('(prefers-color-scheme: dark)').matches);
  S.theme = dark ? 'dark' : 'light';
  document.documentElement.dataset.theme = S.theme;
  try { window.MosifAndroid && MosifAndroid.setDark(dark); } catch(e){}
}

/* --- מה שהיה בפרוטוטייפ ואין לו מקום באפליקציה --- */
function renderPanel(){}
const livePrizes = () => S.prizes.filter(p=>!p.status || p.status==='live');
function renderAdmin(){}

/* מסלול שנוסף אחרי שמסך הבית נקבע: נכנס למקום הפנוי הראשון */
const _addTrack = addTrack;
addTrack = function(cid){ _addTrack(cid); const h=S.home; if (!h) return; const id='tr:'+cid; if (h.tiles.includes(id)) return; const n=TILE_SLOTS; while (h.tiles.length<n) h.tiles.push(null); const i=h.tiles.slice(0,n).findIndex(x=>!x||!tileAvail(x)); if (i>=0){ h.tiles[i]=id; saveState(); } };

/* --- שמירה אחרי כל שינוי --- */
const _render = render;
render = function(){ _render(); if (!saveState()) snack(t('T-004'),'err'); };

/* --- תאריך אמיתי, ומעבר יום כשהאפליקציה פתוחה --- */
const dayNow = () => { const d=new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
function checkDay(){ const d=dayNow(); if (key(d)!==key(TODAY)){ TODAY=d; S.sel.date=key(d); render(); } }
setInterval(checkDay, 60000);
document.addEventListener('visibilitychange', ()=>{ if (!document.hidden) checkDay(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', ()=>{ applyTheme(); render(); });

/* --- כפתור "חזרה" של Android --- */
window.mosifBack = function(){
  if ($('sheet').classList.contains('on') || $('dialog').classList.contains('on')){ closeSheet(); return true; }
  if (S.screen==='homeEdit'){ hLeave(); return true; }
  if (S.screen==='recap'){ go('progress', false); return true; }
  if (S.prev.length){ back(); return true; }
  if (S.onboarded && S.screen!=='today'){ go('today', false); return true; }
  return false;
};

/* --- קבצים: גיבוי, שחזור, CSV --- */
function saveFile(name, mime, text){
  if (window.MosifAndroid && MosifAndroid.saveFile){ MosifAndroid.saveFile(name, mime, text); return; }
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text],{type:mime})); a.download=name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href), 4000); snack(t('A-020'));
}
window.mosifFileSaved = ok => snack(t(ok?'A-020':'A-022'), ok?'':'err');
const stamp = () => key(TODAY);
function backupNow(){
  const d={app:'mosif', v:1, exportedAt:new Date().toISOString(), hp:S.sel.hp}; KEEP.forEach(k=>d[k]=S[k]);
  saveFile(`mosif-backup-${stamp()}.json`, 'application/json', JSON.stringify(d,null,1));
}
function csvNow(){
  const q = v => '"'+String(v).replace(/"/g,'""')+'"';
  const rows = [['תאריך','תאריך עברי','מסלול','כמות','יחידה','קרדיטים']];
  Object.entries(S.entries).sort().forEach(([id,e])=>{ const [tid,k]=id.split('|'), tr=findTrack(tid); if (!tr||!e.q) return;
    rows.push([k, hdate(parse(k),true), tr.name, e.q, tr.unit||t('P-100'), e.cr||0]); });
  saveFile(`mosif-${stamp()}.csv`, 'text/csv', '﻿'+rows.map(r=>r.map(q).join(',')).join('\r\n'));
}
function restorePick(){
  const inp=document.createElement('input'); inp.type='file'; inp.accept='application/json,.json';
  inp.onchange=()=>{ const f=inp.files[0]; if (!f) return; const r=new FileReader();
    r.onload=()=>{ let d; try{ d=JSON.parse(r.result); }catch(e){}
      if (!d || d.app!=='mosif' || !Array.isArray(d.tracks) || typeof d.entries!=='object') return snack(t('A-017'),'err');
      dialog('restore', t('A-011'), t('A-018'), [[t('P-004'),closeSheet],[t('A-019'),()=>{ closeSheet();
        KEEP.forEach(k=>{ if (d[k]!==undefined) S[k]=d[k]; }); if (d.hp) S.sel.hp=d.hp; S.prev=[]; applyTheme(); snack(t('A-016')); go(S.onboarded?'today':'welcome', false); },'']]); };
    r.readAsText(f); };
  inp.click();
}

/* --- 3.11 הגדרות (גרסת אפליקציה: בלי חשבון ובלי שרת) --- */
function sSettings(){
  const seg = (cur, opts, fn) => `<div class="bgroup" role="group" style="margin:0;width:100%">${opts.map(([v,l,i])=>`<button aria-pressed="${cur===v}" onclick="${fn}('${v}')">${i?ic(i):''}${t(l)}</button>`).join('')}</div>`;
  return `<section class="screen">${topbar(t('T-055'))}
    <div class="scroll" style="padding-bottom:32px">
      <div class="about-card">
        ${MOSIF_LOGO}
        <div class="col" style="flex:1">
          <b class="tl" style="color:inherit">מוסיף</b>
          <span class="bm" style="color:inherit;opacity:.82">${t('T-001')}</span>
        </div>
        <span class="badge" style="background:var(--p);color:var(--onp)">${iso(APP_VERSION)}</span>
      </div>
      <p class="sect">${t('A-002')}</p>${seg(S.themePref,[['system','A-003','contrast'],['light','A-004','light_mode'],['dark','A-005','dark_mode']],'setThemePref')}
      <p class="sect">${t('A-006')}</p>${seg(S.gender,[['m','A-007'],['f','A-008'],['n','A-009']],'setGender')}
      <p class="sect">${t('A-023')}</p>
      <div class="list">
        <button class="li" onclick="S.sel.intro=0;go('welcome')"><span class="lead">${ic('help')}</span><span class="txt"><b>${t('P-131')}</b></span>${ic('chevron_left')}</button>
        <button class="li" onclick="openHomeEdit()"><span class="lead">${ic('tune')}</span><span class="txt"><b>${t('P-076')}</b></span>${ic('chevron_left')}</button>
      </div>
      <p class="sect">${t('A-021')}</p>
      <div class="card sc row" style="padding:14px 16px">${ic('verified_user',1)}<span class="bm" style="color:inherit">${t('A-013')}</span></div>
      <div class="list">
        <button class="li" onclick="backupNow()"><span class="lead">${ic('download')}</span><span class="txt"><b>${t('A-010')}</b></span>${ic('chevron_left')}</button>
        <button class="li" onclick="restorePick()"><span class="lead">${ic('upload')}</span><span class="txt"><b>${t('A-011')}</b></span>${ic('chevron_left')}</button>
        <button class="li" onclick="csvNow()"><span class="lead">${ic('table')}</span><span class="txt"><b>${t('A-012')}</b></span>${ic('chevron_left')}</button>
        <button class="li" onclick="wipeAsk()" style="color:var(--e)"><span class="lead" style="background:var(--ec);color:var(--onec)">${ic('delete')}</span><span class="txt"><b>${t('P-038')}</b></span></button>
      </div>
      <div class="list">
        <button class="li" onclick="openLink('${REPO_URL}')"><span class="lead">${ic('code')}</span><span class="txt"><b>${t('A-015')}</b><span>${t('A-014',{N:iso(APP_VERSION)})}</span></span>${ic('open_in_new')}</button>
      </div>
    </div></section>`;
}
function setThemePref(v){ S.themePref=v; applyTheme(); render(); }
function setGender(v){ S.gender=v; render(); }
function openLink(u){ if (window.MosifAndroid && MosifAndroid.openUrl) MosifAndroid.openUrl(u); else window.open(u,'_blank','noopener'); }

/* --- הפעלה --- */
S = loadState();
applyTheme();
render();
