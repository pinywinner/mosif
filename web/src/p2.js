<script>
/* ===== פרמטרים: מטבלת הכללים (כרטיסייה 6). מקור יחיד לכל מספר ===== */
const RULES = {
  catalogSize: 39,      // CT-01 · 39 מסלולים, 8 קטגוריות
  nameMax: 120,         // CT-03 · אורך שם מקסימלי
  unitMax: 40,          // CT-04 · אורך יחידה מקסימלי
  windowDays: 7,        // TR-03 · היום ועוד 7 ימים אחורה
  maxQty: 500,          // TR-10 · [הצעה] כמות מקסימלית בדיווח אחד
  tapValue: 1,          // KR-02 · [הצעה] ערך דיווח במסלול בלחיצה
  unitValue: 1,         // KR-03 · [הצעה] ערך ליחידה, ברירת מחדל
  dailyCap: 10,         // KR-04 · [הצעה] תקרה יומית לקרדיטים במסלול
  monthlyRedeem: 1,     // PZ-04 · [הצעה] מימושים של אותו פרס לחודש עברי
  maxMult: 2,           // BN-02 · [הצעה] מכפיל מקסימלי
  bonusDaysYear: 30,    // BN-03 · [הצעה] ימי בונוס בשנה עברית
  counterMin: 15,       // MO-02 · [הצעה] עדכון המונה (דקות)
  counterFloor: 100,    // MO-03 · [הצעה] סף הצגת המונה
  milestones: [10,50,100,500,1000], // ME-02 · [הצעה]
  bonusWarnHours: 3,    // NT-02 · [הצעה]
  notifPerDay: 2,       // NT-04 · [הצעה]
  launchPrizes: 3,      // AN-03 · [הצעה]
  adminFloor: 20,       // AD-05 · [הצעה]
};
/* KR-01 · קרדיטים לדיווח = min(כמות × ערך ליחידה, תקרה יומית) × מכפיל בונוס. מסלול אישי: 0 (KR-05) */
function creditsFor(track, qty, date){
  if (!qty || track.custom) return 0;
  const per = track.unit ? (track.unitValue ?? RULES.unitValue) : RULES.tapValue;
  const base = Math.min(qty * per, RULES.dailyCap);
  return base * bonusMult(date);
}

/* ===== טקסטים: מכרטיסייה 7, מילה במילה. m זכר · f נקבה · n ללא ערך ===== */
const TEXTS = {
  'T-001':{n:'בכל יום קצת יותר.'},
  'T-002':{n:'לא סופרים את מה שהחסרת. סופרים את מה שהוספת.'},
  'T-003':{n:'נשמר'},
  'T-004':{n:'אפשר לנסות שוב'},
  'T-005':{n:'ממתין לסנכרון'},
  'T-006':{n:'אפשר להוסיף היום [שם המסלול].'},
  'T-007':{n:'עד [תאריך], כל הוספה שווה פי [N] קרדיטים, בזכות [נותן חסות].'},
  'T-008':{n:'עוד [N] שעות לבונוס של [נותן חסות].'},
  'T-009':{n:'החודש שלך במוסיף מוכן.'},
  'T-010':{n:'כל מעשה טוב נחשב.'},
  'T-011':{n:'בוחרים מה להוסיף, ורואים איך זה מצטבר.'},
  'T-012':{n:'בואו נתחיל'},
  'T-013':{n:'בחירת המסלולים שלי'},
  'T-014':{n:'חיפוש מסלול'},
  'T-015':{n:'לא נמצא מסלול. אפשר ליצור אחד משלך.'},
  'T-016':{n:'הוספת מסלול אישי'},
  'T-017':{n:'סיום ([N])'},
  'T-018':{m:'היום הוספת [N]',f:'היום הוספת [N]',n:'היום נוספו [N]'},
  'T-019':{m:'מה תוסיף היום?',f:'מה תוסיפי היום?',n:'כל הוספה נחשבת.'},
  'T-020':{n:'היום הוסיפו יחד [N] מעשים טובים'},
  'T-021':{n:'[N] קרדיטים'},'T-021s':{n:'קרדיט אחד'},
  'T-022':{n:'נוסף. +[N] קרדיטים'},'T-022s':{n:'נוסף. +קרדיט אחד'},
  'T-023':{n:'הכמות נספרה במלואה. הקרדיטים למסלול הזה הגיעו לתקרה היומית.'},
  'T-024':{n:'הוספת מסלול'},
  'T-025':{n:'בונוס פי [N] עד [תאריך], בזכות [נותן חסות]'},
  'T-026':{n:'כמה [יחידה] נוספו?'},
  'T-027':{n:'+[N]'},
  'T-028':{n:'אפשר להזין מספר שלם, 0 ומעלה.'},
  'T-029':{n:'אפשר לרשום עד [N] [יחידה] בדיווח אחד.'},
  'T-030':{n:'אפשר לעדכן עד [N] ימים אחורה.'},
  'T-031':{n:'היומן שלי'},
  'T-032':{n:'לצפייה בלבד'},
  'T-033':{m:'כל מה שהוספתי',f:'כל מה שהוספתי',n:'כל מה שנוסף'},
  'T-034':{n:'[N] הוספות. אבן דרך חדשה.'},
  'T-035':{n:'[N] מתוך [N] [יחידה]'},
  'T-036':{n:'המסלולים שלי'},
  'T-037':{n:'כל מה שנצבר במסלול נשמר.'},
  'T-038':{n:'מה אני רוצה להוסיף?'},
  'T-039':{n:'מסלול אישי נספר בהתקדמות ואינו מזכה בקרדיטים.'},
  'T-040':{n:'אי אפשר לשנות יחידה אחרי השמירה.'},
  'T-041':{n:'הקרדיטים שלי'},
  'T-042':{n:'[N] קרדיטים זמינים'},
  'T-043':{n:'הפרסים בזכות התורמים ונותני החסות'},
  'T-044':{n:'עוד [N] קרדיטים והפרס שלך'},
  'T-045':{n:'לממש [פרס] ב-[N] קרדיטים?'},
  'T-046':{n:'הפרס שלך מוכן'},
  'T-047':{n:'הפרס אזל. יחזור כשנותן החסות יוסיף מלאי.'},
  'T-048':{n:'כדי לממש פרס צריך חשבון.'},
  'T-049':{n:'היתרה עודכנה אחרי תיקון דיווח.'},
  'T-050':{n:'הפרס הזה יחזור אליך בחודש הבא.'},
  'T-051':{n:'השובר לא נשלח. הקרדיטים הוחזרו.'},
  'T-052':{n:'הסיפור החודשי שלי'},
  'T-053':{m:'החודש הבא מחכה למה שתוסיף.',f:'החודש הבא מחכה למה שתוסיפי.',n:'החודש הבא מחכה לתוספות.'},
  'T-054':{n:'שיתוף'},
  'T-055':{n:'ההגדרות שלי'},
  'T-056':{n:'המחיקה תסיר את כל הדיווחים והקרדיטים. הפעולה סופית.'},
  'T-057':{n:'יצירת חשבון'},
  'T-058':{n:'ביטול הדיווח'},
  'T-059':{n:'שמירה'},
  'T-060':{n:'נוסף'},
  'T-061':{n:'הוספה'},
  'T-062':{n:'בארכיון'},
  'T-063':{n:'עד כאן'},
  'T-064':{n:'מסלול אישי'},
  /* P-xxx · [הצעה] טקסטים שהמסכים צריכים ועוד לא קיימים בכרטיסייה 7. להוסיף למסמך לפני אישור */
  'P-001':{n:'היום'},'P-002':{n:'התקדמות'},'P-003':{n:'קרדיטים'},
  'P-004':{n:'ביטול'},'P-005':{n:'מימוש'},'P-006':{n:'סגירה'},
  'P-007':{n:'הכול'},'P-008':{n:'שבוע'},'P-009':{n:'חודש עברי'},'P-010':{n:'שנה עברית'},'P-011':{n:'טווח'},
  'P-012':{n:'פעמים'},'P-013':{n:'פעיל'},'P-014':{n:'מושהה'},'P-015':{n:'השהיה'},'P-016':{n:'חזרה לפעילות'},'P-017':{n:'ארכיון'},'P-018':{n:'עריכה'},
  'P-019':{n:'שם'},'P-020':{n:'קטגוריה'},'P-021':{n:'בלחיצה'},'P-022':{n:'בכמות'},'P-023':{n:'יחידה'},'P-024':{n:'קפיצה'},'P-025':{n:'תדירות'},'P-026':{n:'יעד מצטבר'},
  'P-027':{n:'תנועות'},'P-028':{n:'הפרסים שלי'},'P-029':{n:'העתקה'},'P-030':{n:'הקוד הועתק'},
  'P-031':{n:'שפה'},'P-032':{n:'עיר'},'P-033':{n:'תזכורות'},'P-034':{n:'הודעות בונוס'},'P-035':{n:'נעילה'},'P-036':{n:'ייצוא CSV'},'P-037':{n:'דוח PDF'},'P-038':{n:'מחיקת נתונים'},'P-039':{n:'התחברות עם Google'},'P-040':{n:'אימייל וסיסמה'},
  'P-041':{n:'המסלול שהוספת בו הכי הרבה'},'P-042':{n:'קרדיטים שנצברו'},'P-043':{n:'אבני דרך'},'P-044':{n:'החודש העברי'},'P-045':{n:'בחירת תאריך'},'P-046':{n:'אין'},'P-047':{n:'יומית'},'P-048':{n:'שבועית'},'P-049':{n:'מזדמנת'},'P-050':{n:'אישי'},
  'P-051':{n:'סנכרון אחרון'},'P-052':{n:'יציאה'},'P-053':{n:'סיכום מחר'},'P-054':{n:'הבא'},'P-055':{n:'כל הימים'},
};

/* ===== קטלוג (CT-01). יחידות וקפיצות: [הצעה], האפיון לא קבע ===== */
const CATS = ['חת״ת','רמב״ם','תפילה וברכות','גמרא','משנה, הלכה ולימוד תורה','חסידות','הנהגות חסידיות','בין אדם לחברו'];
const CAT_IC = ['menu_book','balance','self_improvement','auto_stories','school','local_fire_department','wb_twilight','diversity_1'];
const RAW = [
 [0,'חומש','עליות',1],[0,'תהילים','פרקים',5],[0,'תניא','קטעים',1],
 [1,'רמב״ם שלושה פרקים','פרקים',3],[1,'רמב״ם פרק אחד','פרקים',1],[1,'ספר המצוות','מצוות',1],
 [2,'שחרית'],[2,'מנחה'],[2,'ערבית'],[2,'תפילה במניין'],[2,'תפילה מתוך הסידור'],[2,'ברכות בכוונה'],[2,'אמירת ברכות השחר'],[2,'ברכת המזון מתוך הכתב'],[2,'קריאת שמע שעל המיטה'],
 [3,'דף היומי','דפים',1],[3,'עמוד היומי','עמודים',1],
 [4,'משנה יומית','משניות',2],[4,'הלכה יומית','הלכות',1],[4,'לימוד הלכות שבת','הלכות',1],[4,'לימוד עם חברותא','דקות',15],[4,'קביעת עתים לתורה','דקות',15],
 [5,'שיחה','שיחות',1],[5,'מאמר','מאמרים',1],[5,'היום יום'],[5,'לימוד ליקוטי שיחות','שיחות',1],[5,'לימוד חסידות לפני התפילה','דקות',15],
 [6,'נטילת ידיים בבוקר ליד המיטה'],[6,'מודה אני מיד בהתעוררות'],[6,'נתינת צדקה לפני התפילה'],[6,'אמירת פרק התהילים האישי'],[6,'טבילה במקווה'],[6,'חשבון נפש לפני השינה'],[6,'תהילים של הילדים'],
 [7,'נתינת צדקה'],[7,'שמירת הלשון'],[7,'עשיית חסד'],[7,'כיבוד הורים'],[7,'אהבת ישראל'],
];
const CATALOG = RAW.map(([c,name,unit,step],i)=>({id:'c'+i,name,cat:CATS[c],ci:c,unit:unit||null,step:step||1,hidden:false}));

const SPONSORS = ['קרן משפחת לוי','מכון אור לתורה','קהילת שערי אורה','ישיבת דרכי נועם']; // שמות לדוגמה
const PRIZES0 = () => [
  {id:'z1',name:'שובר 50 ₪ לחנות ספרי קודש',sp:0,price:300,stock:40,ic:'local_library',tone:'pc'},
  {id:'z2',name:'תניא כיס בכריכה קשה',sp:1,price:180,stock:12,ic:'auto_stories',tone:'tc'},
  {id:'z3',name:'תרומה של 36 ₪ לישיבה, בשמך',sp:3,price:150,stock:100,ic:'volunteer_activism',tone:'sc'},
  {id:'z4',name:'חודש שיעורי גמרא מוקלטים',sp:1,price:250,stock:0,ic:'headphones',tone:'pc'},
  {id:'z5',name:'ארוחת שבת לזוג בקהילה',sp:2,price:800,stock:3,ic:'restaurant',tone:'tc'},
];

/* ===== תאריכים ===== */
const TODAY = new Date(2026,11,3);
const DAY = 864e5;
const key = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const parse = k => { const [y,m,d]=k.split('-').map(Number); return new Date(y,m-1,d); };
const addD = (d,n) => new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const diffD = (a,b) => Math.round((parse(key(a))-parse(key(b)))/DAY);
const HF = new Intl.DateTimeFormat('he-IL-u-ca-hebrew',{day:'numeric',month:'long',year:'numeric'});
const HW = new Intl.DateTimeFormat('he-IL',{weekday:'long'});
const GF = new Intl.DateTimeFormat('he-IL',{day:'numeric',month:'numeric',year:'numeric'});
function gem(n){
  const H=[[400,'ת'],[300,'ש'],[200,'ר'],[100,'ק']], T=['','י','כ','ל','מ','נ','ס','ע','פ','צ'], U=['','א','ב','ג','ד','ה','ו','ז','ח','ט'];
  let s=''; for (const [v,c] of H) while (n>=v){ s+=c; n-=v; }
  if (n===15) s+='טו'; else if (n===16) s+='טז'; else s+=T[Math.floor(n/10)]+U[n%10];
  return s.length>1 ? s.slice(0,-1)+'״'+s.slice(-1) : s+'׳'; }
function hparts(d){ const p={}; HF.formatToParts(d).forEach(x=>p[x.type]=x.value); return {day:+p.day, month:p.month, year:+p.year}; }
const hdate = (d,y) => { const p=hparts(d); return gem(p.day)+' ב'+p.month+(y?' '+gem(p.year%1000):''); };
const hmonthKey = d => { const p=hparts(d); return p.year+'|'+p.month; };
const hmonthName = d => { const p=hparts(d); return p.month+' '+gem(p.year%1000); };
const hyear = d => hparts(d).year;

/* ===== בונוס (BN) ===== */
const BONUS_DEF = () => ({mult:RULES.maxMult, sp:1, from:key(addD(TODAY,-1)), to:key(addD(TODAY,6))}); // לדוגמה: לקראת חנוכה
const ELUL = {mult:2, sp:0, from:'2026-08-14', to:'2026-09-11'};   // בונוס היסטורי בנתוני הדמו
/* BN-01 · המכפיל חל על דיווח שתאריכו בתוך התקופה ושנרשם עד סופה */
function bonusMult(dateK){ const b=S.bonus; return (b && dateK>=b.from && dateK<=b.to && key(TODAY)<=b.to) ? b.mult : 1; }
const activeBonus = () => S.bonus && key(TODAY)>=S.bonus.from && key(TODAY)<=S.bonus.to ? S.bonus : null;

/* ===== נתוני דמו (מדגם מומצא) ===== */
let seed = 7; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
function demoState(){
  seed = 7;
  const tr = (cid,extra={}) => ({...CATALOG.find(c=>c.id===cid), status:'active', goal:null, freq:'daily', remind:'07:30', ...extra});
  const tracks = [
    tr('c15',{goal:1000}), tr('c3',{goal:500}), tr('c1'), tr('c6',{remind:null}), tr('c34'), tr('c24',{freq:'daily'}),
    {id:'u1',name:'סיפור לילדים לפני השינה',cat:'אישי',ci:-1,unit:'דקות',step:10,custom:true,status:'active',goal:null,freq:'occasional',remind:null},
    tr('c17',{status:'paused'}), tr('c16',{status:'archived'}),
  ];
  const probs = {c15:[.55,[1,1,1,2,3]], c3:[.4,[3]], c1:[.5,[5]], c6:[.85,[1]], c34:[.6,[1]], c24:[.45,[1]], u1:[.3,[10,20,30]], c17:[.5,[2,4]], c16:[.4,[1]]};
  const entries = {}; const ledger = [];
  for (let i=420;i>=1;i--){
    const d = addD(TODAY,-i), k=key(d);
    for (const t of tracks){
      if (t.id==='c17' && i<60) continue;
      if (t.id==='c16' && i<200) continue;
      const [p,qs] = probs[t.id]; if (rnd()>p) continue;
      const q = t.unit ? qs[Math.floor(rnd()*qs.length)] : 1;
      const mult = (k>=ELUL.from && k<=ELUL.to) ? ELUL.mult : 1;
      const cr = t.custom?0:Math.min(q*(t.unit?RULES.unitValue:RULES.tapValue),RULES.dailyCap)*mult;
      entries[t.id+'|'+k] = {q, cr, pend:false};
      if (cr) ledger.push({k, src:'report', amt:cr, ref:t.name});
    }
  }
  const tk = key(TODAY);
  entries['c6|'+tk] = {q:1,cr:1,pend:false}; ledger.push({k:tk,src:'report',amt:1,ref:'שחרית'});
  entries['c34|'+tk] = {q:1,cr:1,pend:false}; ledger.push({k:tk,src:'report',amt:1,ref:'נתינת צדקה'});
  ledger.push({k:key(addD(TODAY,-8)),src:'redeem',amt:-180,ref:'תניא כיס בכריכה קשה'});
  const redeemed = [{pid:'z2',k:key(addD(TODAY,-8)),code:'MOSIF-7Q4K-2201'}];
  return {tracks, entries, ledger, redeemed};
}
const INITIAL = () => ({
  screen:'today', prev:[], gender:'n', theme:'light', online:true, saveResult:'ok', account:false,
  onboarded:true, bonus:null, remind:true, bonusNotif:true, lock:false, community:12430, ...demoState(),
  prizes:PRIZES0(), view:{}, sel:{date:key(TODAY), period:'all', tstatus:'active', search:'', openCat:null, recapMonth:null, slide:0, from:null, to:null},
  admin:{tab:'params', role:'main', draft:{}, pendingApproval:false}, deliveryFail:false, raceSoldOut:false,
});
let S = INITIAL();
