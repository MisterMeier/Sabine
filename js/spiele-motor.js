/* Sabine-Spiele: fünf kleine Übungsspiele für Englisch (Memory, Wort-Werkstatt, Hör-Treffer, Satzbau, Unregelmäßige Verben).
   Eigenständig: keine Bibliothek, keine Verbindung ins Netz, nichts wird gespeichert. Aussprache über die Gerätestimme (speechSynthesis).
   Benutzung (siehe EINBAU.md):
     SabineSpiele.start('memory', element, items, { n:6, onDone(erg){}, onClose(){} })
   Spiele und erwartete Daten:
     memory     items = [{en,de}]            Paare finden (Englisch ↔ Deutsch)
     werkstatt  items = [{en,de}]            fehlende Buchstaben antippen
     hoertreffer items = [{en,de}]           Wort hören, deutsche Bedeutung wählen (braucht mind. 4 Einträge)
     satzbau    items = [{en,de}]            Satz aus Bausteinen legen (en = ganzer Satz)
     verben     items = [{inf,past,pp,de}]   Past und Participle eintippen (SabineSpiele.parseVerben(text) liest irregular-verbs.txt)
   onDone bekommt { game, total, firstTry, wrong:[Einträge] } und eignet sich zum Weitergeben an den Karteikasten. */
(function(root){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const wait=(f,ms)=>setTimeout(f,ms);
/* --- Gerätestimme: beste englische Stimme wählen (Enhanced/Premium/Siri zuerst) --- */
let VOICE=null;
function voice(lang){let vs=[];try{vs=speechSynthesis.getVoices()}catch(e){return null}
  const l2=lang.slice(0,2),sc=v=>(/premium|enhanced|siri|natural/i.test(v.name)?4:0)+(v.lang.replace('_','-')===lang?2:0)+(v.localService?1:0);
  const c=vs.filter(v=>v.lang.slice(0,2)===l2).sort((a,b)=>sc(b)-sc(a));return c[0]||null}
function speak(t,slow){try{const s=speechSynthesis;s.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-GB';u.rate=slow?.55:.9;VOICE=VOICE||voice('en-GB');if(VOICE)u.voice=VOICE;s.speak(u)}catch(e){}}
try{speechSynthesis.onvoiceschanged=()=>{VOICE=voice('en-GB')}}catch(e){}
const ICON_SAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8a5 5 0 0 1 0 8M18.5 5.5a8.5 8.5 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const sayBtn=(t)=>`<button class="sg-say" data-sg="say" data-t="${esc(t)}" aria-label="Anhören"> ${ICON_SAY}</button>`;
/* Antwortprüfung: Groß-/Kleinschreibung, Satzzeichen, führendes „to“/Artikel egal; mit „/“ getrennte Varianten gelten alle */
const norm=t=>String(t||'').toLowerCase().replace(/[’`´]/g,"'").replace(/[.!?,;"“”„]/g,'').replace(/\([^)]*\)/g,' ').replace(/\s+/g,' ').trim();
const alts=t=>String(t||'').split('/').map(norm).filter(Boolean);
const same=(sol,ans)=>{const a=norm(ans);return !!a&&alts(sol).includes(a)};
function parseVerben(text){return String(text||'').split(/\r?\n/).map(l=>l.trim()).filter(l=>l&&l[0]!=='#').map(l=>{const p=l.split('|').map(x=>x.trim());return p.length>=4?{inf:p[0],past:p[1],pp:p[2],de:p[3]}:null}).filter(Boolean)}

/* --- Spielrahmen: Kopf, Fortschritt, Ergebnis, Ereignisse --- */
const TITLES={memory:'Memory',werkstatt:'Wort-Werkstatt',hoertreffer:'Hör-Treffer',satzbau:'Satzbau',verben:'Unregelmäßige Verben'};
function start(game,el,items,o){
  o=o||{};const G=GAMES[game];if(!G)throw new Error('Unbekanntes Spiel: '+game);
  const all=(items||[]).filter(Boolean);if(!all.length){el.innerHTML='<div class="sg"><div class="sg-card"><div class="sg-q">Hier gibt es noch nichts zu üben.</div></div></div>';return}
  el.classList.add('sg-host');
  const S={game,el,o,all,wrong:[],first:0,i:0,done:false,x:null};
  const run=()=>{S.wrong=[];S.first=0;S.i=0;S.done=false;S.items=G.pick(all,o);S.total=S.items.length;S.x=null;G.init&&G.init(S);paint(S)};
  S.run=run;S.G=G;
  el.onclick=e=>{const b=e.target.closest('[data-sg]');if(!b||!el.contains(b))return;const a=b.dataset.sg;
    if(a==='say'){speak(b.dataset.t,S._slow);return}
    if(a==='again'){run();return}
    if(a==='close'){stop(S);o.onClose&&o.onClose();return}
    G.act&&G.act(S,a,b.dataset,b)};
  el.onkeydown=e=>{if(e.key==='Enter'&&G.enter)G.enter(S,e)};
  let t0=0;el.onpointerdown=e=>{if(e.target.closest('[data-sg="say"]'))t0=Date.now()};
  el.onpointerup=e=>{const b=e.target.closest('[data-sg="say"]');S._slow=b&&t0&&Date.now()-t0>450;t0=0};
  run();return S}
function stop(S){S.dead=true;S.el.onclick=S.el.onkeydown=S.el.onpointerdown=S.el.onpointerup=null;S.el.innerHTML='';try{speechSynthesis.cancel()}catch(e){}}
function shell(S,body,sub){const pct=S.done?100:Math.round(S.i/S.total*100);
  return `<div class="sg"><div class="sg-top"><h2>${TITLES[S.game]}</h2><span class="sg-chip">${Math.min(S.i+(S.done?0:1),S.total)} von ${S.total}</span><button class="sg-btn" data-sg="close">Beenden</button></div>
  <div class="sg-bar" aria-hidden="true"><i style="width:${pct}%"></i></div>${sub?`<p class="sg-sub" style="margin:0;text-align:center">${sub}</p>`:''}${body}</div>`}
function paint(S){if(S.dead)return;if(S.i>=S.total&&!S.G.manualEnd){finish(S);return}S.el.innerHTML=shell(S,S.G.view(S),S.G.sub&&S.G.sub(S));S.G.after&&S.G.after(S)}
function next(S){S.i++;S.x=null;S.G.init&&S.i<S.total&&S.G.init(S);paint(S)}
function miss(S,it){if(!S.wrong.includes(it))S.wrong.push(it)}
function finish(S){if(S.dead)return;S.done=true;S.first=S.total-S.wrong.length;
  const w=S.wrong.map(it=>`<div>${esc(it.en||it.inf)} – ${esc(it.inf?it.past+' · '+it.pp:it.de)}</div>`).join('');
  const mem=S.game==='memory';
  S.el.innerHTML=shell(S,`<div class="sg-card">${mem?'':`<div class="sg-big">${S.first}<small style="font-size:30px"> von ${S.total}</small></div>`}
  <div class="sg-q">${mem?'Alle Paare gefunden. Wunderbar!':S.first===S.total?'Alles gleich beim ersten Mal. Wunderbar!':'Geschafft. Das Schwierige siehst du gleich noch einmal.'}</div>
  ${w?`<div class="sg-list" aria-label="Zum Wiederholen">${w}</div>`:''}
  <div class="sg-row"><button class="sg-btn main" data-sg="again">Nochmal</button><button class="sg-btn" data-sg="close">Fertig</button></div></div>`);
  S.o.onDone&&S.o.onDone({game:S.game,total:S.total,firstTry:S.first,wrong:S.wrong.slice()})}
const pickN=(a,o,d)=>shuffle(a).slice(0,o.n||d);
const fb=(S,txt,cls)=>{const f=S.el.querySelector('.sg-fb');if(f){f.textContent=txt;f.className='sg-fb '+(cls||'')}};

const GAMES={};
/* ---------- Memory ---------- */
GAMES.memory={pick:(a,o)=>pickN(a,o,6),
  init(S){const c=[];S.items.forEach((it,k)=>{c.push({k,s:'en',t:it.en});c.push({k,s:'de',t:it.de})});S.x={c:shuffle(c),up:[],done:{},lock:false,tries:0};S.total=S.items.length;S.i=0},
  manualEnd:true,
  view(S){const X=S.x;return `<div class="sg-card"><div class="sg-mem">${X.c.map((c,i)=>{const up=X.up.includes(i),dn=X.done[c.k];
    return `<button class="sg-mc ${c.s} ${dn?'done':up?'up':''}" data-sg="flip" data-i="${i}" ${dn||up?'disabled':''} aria-label="${dn||up?esc(c.t):'Karte'}">${dn||up?esc(c.t):'?'}</button>`}).join('')}</div>
    <div class="sg-fb" aria-live="polite">Decke zwei Karten auf: Englisch und Deutsch gehören zusammen.</div></div>`},
  act(S,a,d){if(a!=='flip')return;const X=S.x,i=+d.i;if(X.lock||X.up.includes(i))return;const c=X.c[i];X.up.push(i);if(c.s==='en')speak(c.t);
    if(X.up.length<2){paint(S);return}
    X.tries++;const [a1,b1]=X.up.map(n=>X.c[n]);
    if(a1.k===b1.k&&a1.s!==b1.s){X.done[a1.k]=1;X.up=[];S.i=Object.keys(X.done).length;if(S.i>=S.total){S.i=S.total-1;paint(S);wait(()=>{S.i=S.total;finish(S)},700)}else paint(S);return}
    X.lock=true;paint(S);
    wait(()=>{if(S.dead)return;X.up=[];X.lock=false;paint(S)},1100)}};
/* ---------- Wort-Werkstatt ---------- */
GAMES.werkstatt={pick:(a,o)=>pickN(a.filter(x=>x.en&&x.en.length<=16&&!/[^a-z '\-]/i.test(x.en.split('/')[0])),o,8),
  init(S){const it=S.items[S.i];if(!it)return;const w=it.en.split('/')[0].trim(),ch=[...w],idx=ch.map((c,i)=>/[a-z]/i.test(c)?i:-1).filter(i=>i>=0),
    n=Math.max(1,Math.min(idx.length-1,Math.round(idx.length*(w.length<=4?.5:.42)))),m=shuffle(idx).slice(0,n).sort((a,b)=>a-b);
    S.x={w,m,fill:[],bad:0,tiles:shuffle(m.map(i=>({c:ch[i],u:0}))),done:false}},
  view(S){const X=S.x,it=S.items[S.i],cur=X.m[X.fill.length];
    return `<div class="sg-card"><div class="sg-sub">Wie heißt das auf Englisch?</div><div class="sg-q">${esc(it.de)}</div>${sayBtn(X.w)}
    <div class="sg-word" aria-label="Wort mit Lücken">${[...X.w].map((c,i)=>c===' '?'<span style="width:16px"></span>':X.m.includes(i)?`<span class="sg-gap ${X.fill.includes(i)||X.done?'in':''} ${i===cur&&!X.done?'cur':''}">${X.fill.includes(i)||X.done?esc(c):''}</span>`:`<b>${esc(c)}</b>`).join('')}</div>
    ${X.done?`<div class="sg-fb ok">${X.bad?'Richtig. Beim nächsten Mal klappt es noch schneller.':'Richtig!'}</div><button class="sg-btn main" data-sg="next">Weiter</button>`
    :`<div class="sg-tiles">${X.tiles.map((t,i)=>`<button class="sg-t ${t.u?'u':''}" data-sg="tile" data-i="${i}" style="--i:${i}">${esc(t.c)}</button>`).join('')}</div><div class="sg-fb">Tippe die fehlenden Buchstaben der Reihe nach.</div>`}</div>`},
  act(S,a,d,b){const X=S.x;if(a==='next'){next(S);return}if(a!=='tile'||X.done)return;const t=X.tiles[+d.i];if(!t||t.u)return;
    if(t.c.toLowerCase()!==X.w[X.m[X.fill.length]].toLowerCase()){X.bad++;if(b){b.classList.remove('no');void b.offsetWidth;b.classList.add('no')}return}
    t.u=1;X.fill.push(X.m[X.fill.length]);
    if(X.fill.length===X.m.length){X.done=true;if(X.bad>1)miss(S,S.items[S.i]);speak(X.w);paint(S)}else paint(S)}};
/* ---------- Hör-Treffer ---------- */
GAMES.hoertreffer={pick:(a,o)=>pickN(a.filter(x=>x.en&&x.de),o,10),
  init(S){const it=S.items[S.i];if(!it)return;let others=shuffle(S.all.filter(x=>x!==it&&x.de!==it.de));others=others.slice(0,3);S.x={opts:shuffle([it,...others]),ans:null,said:false}},
  view(S){const X=S.x,it=S.items[S.i];
    return `<div class="sg-card"><div class="sg-sub">Tippe auf den Lautsprecher und hör zu. Welche Bedeutung passt?</div>${sayBtn(it.en)}<small class="sg-sub">Lange tippen: langsamer</small>
    <div class="sg-opts">${X.opts.map((o,i)=>`<button class="sg-o ${X.ans?o===it?'ok':X.ans===o?'no':'':''}" data-sg="pick" data-i="${i}" ${X.ans?'disabled':''} style="--i:${i}">${esc(o.de)}</button>`).join('')}</div>
    ${X.ans?`<div class="sg-fb ${X.ans===it?'ok':'no'}">${X.ans===it?'Richtig!':'Fast: gemeint war „'+esc(it.de)+'“.'}</div><button class="sg-btn main" data-sg="next">Weiter</button>`:'<div class="sg-fb"> </div>'}</div>`},
  after(){},
  act(S,a,d){const X=S.x;if(a==='next'){next(S);return}if(a!=='pick'||X.ans)return;const it=S.items[S.i];X.ans=X.opts[+d.i];if(X.ans!==it)miss(S,it);paint(S);
    }};
/* ---------- Satzbau ---------- */
GAMES.satzbau={pick:(a,o)=>pickN(a.filter(x=>x.en&&x.en.split(/\s+/).length>=3),o,6),
  init(S){const it=S.items[S.i];if(!it)return;const w=it.en.trim().split(/\s+/);let sh=shuffle(w.map((t,k)=>({t,k})));if(sh.length>2&&sh.every((x,i)=>x.k===i))sh=sh.reverse();
    S.x={w,pool:sh,line:[],tries:0,state:''}},
  view(S){const X=S.x,it=S.items[S.i];
    return `<div class="sg-card"><div class="sg-sub">Wie sagst du das auf Englisch?</div><div class="sg-q">${esc(it.de)}</div>
    <div class="sg-line ${X.state}" aria-label="Dein Satz">${X.line.map(p=>`<button class="sg-t s" data-sg="back" data-k="${p.k}" ${X.state==='ok'?'disabled':''}>${esc(p.t)}</button>`).join('')}</div>
    ${X.state==='ok'?`${sayBtn(it.en)}<div class="sg-fb ok">Richtig!</div><button class="sg-btn main" data-sg="next">Weiter</button>`
    :`<div class="sg-tiles">${X.pool.filter(p=>!X.line.includes(p)).map((p,i)=>`<button class="sg-t s" data-sg="put" data-k="${p.k}" style="--i:${i}">${esc(p.t)}</button>`).join('')}</div>
    <div class="sg-fb ${X.state==='no'?'no':''}" aria-live="polite">${X.state==='no'?(X.tries>=2?'Die Lösung: '+esc(it.en):'Noch nicht ganz. Tippe ein Wort an, um es zurückzunehmen.'):'Tippe die Wörter in der richtigen Reihenfolge an.'}</div>
    ${X.tries>=2?'<button class="sg-btn main" data-sg="next">Weiter</button>':''}`}</div>`},
  act(S,a,d){const X=S.x,it=S.items[S.i];if(a==='next'){next(S);return}if(X.state==='ok')return;
    if(a==='put'){const p=X.pool.find(p=>p.k===+d.k);if(p&&!X.line.includes(p)){X.line.push(p);X.state=''}
      if(X.line.length===X.pool.length){const got=norm(X.line.map(p=>p.t).join(' ')),ok=got===norm(it.en)||alts(it.en).includes(got);
        if(ok){X.state='ok';if(X.tries)miss(S,it);speak(it.en)}else{X.tries++;X.state='no';miss(S,it)}}
      paint(S)}
    if(a==='back'){const n=X.line.findIndex(p=>p.k===+d.k);if(n>=0){X.line.splice(n,1);X.state='';paint(S)}}}};
/* ---------- Unregelmäßige Verben ---------- */
GAMES.verben={pick:(a,o)=>pickN(a.filter(x=>x.inf&&x.past&&x.pp),o,10),manualEnd:true,
  view(S){const X=S.x,it=X.it;
    return `<div class="sg-card"><div class="sg-sub">Bilde die zwei Formen.</div><div class="sg-q">${esc(it.inf)} <span class="sg-sub">· ${esc(it.de)}</span></div>${sayBtn(it.inf)}
    <div class="sg-in"><label>Simple Past<input id="sg-v1" class="${X.st?(X.r1?'ok':'no'):''}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" ${X.st==='done'?'readonly':''} value="${esc(X.v1||'')}"></label>
    <label>Past Participle<input id="sg-v2" class="${X.st?(X.r2?'ok':'no'):''}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" ${X.st==='done'?'readonly':''} value="${esc(X.v2||'')}"></label></div>
    <div class="sg-fb ${X.st==='done'?'ok':X.st==='no'?'no':''}" aria-live="polite">${X.st==='done'?'Richtig: '+esc(it.inf+' – '+it.past+' – '+it.pp):X.st==='no'?'Noch nicht. Richtig wäre: '+esc(it.past+' · '+it.pp)+'. Das Verb kommt gleich noch einmal.':'Schreib beide Formen und tippe auf Prüfen.'}</div>
    ${X.st?'<button class="sg-btn main" data-sg="next">Weiter</button>':'<button class="sg-btn main" data-sg="check">Prüfen</button>'}</div>`},
  after(S){const X=S.x;if(!X.st){const f=S.el.querySelector('#sg-v1');f&&f.focus()}},
  act(S,a){const X=S.x,it=X.it;
    if(a==='check'){const v1=S.el.querySelector('#sg-v1').value,v2=S.el.querySelector('#sg-v2').value;X.v1=v1;X.v2=v2;X.r1=same(it.past,v1);X.r2=same(it.pp,v2);
      if(X.r1&&X.r2){X.st='done';S.q.shift();if(!X.tried)S.first++}else{X.st='no';X.tried=true;miss(S,it);S.q.push(S.q.shift())}
      if(X.st==='done')speak(it.inf+', '+it.past.split('/')[0]+', '+it.pp.split('/')[0]);paint(S);return}
    if(a==='next'){S.i=S.total-S.q.length;if(!S.q.length){S.i=S.total;finish(S);return}S.x={st:'',tried:false,it:S.q[0]};paint(S)}},
  enter(S,e){const X=S.x;if(!X)return;e.preventDefault();const b=S.el.querySelector('[data-sg="'+(X.st?'next':'check')+'"]');b&&b.click()}};
GAMES.verben.init=function(S){S.q=S.items.slice();S.x={st:'',tried:false,it:S.q[0]}};

root.SabineSpiele={start,stop,parseVerben,speak,games:Object.keys(GAMES),titles:TITLES};
})(window);
