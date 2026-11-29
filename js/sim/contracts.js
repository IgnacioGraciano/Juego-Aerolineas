/* ESTELA · contratos y oportunidades con tiempo límite: eventos en ciudades, contratos corporativos y desafíos de puntualidad */
'use strict';
E.CT = (() => {
  const U = E.U;
  const CT = {};
  const EVENTS = [
    { n: 'Final de fútbol', k: 'Deportes', y: 1950 }, { n: 'Festival de música', k: 'Cultura', y: 1967 }, { n: 'Congreso médico internacional', k: 'Negocios', y: 1950 },
    { n: 'Gran Premio de automovilismo', k: 'Deportes', y: 1950 }, { n: 'Feria internacional de comercio', k: 'Negocios', y: 1950 }, { n: 'Cumbre de presidentes', k: 'Política', y: 1950 },
    { n: 'Carnaval', k: 'Turismo', y: 1950, m: [1] }, { n: 'Temporada de esquí', k: 'Turismo', y: 1950, m: [0, 6, 11] }, { n: 'Juegos regionales', k: 'Deportes', y: 1950 },
    { n: 'Feria del libro', k: 'Cultura', y: 1950 }, { n: 'Salón aeronáutico', k: 'Negocios', y: 1950, m: [5, 6] }, { n: 'Conferencia tecnológica', k: 'Negocios', y: 1985 }
  ];
  CT.init = (G) => { G.ct = { offers: [], active: [], next: G.t + 24 * U.randi(8, 14), done: 0, failed: 0, streak: 0, best: 0 }; return G.ct; };
  // base de los premios: crece con la facturación, pero menos que proporcional (una aerolínea grande no recibe fortunas)
  const scale = (G) => 120e3 * G.econ.cpi * Math.pow(Math.max(0.6e6 * G.econ.cpi, E.X.scale(G)) / (1e6 * G.econ.cpi), 0.6);
  const nice = (v) => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1)); return Math.round(v / p) * p; };
  CT.bonus = (G) => 1 + 0.1 * Math.min(5, G.ct.streak);
  CT.list = (G) => G.ct ? G.ct.offers.concat(G.ct.active) : [];
  CT.at = (G, iata) => CT.list(G).filter(c => c.iata === iata);

  /* ----- generación ----- */
  const genEvent = (G) => {
    const bases = Object.keys(G.bases);
    const rng = Math.max(1500, ...G.fleet.map(a => E.AC[a.type].rng)) * 0.9;
    const mo = U.month(G.t);
    const served = new Set(G.routes.flatMap(r => [r.a, r.b]));
    const cands = E.AIRPORTS.filter(a => !G.bases[a.iata] && a.size >= 2 && !E.X.isClosed(G, a.iata) && bases.some(b => U.dist(E.AP[b], a) < rng && U.dist(E.AP[b], a) > 150 && E.R.allowed(G, b, a.iata).ok) && !CT.at(G, a.iata).length);
    if (!cands.length) return null;
    // la mitad de las veces, un destino que ya volás (fácil); si no, uno nuevo que obliga a abrir ruta
    const pool = U.chance(0.5) ? cands.filter(a => served.has(a.iata)) : cands.filter(a => !served.has(a.iata));
    const ap = U.wpick(pool.length ? pool : cands, a => a.pop * (1 + a.tour + a.biz));
    const ev = U.pick(EVENTS.filter(e => e.y <= U.year(G.t) && (!e.m || e.m.includes(mo))));
    const days = U.randi(14, 28);
    const need = U.clamp(Math.round(days / 7 * U.randi(3, 5)), 4, 20);
    const reward = nice(scale(G) * (0.8 + need * 0.06));
    return { kind: 'event', title: `${ev.n} en ${ap.city}`, tag: ev.k, iata: ap.iata, need, days, reward, rep: 1.5,
      text: `Durante ${days} días la demanda hacia ${ap.city} sube 50%. El comité organizador paga ${U.money(reward)} si operás ${need} vuelos desde o hacia ${ap.iata}.`, boost: 1.5 };
  };
  const genCorp = (G) => {
    const rs = G.routes.filter(r => E.FL.routeFreq(G, r) > 0 && r.stats.hist.length >= 2 && !CT.list(G).some(c => c.key === r.key));
    if (!rs.length) return null;
    const r = U.pick(rs);
    const wk = r.stats.hist.slice(-2).reduce((s, w) => s + w.pax, 0) / 2;
    if (wk < 50) return null;
    const days = U.randi(21, 35);
    const need = nice(wk * days / 7 * U.rand(1.12, 1.25));
    const reward = nice(scale(G) * 1.3);
    const co = U.pick(['Una petrolera', 'Un banco', 'Una automotriz', 'Una minera', 'Un laboratorio', 'Una cadena hotelera', 'Una constructora']);
    return { kind: 'corp', title: `Contrato corporativo ${r.a}–${r.b}`, tag: 'Negocios', iata: r.b, key: r.key, a: r.a, b: r.b, need, days, reward, rep: 1, penalty: nice(reward * 0.25),
      text: `${co} quiere mover a su gente entre ${E.AP[r.a].city} y ${E.AP[r.b].city}: ${U.n0(need)} pasajeros en ${days} días (hoy llevás unos ${U.n0(wk)} por semana). Paga ${U.money(reward)}; si no cumplís, multa de ${U.money(nice(reward * 0.25))}.` };
  };
  const genOtp = (G) => {
    if (G.stats.flights < 200 || CT.list(G).some(c => c.kind === 'otp')) return null;
    const need = U.clamp(Math.round((Math.max(0.84, G.rep.otp + 0.02)) * 100) / 100, 0.84, 0.95);
    const days = 30;
    const reward = nice(scale(G) * 1.1);
    return { kind: 'otp', title: 'Sello de puntualidad', tag: 'Reputación', iata: E.X.mainBase(G), need, days, reward, rep: 2,
      text: `Una consultora de viajes premia a las aerolíneas puntuales: terminá los próximos ${days} días con ${U.pct(need)} de puntualidad o más (hoy ${U.pct(G.rep.otp)}). Paga ${U.money(reward)} y mejora tu imagen.` };
  };
  CT.generate = (G) => {
    const k = U.wpick([{ f: genEvent, w: 5 }, { f: genCorp, w: 3 }, { f: genOtp, w: 1.5 }], x => x.w);
    const o = k && k.f(G);
    if (!o) return null;
    o.id = U.uid(G, 'k');
    o.expires = G.t + 24 * 7;
    o.prog = 0;
    o.eventUntil = o.kind === 'event' ? G.t + 24 * (7 + o.days) : 0;
    // el evento ocurre aunque no aceptes: más demanda hacia esa ciudad
    if (o.boost) E.X.mod(G, { k: 'demand', scope: { iata: o.iata }, v: o.boost, days: 7 + o.days, label: o.title });
    G.ct.offers.push(o);
    E.X.inbox(G, 'Nueva oferta: ' + o.title, o.text, 'info');
    E.bus.emit('contract:offer', o);
    return o;
  };

  /* ----- aceptar, rechazar, progreso ----- */
  CT.accept = (G, id) => {
    const o = G.ct.offers.find(x => x.id === id); if (!o) return { ok: false, why: 'La oferta ya no está disponible' };
    if (G.ct.active.length >= 3) return { ok: false, why: 'Tenés 3 contratos en curso: cumplí alguno primero' };
    G.ct.offers = G.ct.offers.filter(x => x !== o);
    o.start = G.t; o.until = G.t + o.days * 24; o.prog = 0;
    G.ct.active.push(o);
    return { ok: true, c: o };
  };
  CT.decline = (G, id) => { G.ct.offers = G.ct.offers.filter(x => x.id !== id); };
  CT.onLeg = (G, o, d, pax) => {
    if (!G.ct || !G.ct.active.length) return;
    G.ct.active.forEach(c => {
      if (c.kind === 'event' && (o === c.iata || d === c.iata)) c.prog++;
      else if (c.kind === 'corp' && E.D.mkey(o, d) === c.key) c.prog += pax;
    });
    G.ct.active.slice().forEach(c => { if (c.kind !== 'otp' && c.prog >= c.need) CT.finish(G, c, true); });
  };
  CT.progress = (G, c) => c.kind === 'otp' ? U.clamp((G.t - c.start) / (c.until - c.start), 0, 1) : U.clamp(c.prog / c.need, 0, 1);
  CT.finish = (G, c, ok) => {
    G.ct.active = G.ct.active.filter(x => x !== c);
    if (ok) {
      const amt = Math.round(c.reward * CT.bonus(G) / 1e3) * 1e3;
      E.X.cash(G, amt, 'other'); E.X.rep(G, 'image', c.rep);
      G.ct.done++; G.ct.streak++; G.ct.best = Math.max(G.ct.best, G.ct.streak);
      E.X.inbox(G, 'Contrato cumplido: ' + c.title, `Cobraste ${U.money(amt)}${G.ct.streak > 1 ? ` (racha de ${G.ct.streak})` : ''}.`, 'good');
      E.bus.emit('contract', { c, ok, amt });
    } else {
      if (c.penalty) E.X.cash(G, -c.penalty, 'other');
      E.X.rep(G, 'image', -2);
      G.ct.failed++; G.ct.streak = 0;
      E.X.inbox(G, 'Contrato incumplido: ' + c.title, c.penalty ? `Pagaste una multa de ${U.money(c.penalty)} y la imagen sufrió.` : 'No llegaste a tiempo. La imagen sufrió un poco y se cortó la racha.', 'bad');
      E.bus.emit('contract', { c, ok });
    }
  };

  CT.daily = (G) => {
    if (!G.ct) CT.init(G);
    const C = G.ct;
    C.offers = C.offers.filter(o => o.expires > G.t);
    C.active.slice().forEach(c => {
      if (G.t < c.until) return;
      if (c.kind === 'otp') CT.finish(G, c, G.rep.otp >= c.need);
      else CT.finish(G, c, c.prog >= c.need);
    });
    if (G.settings.contracts === false || G.over) return;
    if (G.t >= C.next && C.offers.length < 2 && G.routes.length && G.stats.flights >= 20) {
      CT.generate(G);
      C.next = G.t + 24 * U.randi(12, 24);
    }
  };
  return CT;
})();
