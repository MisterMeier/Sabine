"""Prüft die App im Browser: Screenshots (iPad quer/hoch, Handy), Kontrast (≥ 7:1), Schriftgröße, Tastenhöhe, Konsolenfehler.
Aufruf: python3 tools/pruefen.py   (Ergebnisse in tools/bilder-test/)"""
import http.server, threading, functools, os, sys, json
from playwright.sync_api import sync_playwright

WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUS = os.path.join(WURZEL, 'tools', 'bilder-test'); os.makedirs(AUS, exist_ok=True)
ROUTEN = ['start', 'karte', 'karte/neu', 'reise', 'lektion/z01', 'lektion/z20', 'karte/reisen', 'karte/pass', 'karte/reise-neu', 'karte/land/EG', 'training', 'lesen', 'grammatik', 'grammatik/bitten', 'woerter', 'woerter/cafe', 'nachschlagen', 'spiele', 'klassiker', 'spiele/memory', 'spiele/hoertreffer', 'klassiker/sudoku', 'klassiker/solitaer', 'klassiker/2048', 'mehr', 'mehr/einstellungen', 'mehr/sicherung', 'mehr/sprechtest', 'mehr/claude', 'mehr/anfang', 'mehr/datenschutz']
GROESSEN = {'ipad-quer': (1180, 820), 'ipad-hoch': (820, 1180), 'handy': (390, 844)}

PRUEF_JS = r"""() => {
  const lum = c => { const m = c.match(/[\d.]+/g).map(Number); const [r,g,b] = m.slice(0,3).map(v => { v/=255; return v<=.03928? v/12.92 : Math.pow((v+.055)/1.055, 2.4); }); return [.2126*r+.7152*g+.0722*b, m[3]===undefined?1:m[3]]; };
  const kon = (a, b) => (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  const hg = (el, textLum) => { while (el) { const st = getComputedStyle(el);
      if (/gradient/.test(st.backgroundImage)) { const cs = (st.backgroundImage.match(/rgba?\([^)]*\)/g) || []).filter(c => lum(c)[1] > .5); if (cs.length) return cs.reduce((w, c) => kon(textLum, lum(c)[0]) < kon(textLum, lum(w)[0]) ? c : w); }
      const c = st.backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c) && lum(c)[1] > .5) return c; el = el.parentElement; } return 'rgb(251,247,240)'; };
  const fehler = [];
  document.querySelectorAll('body *').forEach(el => {
    if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return;
    const txt = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join('');
    if (!txt) return;
    const st = getComputedStyle(el); if (st.visibility === 'hidden' || +st.opacity < .9) return;
    const a = lum(st.color)[0], b = lum(hg(el, a))[0], k = (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    const px = parseFloat(st.fontSize);
    if (k < 7) fehler.push(`Kontrast ${k.toFixed(1)}: "${txt.slice(0,40)}"`);
    if (px < 22 && !el.closest('.so-k,.so-platz') && !el.closest('#nav') && !el.closest('.klein') && !el.closest('.tag') && !el.closest('.stempel') && !el.closest('.station') && !el.closest('.hinweis,.fortschritt,.status,.zk span,.liste.klein'))
      fehler.push(`Schrift ${px}px: "${txt.slice(0,40)}"`);
  });
  document.querySelectorAll('button, a.knopf, #nav a').forEach(el => { if (el.offsetParent && !el.closest('.su-brett,.su-ziffern,.mi-brett') && el.getBoundingClientRect().height < 59.5) fehler.push(`Taste ${Math.round(el.getBoundingClientRect().height)}px: "${el.textContent.trim().slice(0,30)}"`); });
  return [...new Set(fehler)];
}"""

def main():
    class Leise(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    handler = functools.partial(Leise, directory=WURZEL)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8765), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    probleme = 0
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome')
        for gname, (w, hgt) in GROESSEN.items():
            ctx = b.new_context(viewport={'width': w, 'height': hgt}, device_scale_factor=1)
            pg = ctx.new_page(); konsole = []
            pg.on('console', lambda m: m.type == 'error' and konsole.append(m.text))
            pg.on('pageerror', lambda e: konsole.append(str(e)))
            for r in ROUTEN:
                pg.goto(f'http://127.0.0.1:8765/#{r}'); pg.wait_for_timeout(350)
                pg.screenshot(path=os.path.join(AUS, f"{gname}-{r.replace('/', '-')}.png"), full_page=True)
                f = pg.evaluate(PRUEF_JS)
                if f: probleme += len(f); print(f'[{gname} #{r}]', *f, sep='\n  ')
            if konsole: probleme += len(konsole); print(f'[{gname}] Konsole:', *konsole, sep='\n  ')
            ctx.close()
        b.close()
    srv.shutdown()
    print('Keine Probleme gefunden.' if not probleme else f'{probleme} Hinweise.')
    sys.exit(1 if probleme else 0)

if __name__ == '__main__':
    main()
