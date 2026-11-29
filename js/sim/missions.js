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
  MIS.init = (G) => { G.miss = { i: 0, b: null, done: 0, total: 0 }; return G.miss; };
  MIS.cur = (G) => (G.miss && G.miss.i < MIS.LIST.length) ? MIS.LIST[G.miss.i] : null;
  // premio en dinero: escala con el capital del escenario, con piso y techo
  MIS.reward = (G, m) => {
    const scn = E.SCN[G.scn] || E.SCN.free;
    return Math.round(U.clamp(scn.cash * 0.012, 150e3, 4e6) * (m.k || 1) * G.econ.cpi / 1e4) * 1e4;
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
    while (guard++ < MIS.LIST.length) {
      const m = MIS.cur(G); if (!m) return null;
      if (G.miss.b == null) {
        // al activarse fija la línea de base; si ya estaba cumplida, se saltea sin premio
        G.miss.b = m.v(G);
        if (m.abs && m.v(G) >= m.goal(G, G.miss.b)) { G.miss.i++; G.miss.b = null; continue; }
      }
      const p = MIS.progress(G);
      if (p.v < p.goal) return null;
      const amt = MIS.reward(G, m);
      E.X.cash(G, amt, 'other');
      G.miss.i++; G.miss.b = null; G.miss.done++; G.miss.total += amt;
      E.X.inbox(G, 'Misión cumplida: ' + m.t, `Premio de ${U.money(amt)} acreditado.`, 'good');
      E.bus.emit('mission', { m, amt });
      return m;
    }
    return null;
  };
  return MIS;
})();
