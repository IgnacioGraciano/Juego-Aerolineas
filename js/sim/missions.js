/* ESTELA · misiones cortas: metas de pocos minutos con premio, para enganchar desde el primer vuelo */
'use strict';
E.MIS = (() => {
  const U = E.U;
  const MIS = {};
  const flying = (G) => G.routes.filter(r => E.FL.routeFreq(G, r) > 0);
  const pax = (G) => G.stats.pax;
  // cada misión: t (título), d (pista), v(G) valor actual, goal(G, base) meta, abs (meta absoluta: si ya está cumplida al activarse, se saltea), a (acción de la interfaz), k (multiplicador del premio)
  MIS.LIST = [
    { id: 'route1', t: 'Abrí tu primera ruta', d: 'Elegí un destino recomendado y asigná un avión: un toque.', i: 'route', v: G => flying(G).length, goal: () => 1, abs: true, a: 'suggest', k: 1 },
    { id: 'fly10', t: 'Operá 10 vuelos', d: 'Con el tiempo corriendo, tus aviones despegan solos.', i: 'plane', v: G => G.stats.flights, goal: (G, b) => b + 10, a: 'speedUp', k: 0.6 },
    { id: 'route2', t: 'Abrí una segunda ruta', d: 'Más destinos, más pasajeros. Si no tenés aviones libres, conseguí uno.', i: 'route', v: G => flying(G).length, goal: () => 2, abs: true, a: 'suggest', k: 1 },
    { id: 'price', t: 'Ajustá una tarifa', d: 'Abrí una ruta → Tarifas. Con ocupación muy alta, estás cobrando poco.', i: 'tag', v: G => G.flags.priced || 0, goal: (G, b) => b + 1, a: 'openPrices', k: 0.6 },
    { id: 'pax10k', t: 'Transportá 10.000 pasajeros', d: 'Cuentan los pasajeros desde que empieza la misión.', i: 'users', v: pax, goal: (G, b) => b + 10000, a: 'speedUp', k: 1 },
    { id: 'fleet', t: 'Sumá un avión a la flota', d: 'El mercado de usados entrega en 1 a 3 semanas; el leasing nuevo, en 5 a 9.', i: 'plane', v: G => G.fleet.length + G.orders.length, goal: (G, b) => b + 1, a: 'openUsed', k: 1.4 },
    { id: 'profit', t: 'Cerrá un mes con ganancia', d: 'Rutas llenas, aviones trabajando y costos bajo control.', i: 'dollar', v: G => G.fin.hist.filter(m => E.EC.profitOf(m) > 0).length, goal: (G, b) => b + 1, a: 'openFinance', k: 1.2 },
    { id: 'lf80', t: 'Llená una ruta al 80%', d: 'Ajustá frecuencia o precio hasta superar el 80% de ocupación.', i: 'chart', v: G => flying(G).some(r => r.dem && r.dem.lfAll >= 0.8) ? 1 : 0, goal: () => 1, abs: true, a: 'openRoutes', k: 0.8 },
    { id: 'research', t: 'Iniciá una investigación', d: 'La I+D abarata costos y habilita productos nuevos.', i: 'flask', v: G => Object.keys(G.research.done).length + (G.research.cur ? 1 : 0), goal: (G, b) => b + 1, a: 'openResearch', k: 0.8 },
    { id: 'routes4', t: 'Operá 4 rutas', d: 'Una red chica pero firme amortigua las crisis.', i: 'route', v: G => flying(G).length, goal: () => 4, abs: true, a: 'suggest', k: 1.5 },
    { id: 'pax100k', t: 'Transportá 100.000 pasajeros', d: 'Desde que empieza la misión. Acelerá el tiempo y dejá que la red trabaje.', i: 'users', v: pax, goal: (G, b) => b + 100000, a: 'speedUp', k: 2 },
    { id: 'fleet6', t: 'Llegá a 6 aviones', d: 'Pedidos incluidos. Familias iguales comparten tripulación y repuestos.', i: 'plane', v: G => G.fleet.length + G.orders.length, goal: () => 6, abs: true, a: 'openBuy', k: 2 }
  ];
  MIS.byId = (id) => MIS.LIST.find(m => m.id === id);
  MIS.init = (G) => { G.miss = { i: 0, b: null, done: 0, total: 0, gen: null, lastKind: null }; return G.miss; };

  /* ----- misiones generadas: cuando termina la serie fija, aparecen sin fin a la medida de la empresa ----- */
  const nice = (v) => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1)); return Math.round(v / p) * p; };
  const lastPax = (G) => { const h = G.fin.hist.slice(-3); return h.length ? h.reduce((s, m) => s + m.pax, 0) / h.length : 0; };
  const regions = (G) => new Set(E.X.destinations(G).map(i => E.AP[i].region)).size;
  MIS.KINDS = {
    pax: { i: 'users', a: 'speedUp', ok: G => lastPax(G) > 0, make: G => { const n = nice(Math.max(20000, lastPax(G) * 1.3)); return { t: `Transportá ${U.n0(n)} pasajeros`, d: 'Desde que empieza la misión. Más frecuencias en las rutas llenas ayudan.', goal: n, rel: true }; }, v: G => G.stats.pax },
    fleet: { i: 'plane', a: 'openUsed', ok: () => true, make: G => ({ t: 'Sumá 2 aviones a la flota', d: 'Compra, leasing o usados. Los pedidos cuentan.', goal: 2, rel: true }), v: G => G.fleet.length + G.orders.length },
    routes: { i: 'route', a: 'suggest', ok: () => true, make: G => ({ t: 'Abrí 2 rutas nuevas', d: 'Que tengan avión asignado. Las recomendadas abren y asignan en un toque.', goal: 2, rel: true }), v: G => G.routes.filter(r => E.FL.routeFreq(G, r) > 0).length },
    month: { i: 'dollar', a: 'openFinance', ok: G => G.fin.hist.length >= 2, make: G => { const best = Math.max(0, ...G.fin.hist.slice(-6).map(m => E.EC.profitOf(m))); const y = nice(Math.max(E.X.scale(G) * 0.04, best * 1.1)); return { t: `Cerrá un mes con más de ${U.money(y)}`, d: 'Ganancia del mes completo. Ajustá precios y cortá rutas que pierden.', goal: 1, y, abs: true }; }, v: (G, m) => G.fin.hist.filter(h => h.t > m.since && E.EC.profitOf(h) >= m.y).length },
    region: { i: 'globe', a: 'suggest', ok: G => regions(G) < 7 && G.fleet.some(a => E.AC[a.type].rng > 2500), make: G => ({ t: 'Volá a una región nueva', d: 'Un destino en otro continente: necesitás alcance y, en bimotores, ETOPS.', goal: regions(G) + 1, abs: true }), v: regions },
    rep: { i: 'star', a: 'openService', ok: G => G.rep.overall < 90, make: G => { const g = Math.min(92, Math.ceil(G.rep.overall + 3)); return { t: `Llevá la reputación a ${g}`, d: 'Servicio, puntualidad, seguridad y marca suman.', goal: g, abs: true }; }, v: G => G.rep.overall },
    otp: { i: 'clock', a: 'openRoutes', ok: G => G.rep.otp < 0.9 && G.stats.flights > 300, make: G => ({ t: 'Puntualidad del 90%', d: 'Bajá frecuencias en rutas sin colchón y usá un cost index más alto.', goal: 90, abs: true }), v: G => G.rep.otp * 100 },
    contract: { i: 'flag', a: 'openContracts', ok: G => G.settings.contracts !== false, make: G => ({ t: 'Cumplí un contrato', d: 'Aceptá una oferta del panel de contratos y completala a tiempo.', goal: 1, rel: true }), v: G => (G.ct ? G.ct.done : 0) },
    rival: { i: 'trophy', a: 'openHome', ok: G => G.rival && G.rival.pax > 0 && G.rival.lead === 'them', make: G => ({ t: `Superá a ${G.rival.name}`, d: 'En pasajeros de un mes completo.', goal: 100, abs: true }), v: G => G.rival && G.rival.pax ? (G.fin.hist.length ? G.fin.hist[G.fin.hist.length - 1].pax : 0) / G.rival.pax * 100 : 0 },
    research: { i: 'flask', a: 'openResearch', ok: G => Object.keys(G.research.done).length < E.RESEARCH.length, make: G => ({ t: 'Completá una investigación', d: 'Elegí la que más te conviene en I+D.', goal: 1, rel: true }), v: G => Object.keys(G.research.done).length }
  };
  MIS.generate = (G) => {
    const ks = Object.keys(MIS.KINDS).filter(k => k !== G.miss.lastKind && MIS.KINDS[k].ok(G));
    const k = U.pick(ks.length ? ks : ['fleet']);
    const K = MIS.KINDS[k];
    const g = Object.assign({ kind: k, since: G.t }, K.make(G));
    g.amt = nice(150e3 * G.econ.cpi * Math.pow(Math.max(0.6e6 * G.econ.cpi, E.X.scale(G)) / (1e6 * G.econ.cpi), 0.6) * (k === 'month' || k === 'rival' || k === 'region' ? 1.5 : 1));
    G.miss.gen = g; G.miss.lastKind = k;
    return g;
  };
  // misión generada lista para usar (las funciones no se guardan: se reconstruyen por tipo)
  const hydrate = (G, g) => {
    const K = MIS.KINDS[g.kind];
    return { id: 'gen-' + g.kind, gen: true, t: g.t, d: g.d, i: K.i, a: K.a, amt: g.amt, abs: !!g.abs, v: (GG) => K.v(GG, g), goal: (GG, b) => g.rel ? b + g.goal : g.goal };
  };
  MIS.cur = (G) => {
    if (!G.miss) return null;
    if (G.miss.i < MIS.LIST.length) return MIS.LIST[G.miss.i];
    if (G.settings.missions === false) return null;
    if (!G.miss.gen) MIS.generate(G);
    return hydrate(G, G.miss.gen);
  };
  MIS.label = (G) => G.miss.i < MIS.LIST.length ? `Misión ${G.miss.i + 1} de ${MIS.LIST.length}` : `Misión ${G.miss.i + 1}`;
  // premio en dinero: escala con el capital del escenario, con piso y techo
  MIS.reward = (G, m) => {
    if (m.gen) return m.amt;
    const scn = E.SCN[G.scn] || E.SCN.free;
    return Math.round(U.clamp(scn.cash * 0.012, 150e3, 1.5e6) * (m.k || 1) * G.econ.cpi / 1e4) * 1e4;
  };
  MIS.progress = (G) => {
    const m = MIS.cur(G); if (!m) return null;
    const b = G.miss.b == null ? m.v(G) : G.miss.b;
    const goal = m.goal(G, b), v = m.v(G);
    const start = m.abs ? 0 : b;
    return { m, v, goal, frac: U.clamp((v - start) / Math.max(1e-9, goal - start), 0, 1), cur: U.clamp(v - start, 0, goal - start), need: goal - start };
  };
  // revisa la misión activa; devuelve la misión cumplida (o null)
  MIS.check = (G) => {
    if (!G.miss) MIS.init(G);
    if (G.settings.missions === false) return null;
    let guard = 0;
    while (guard++ < MIS.LIST.length + 4) {
      const m = MIS.cur(G); if (!m) return null;
      if (G.miss.b == null) {
        // al activarse fija la línea de base; si ya estaba cumplida, se saltea sin premio
        G.miss.b = m.v(G);
        if (m.abs && m.v(G) >= m.goal(G, G.miss.b)) { G.miss.i += m.gen ? 0 : 1; G.miss.b = null; if (m.gen) G.miss.gen = null; continue; }
      }
      const p = MIS.progress(G);
      if (p.v < p.goal) return null;
      const amt = MIS.reward(G, m);
      E.X.cash(G, amt, 'other');
      G.miss.i++; G.miss.b = null; G.miss.done++; G.miss.total += amt;
      if (m.gen) G.miss.gen = null;
      E.X.inbox(G, 'Misión cumplida: ' + m.t, `Premio de ${U.money(amt)} acreditado.`, 'good');
      E.bus.emit('mission', { m, amt });
      return m;
    }
    return null;
  };
  return MIS;
})();
