/* ESTELA · aerolínea rival: un competidor con nombre que crece, reacciona a tus rutas y te disputa el liderazgo */
'use strict';
E.RV = (() => {
  const U = E.U;
  const RV = {};
  // nombres ficticios por región de la base
  const NAMES = {
    SA: [['Aerolíneas Pampero', 'PM', '#2b6c8f'], ['Transandina', 'TD', '#8a3b2e'], ['Atlántida Líneas Aéreas', 'AT', '#1d6b57'], ['Vuelos Cóndor', 'VC', '#6b4a9a']],
    NA: [['NorthStar Airways', 'NS', '#23466e'], ['Pacific Crest', 'PX', '#2f7f7a'], ['Liberty Jet', 'LJ', '#a33a3a'], ['Great Plains Air', 'GP', '#8a6a2a']],
    EU: [['Iberoceánica', 'IO', '#a0392f'], ['Aero Tramontana', 'TR', '#2e5e8c'], ['Hanseatic Air', 'HA', '#1f4d4a'], ['Riviera Wings', 'RW', '#b06a1f']],
    AS: [['Jade Pacific', 'JP', '#2a7a5a'], ['Lotus Airways', 'LO', '#8c3a6b'], ['Monsoon Air', 'MO', '#3a5f8c'], ['Silk Route Air', 'SR', '#9a5a22']],
    ME: [['Falcon Gulf', 'FG', '#6b5a2a'], ['Oasis Airways', 'OA', '#2a6b6b'], ['Desert Star', 'DS', '#8c4a2a']],
    AF: [['Savanna Air', 'SV', '#7a5a1f'], ['Kilimanjaro Wings', 'KW', '#2a6b4a'], ['Atlas Airlines', 'AA', '#8c2a2a']],
    OC: [['Southern Cross Air', 'SC', '#2a4a8c'], ['Coral Airways', 'CO', '#b0503a'], ['Tasman Jet', 'TJ', '#1f6b6b']]
  };
  // pasajeros por avión y por mes según la época (aviones más grandes y más rotaciones con el tiempo)
  const perAc = (G) => U.table({ 1970: 3200, 1985: 5200, 2000: 7000, 2015: 8600, 2030: 9200 }, U.yearF(G.t));
  RV.init = (G) => {
    const home = E.AP[G.airline.home];
    const pool = NAMES[home.region] || NAMES.EU;
    const pick = pool[Math.floor(U.hash(G.airline.name + G.airline.home) * pool.length)];
    const bases = E.AIRPORTS.filter(a => a.iata !== home.iata && a.size >= 3 && (a.cc === home.cc || a.region === home.region)).sort((a, b) => (b.cc === home.cc) - (a.cc === home.cc) || b.size - a.size || b.pop - a.pop);
    const base = (bases[0] || home).iata;
    const fleet = Math.max(3, G.fleet.length + 1);
    G.rival = { name: pick[0], code: pick[1], c: pick[2], base, fleet, pax: fleet * perAc(G), hist: [], lead: null, last: G.t, moves: 0 };
    return G.rival;
  };
  // capacidad rival en una ruta tuya (si está presente)
  RV.inMarket = (G, r) => { const m = G.markets[r.key]; return m ? m.comps.find(c => c.rival) : null; };
  RV.shared = (G) => G.rival ? G.routes.filter(r => RV.inMarket(G, r)) : [];
  RV.myPax = (G) => { const h = G.fin.hist[G.fin.hist.length - 1]; return h ? h.pax : 0; };
  const news = (G, t, kind = 'warn', title) => { E.X.news(G, t); if (title) E.X.inbox(G, title, t, kind); };

  /* ----- movidas semanales ----- */
  RV.weekly = (G) => {
    if (!G.rival || G.settings.rival === false || !G.routes.length) return;
    const R = G.rival;
    const flying = G.routes.filter(r => E.FL.routeFreq(G, r) > 0);
    if (!U.chance(0.32)) return;
    const free = flying.filter(r => !RV.inMarket(G, r));
    const shared = RV.shared(G);
    const ahead = R.pax > RV.myPax(G) * 1.4; // si te saca mucha ventaja, ataca menos y crece menos
    const mv = U.wpick([
      { k: 'enter', w: free.length ? (ahead ? 1 : 3) : 0 },
      { k: 'cut', w: shared.length ? (ahead ? 1 : 2) : 0 },
      { k: 'expand', w: ahead ? 0.5 : 2 },
      { k: 'stumble', w: 1 },
      { k: 'ads', w: 1 }
    ], x => x.w);
    if (!mv) return;
    R.moves++;
    const home = E.AP[G.airline.home];
    if (mv.k === 'enter') {
      // ataca tu ruta más rentable donde todavía no vuela
      const r = free.map(r => ({ r, p: r.stats.hist.slice(-4).reduce((s, w) => s + w.rev - w.cost, 0) })).sort((a, b) => b.p - a.p)[0].r;
      const m = E.D.market(G, r.a, r.b);
      const day = r.dem ? (r.dem.mkt.y + r.dem.mkt.p + r.dem.mkt.j + r.dem.mkt.f) / 2 : 200;
      m.comps.push({ name: R.name, cap: day * 0.45, sh: 0.22, price: 0.86, q: 0.55, lf: 0.72, rival: true });
      news(G, `${R.name} empieza a volar ${E.AP[r.a].city}–${E.AP[r.b].city}, una de tus mejores rutas.`, 'warn', 'Tu rival entra a ' + r.a + '–' + r.b);
    } else if (mv.k === 'cut') {
      const r = U.pick(shared); const c = RV.inMarket(G, r);
      c.price = 0.76; c.priceUntil = G.t + 30 * 24;
      news(G, `${R.name} baja 24% sus tarifas en ${E.AP[r.a].city}–${E.AP[r.b].city} por 30 días.`, 'warn', 'Tu rival baja precios');
    } else if (mv.k === 'expand') {
      const n = R.fleet * U.rand(0.03, 0.07);
      R.fleet += n;
      news(G, `${R.name} incorpora ${Math.max(1, Math.round(n))} avión(es) a su flota y ya suma ${Math.round(R.fleet)}.`);
    } else if (mv.k === 'stumble') {
      const why = U.pick(['una huelga de pilotos', 'una falla informática en su sistema de reservas', 'una inspección que dejó aviones en tierra', 'problemas de caja']);
      R.fleet = Math.max(2, R.fleet * 0.96);
      shared.forEach(r => { const c = RV.inMarket(G, r); c.cap *= 0.5; });
      news(G, `${R.name} cancela vuelos por ${why}.${shared.length ? ' Sus pasajeros buscan alternativa en tus rutas compartidas.' : ''}`, 'good', 'Tropiezo de tu rival');
    } else if (mv.k === 'ads') {
      G.mkt.aw[home.region] = Math.max(1, G.mkt.aw[home.region] - 2);
      news(G, `${R.name} lanza una campaña publicitaria en ${E.REGIONS[home.region]}. Tu notoriedad baja un poco.`);
    }
  };

  /* ----- crecimiento y duelo mensual ----- */
  RV.monthly = (G) => {
    if (!G.rival) return;
    const R = G.rival;
    const mine = RV.myPax(G);
    // crece con la economía; acelera si te escapás y frena si te saca mucha ventaja (el duelo se mantiene vivo)
    const ratio = R.pax ? mine / R.pax : 1;
    let g = 0.01 + (G.econ.cycle - 1) * 0.2 + U.gauss() * 0.006;
    if (ratio > 1.3) g += 0.012; else if (ratio < 0.7) g -= 0.012;
    g *= E.X.modMult(G, 'demand', { region: E.AP[R.base].region });
    if (E.X.modMult(G, 'demand', {}) < 0.6) g -= 0.05; // pandemia o crisis global
    R.fleet = Math.max(2, R.fleet * (1 + g));
    R.pax = R.fleet * perAc(G) * U.clamp(E.X.modMult(G, 'demand', { region: E.AP[R.base].region }), 0.1, 1.3);
    R.hist.push({ t: G.t, me: mine, them: Math.round(R.pax) });
    if (R.hist.length > 24) R.hist.shift();
    if (!mine) return;
    const lead = mine > R.pax * 1.02 ? 'me' : mine < R.pax * 0.98 ? 'them' : R.lead;
    if (lead && lead !== R.lead) {
      const first = R.lead == null;
      R.lead = lead;
      if (!first || lead === 'me') {
        if (lead === 'me') E.X.inbox(G, '¡Superaste a ' + R.name + '!', `Este mes transportaste ${U.n0(mine)} pasajeros contra ${U.n0(R.pax)} de tu rival.`, 'good');
        else E.X.inbox(G, R.name + ' te pasó', `Tu rival transportó ${U.n0(R.pax)} pasajeros este mes, contra tus ${U.n0(mine)}.`, 'warn');
        E.bus.emit('rival', { lead, first });
      }
    }
  };
  return RV;
})();
