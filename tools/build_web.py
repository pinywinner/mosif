#!/usr/bin/env python3
"""בונה את האפליקציה (קובץ HTML אחד) מקבצי המקור שב-web/src.

הפלט: app/src/main/assets/www/index.html, שאותו מעטפת ה-Android טוענת.
המסכים עצמם זהים לפרוטוטייפ; הסקריפט מחליף רק את מה ששונה באפליקציה:
גופנים מקומיים (עובד בלי אינטרנט), תאריך אמיתי, בלי לוח מצבים ובלי בק־אופיס,
ושכבת app.js ששומרת את הנתונים במכשיר.
"""
from pathlib import Path
import re, sys

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'web' / 'src'
OUT = ROOT / 'app' / 'src' / 'main' / 'assets' / 'www' / 'index.html'

def sub(text, old, new, count=1):
    if old not in text:
        sys.exit(f'build_web: לא נמצא בקוד המקור: {old[:70]!r}')
    return text.replace(old, new, count)

head = (SRC / 'p1.html').read_text(encoding='utf-8')
head = re.sub(r'<link rel="preconnect"[^>]*>\n?', '', head)
head = re.sub(r'<link href="https://fonts.googleapis.com[^>]*>\n?', '', head)
head = sub(head, '<title>מוסיף 2.0 · פרוטוטייפ</title>', '<title>מוסיף</title>')
head = sub(head, '<meta name="viewport" content="width=device-width, initial-scale=1">',
           '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">')
FONTS = '''
@font-face{font-family:"Rubik";font-style:normal;font-weight:300 900;font-display:swap;src:url(fonts/rubik-hebrew-wght-normal.woff2) format("woff2");unicode-range:U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F}
@font-face{font-family:"Rubik";font-style:normal;font-weight:300 900;font-display:swap;src:url(fonts/rubik-latin-wght-normal.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:"Material Symbols Rounded";font-style:normal;font-weight:100 700;font-display:block;src:url(fonts/material-symbols-rounded.woff2) format("woff2")}
'''
APP_CSS = '''
/* ===== אפליקציה: מסך מלא, בלי מסגרת טלפון ובלי לוח ===== */
html,body{height:100%;background:var(--sf,#f0f4fa);overscroll-behavior:none;-webkit-tap-highlight-color:transparent;user-select:none}
input,textarea{user-select:text}
body{padding:0!important;min-height:0}
.wrap{display:block;height:100%}
.phone{width:100%;height:100%;border-radius:0;padding:0;box-shadow:none;zoom:1!important}
.device{border-radius:0}
.status{display:none}
.screen{inset:0}
.panel,#desk{display:none!important}
:root[data-theme=dark] body{background:#0e131a}
'''
head = sub(head, '<style>', '<style>' + FONTS)
head = sub(head, '</style>', APP_CSS + '</style>')
# בלי לוח המצבים; ה-#desk נשאר ריק ומוסתר כי הקוד המשותף נוגע בו
head = re.sub(r'<aside class="panel">.*?</aside>', '', head, flags=re.S)
head = re.sub(r'<div class="desktop hide" id="desk">.*?</div></div></div>',
              '<div class="desktop hide" id="desk"><div class="device m3" id="adevice"><div id="admin"></div><div class="snack" id="asnack"></div></div></div>',
              head, flags=re.S)

p2 = (SRC / 'p2.js').read_text(encoding='utf-8')
p2 = sub(p2, 'const TODAY = new Date(2026,11,3);',
         'let TODAY = (()=>{ const d=new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); })();')
p3 = (SRC / 'p3.js').read_text(encoding='utf-8')
p4 = (SRC / 'p4.js').read_text(encoding='utf-8')
p4 = sub(p4, "account:false,onboarded:false}", "account:false,onboarded:false,home:null}")
p4 = sub(p4, "${livePrizes().length || v==='loading' ? `<p class=\"sect\">${t('T-043')}</p>${shop}` : ''}",
         "${livePrizes().length || v==='loading' ? `<p class=\"sect\">${t('T-043')}</p>${shop}` : `<div class=\"cred-info\"><span class=\"cico\">${ic('card_giftcard',1)}</span><p>${t('A-001')}</p></div>`}")
p6 = (SRC / 'p6.js').read_text(encoding='utf-8')
# אין עדיין שרת: בלי מונה קהילה ובלי בונוס כאפשרות כרטיס או כחלק במסך
p6 = sub(p6, "'credits','community','bonus'];", "'credits'];")
p6 = sub(p6, "sec:[['today',1],['yesterday',1],['community',1],['prize',0]]", "sec:[['today',1],['yesterday',1]]")
recap = (SRC / 'recap.js').read_text(encoding='utf-8')
app = (SRC / 'app.js').read_text(encoding='utf-8')

html = head + p2 + p3 + p4 + p6 + recap + app + '\n</script>\n</body>\n</html>\n'
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(html, encoding='utf-8')
print(f'build_web: {OUT.relative_to(ROOT)} ({len(html)//1024} KB)')
