/* ESTELA · arranque, bucle principal, sonido, tema y autoguardado */
'use strict';
(() => {
  const U = E.U, UI = E.UI;

  /* ---------- sonido (WebAudio sintetizado) ---------- */
  E.SND = (() => {
    let ac = null;
    const ok = () => E.G && E.G.settings.sound;
    const ctx = () => { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } } return ac; };
    const tone = (f, t0, dur, vol = 0.08, type = 'sine') => { const c = ctx(); if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, c.currentTime + t0); g.gain.linearRampToValueAtTime(vol, c.currentTime + t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur); o.connect(g); g.connect(c.destination); o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.05); };
    return {
      click: () => { if (ok()) tone(1800, 0, 0.03, 0.012, 'triangle'); },
      chime: () => { if (!ok()) return; tone(784, 0, 1.4, 0.07); tone(587, 0.42, 1.8, 0.07); },
      alarm: (warn) => { if (!ok()) return; for (let i = 0; i < (warn ? 4 : 2); i++) { tone(warn ? 950 : 700, i * 0.32, 0.18, 0.06, 'square'); } },
      good: () => { if (ok()) { tone(660, 0, 0.25, 0.05); tone(990, 0.12, 0.4, 0.05); } }
    };
  })();

  /* ---------- tema ---------- */
  E.applyTheme = (th) => {
    E.themeNow = th;
    if (th === 'light') document.documentElement.dataset.skin = 'light'; else delete document.documentElement.dataset.skin;
    E.MAP.setTheme(th);
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = th === 'light' ? '#e9e1cf' : '#070c16';
    try { localStorage.setItem('estela.theme', th); } catch (e) { }
  };

  /* ---------- inicio y salida de partida ---------- */
  E.startGame = (G, isNew) => {
    E.SAVE.migrate(G);
    E.G = G;
    if (isNew && E.themeNow) G.settings.theme = E.themeNow;
    E.UIS.cab = {};
    E.ST.required(G);
    G.routes.forEach(r => E.D.routeDemand(G, r));
    UI.$('#title').classList.add('hidden');
    UI.$('#title').innerHTML = '';
    UI.$('#app').classList.remove('hidden');
    E.applyTheme(G.settings.theme || 'dark');
    E.MAP.resize();
    E.MAP.clearCache();
    E.MAP.sel = null;
    E.HUD.build();
    const h = E.AP[G.airline.home];
    E.MAP.focus(h.lon, h.lat, window.innerWidth < 700 ? 7 : 6);
    UI.close();
    if (isNew) {
      G.speed = 0;
      E.SAVE.save(G, 'auto');
      // en celular el mapa queda a la vista: la bienvenida propone la primera misión
      setTimeout(() => { if (!UI.mobile()) UI.root('home'); E.MOD.welcome(); }, 350);
    } else {
      G.speed = 0;
      // al volver: resumen de la última sesión y lo que espera ahora
      if (!E.sessionSummary()) UI.toast('Partida cargada · ' + U.fmtDate(G.t), 'good');
    }
    G.sess = E.sessSnap(G);
    E.HUD.speedUI();
  };
  E.toTitle = () => {
    UI.close();
    UI.modals.slice().forEach(m => m.close());
    E.G = null;
    E.NG.title();
  };

  /* ---------- notificaciones ---------- */
  let lastToast = 0;
  E.bus.on('inbox', (m) => {
    if (!E.G) return;
    const now = performance.now();
    if (['Vuelo cancelado', 'Turbulencia severa'].includes(m.title)) return;
    if (/^(Misión cumplida|Logro)/.test(m.title)) return; // ya tienen su festejo
    if (m.kind === 'info' && m.title !== 'Ruta creada') return;
    if (now - lastToast < 1200) return;
    lastToast = now;
    UI.toast(`<b>${U.esc(m.title)}</b> · ${U.esc(m.text.length > 90 ? m.text.slice(0, 88) + '…' : m.text)}`, m.kind === 'bad' ? 'bad' : m.kind === 'warn' ? 'warn' : m.kind === 'good' ? 'good' : '', m.kind === 'bad' || m.kind === 'warn' ? 'alert' : 'check');
  });
  /* ---------- festejos: misiones y logros ---------- */
  const stampQ = [];
  let stampOn = false;
  const stampNext = () => {
    if (stampOn || !stampQ.length) return;
    stampOn = true;
    const x = stampQ.shift();
    const el = UI.$('#stamp');
    el.innerHTML = `<div class="stamp ${x.cls}">${UI.icon(x.icon)}<b>${x.k}</b><span>${U.esc(x.t)}</span>${x.amt ? `<em>+${U.money(x.amt)}</em>` : ''}</div>`;
    E.SND.good();
    setTimeout(() => { el.innerHTML = ''; stampOn = false; stampNext(); }, 2300);
  };
  E.stamp = (x) => { stampQ.push(x); if (stampQ.length > 3) stampQ.shift(); stampNext(); };
  E.bus.on('achievement', (a) => { E.stamp({ k: 'Logro desbloqueado', t: a.n, icon: 'trophy', cls: 'ach' }); });
  E.bus.on('mission', (x) => { if (!E.G) return; E.stamp({ k: '¡Misión cumplida!', t: x.m.t, amt: x.amt, icon: 'check', cls: 'mis' }); });
  E.bus.on('contract', (x) => { if (E.G && x.ok) E.stamp({ k: 'Contrato cumplido', t: x.c.title + (E.G.ct.streak > 1 ? ` · racha ${E.G.ct.streak}` : ''), amt: x.amt, icon: 'flag', cls: 'mis' }); });
  E.bus.on('contract:offer', (o) => { if (E.G) setTimeout(() => UI.toast(`<b>Nueva oferta:</b> ${U.esc(o.title)} · +${U.money(o.reward * E.CT.bonus(E.G))}`, '', 'flag'), 400); });
  E.bus.on('rival', (x) => { if (E.G && x.lead === 'me') E.stamp({ k: `¡Superaste a ${E.G.rival.name}!`, t: 'Más pasajeros que tu rival este mes', icon: 'trophy', cls: 'ach' }); });
  E.bus.on('record', (x) => { if (E.G) setTimeout(() => UI.toast(`<b>Récord:</b> tu mejor mes, ${U.signed(x.v)}`, 'good', 'star'), 1200); });
  E.bus.on('research', (r) => { E.SND.good(); });
  // cierre de mes: autoguardado y un resumen corto para marcar el ritmo
  E.bus.on('month', () => {
    const G = E.G; if (!G) return;
    E.SAVE.save(G, 'auto');
    const L = G.fin.hist[G.fin.hist.length - 1];
    if (!L || (!L.fl && !G.fleet.length)) return;
    const p = E.EC.profitOf(L), lf = L.seats ? L.pax / L.seats : 0;
    setTimeout(() => UI.toast(`<b>Cierre de ${U.MESL[U.month(L.t)]}:</b> <span class="${p >= 0 ? 'good' : 'bad'}">${U.signed(p)}</span> · ${U.n0(L.pax)} pax · ocupación ${U.pct(lf)}`, p >= 0 ? 'good' : 'bad', 'chart'), 250);
  });
  let saveWarned = false;
  E.bus.on('saveFail', () => { if (!saveWarned) { saveWarned = true; UI.toast('No se pudo guardar: el almacenamiento del navegador está lleno. Exportá la partida desde Ajustes.', 'bad', 'save'); } });

  /* ---------- bucle principal ---------- */
  let last = performance.now(), hudT = 0, refT = 0, mapT = 0, saveT = performance.now(), overShown = false;
  const frame = (now) => {
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    const G = E.G;
    if (G) {
      if (!G.over) {
        const blocked = E.CK.active();
        if (G.speed && !blocked) {
          try { E.ENG.advance(G, dt * E.SPEEDS[G.speed]); } catch (e) { console.error(e); G.speed = 0; E.HUD.speedUI(); UI.toast('Error de simulación: ' + e.message, 'bad'); }
        }
        if (G.ev.queue.length && !UI.modals.length) E.MOD.nextEvent();
        else if (E.MOD.pendingYear && !UI.modals.length && !E.CK.active()) E.MOD.yearReport();
        if (G.ev.emq && G.ev.emq.length && !E.CK.active() && !UI.modals.length) E.CK.checkQueue();
      }
      if (G.over && !overShown) { overShown = true; E.SAVE.remove('auto'); E.MOD.gameOver(); }
      if (!G.over) overShown = false;
      E.HUD.follow();
      if (now - hudT > 200) { hudT = now; E.HUD.update(); }
      if (now - refT > 2500) { refT = now; UI.refresh(); }
      if (now - saveT > 90000 && !G.over) { saveT = now; E.SAVE.save(G, 'auto'); }
    }
    // con la hoja tapando todo el mapa (celular) se redibuja poco: ahorra batería
    const covered = !!G && UI.covers();
    E.MAP.covered = covered;
    if (!covered || now - mapT > 400) { mapT = now; E.MAP.render(G, now); }
    requestAnimationFrame(frame);
  };

  /* ---------- arranque ---------- */
  const boot = () => {
    E.MAP.init(UI.$('#map'));
    // sin preferencia guardada, sigue el tema del sistema o del visor
    const host = document.documentElement.dataset.theme;
    let th = host === 'light' || (!host && window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
    try { th = localStorage.getItem('estela.theme') || th; } catch (e) { }
    E.applyTheme(th);
    E.NG.title();
    requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', () => { if (document.hidden && E.G && !E.G.over) E.SAVE.save(E.G, 'auto'); });
    window.addEventListener('pagehide', () => { if (E.G && !E.G.over) E.SAVE.save(E.G, 'auto'); });
    window.addEventListener('resize', U.debounce(() => { if (E.G) { E.HUD.build(); UI.refresh(true); UI.insets(); } }, 300));
    let framed = true; try { framed = window.self !== window.top; } catch (e) { }
    E.framed = framed;
    if (!framed && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { });
  };
  // conserva la partida si la página se actualiza mientras está abierta
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) { try { hot.snapshot(() => (E.G && !E.G.over ? { save: E.SAVE.exportText(E.G) } : {})); } catch (e) { } }
  const start = (data) => {
    boot();
    if (data && data.save) { try { E.startGame(E.SAVE.importText(data.save)); } catch (e) { } }
  };
  const go = () => { if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {}); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
