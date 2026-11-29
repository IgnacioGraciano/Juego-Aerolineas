# Estela · auditoría y plan de mejoras

Leyenda: **[C]** confirmado leyendo el código, en una simulación sin interfaz (Node) o en capturas con un iPhone 13 emulado · **[H]** hipótesis, falta probarlo en un teléfono real.

## Fase 0 · Auditoría

### (a) Los 10 mayores puntos de fricción o aburrimiento

1. **[C] Tarda mucho en llegar el primer vuelo.** Del título al primer despegue hay 4 pantallas de asistente y después Rutas → Nueva ruta → lista de 250 aeropuertos → plan → Crear → modal de asignación → slider → Asignar (unos 12 toques). La partida arranca en pausa y con la hoja tapando todo el mapa.
2. **[C] La velocidad por defecto es ×1.** Un mes de juego son 12 minutos reales. Un leasing nuevo (5 a 9 semanas) tarda entre 14 y 25 minutos reales en llegar.
3. **[C] Logros y objetivos se revisan solo a fin de mes.** El logro «Despegue» (primer vuelo) puede aparecer hasta 12 minutos reales después del vuelo.
4. **[C] No hay metas de corto plazo.** Solo están los 3 objetivos del escenario, a 6 a 15 años vista, y una guía de 5 pasos. No hay nada que cumplir en una sesión de 10 minutos.
5. **[C] Le falta respuesta visual.** La plata de cada vuelo no se ve en el mapa: el resultado vive en un número del HUD o en Finanzas. El único cierre con fanfarria es el informe anual.
6. **[C] Una vez armada la red, el juego se juega solo.** Con mantenimiento y personal automáticos, lo único que interrumpe son las crisis aleatorias (más o menos una cada 3 semanas de juego).
7. **[C] En el celu no se puede elegir el destino en el mapa.** La hoja «Nueva ruta» dice «también podés tocarlo en el mapa», pero ocupa toda la pantalla.
8. **[C] Hay profundidad que no aporta.** El centro de gravedad (Plan de vuelo) no tiene ningún efecto en la simulación y «Optimizar carga» es un botón sin consecuencia.
9. **[H] Encontrar el precio es prueba y error.** Son 4 sliders por ruta y el estimador muestra ingresos, no ganancia.
10. **[C] Algunas alertas molestan siempre.** «Investigación detenida» aparece apenas tenés 2 aviones y queda fija arriba del Resumen, sin forma de descartarla.

### (b) Problemas de uso en celular

1. **[C] Zoom al escribir en iPhone.** Los campos de texto tienen 14 px y Safari hace zoom al enfocarlos. En el artefacto, el viewport no trae `maximum-scale`.
2. **[C] Botones chicos para el pulgar.** Velocidad 32×30 px, botones chicos de 32 px, selectores segmentados de unos 28 px y el control de los sliders de 22 px. Apple recomienda 44.
3. **[C] Cerrar y volver quedan lejos del pulgar.** La ✕ y la ← están arriba, y la hoja solo se cierra arrastrando la manija o la cabecera.
4. **[C] Hay explicaciones escondidas en tooltips (`title`), que en pantalla táctil nunca se ven.** Por ejemplo, por qué una opción de servicio o de cabina está deshabilitada.
5. **[C] Cabina de emergencias en pantalla angosta.** Las dos pantallas se apilan (300 px) y la lista con temporizador queda abajo: hay que hacer scroll contra reloj.
6. **[C] Gasto de batería.** El mapa se redibuja a 60 cuadros por segundo aunque esté tapado por la hoja, y la capa de noche (28.800 píxeles) se recalcula en cada cuadro a velocidad alta.
7. **[H] El teclado puede saltar.** Los buscadores rearman la lista y vuelven a enfocar el campo en cada tecla; en iOS eso puede cerrar y reabrir el teclado.
8. **[C] Las notificaciones se pisan con la tarjeta de vuelo.** Comparten la franja inferior.

### (c) Desbalances o cosas que no se entienden

Simulación sin interfaz durante 18 a 30 meses de juego, con estrategia pasiva: no se tocan precios y en cada crisis se elige la primera opción.

1. **[C] «Tormenta perfecta» (2020) es demasiado fácil.** Sin hacer nada, la ocupación vuelve al 93% en enero de 2021 y la caja sube de $233 M a $324 M; los tres objetivos se cumplen solos.
2. **[C] «Revolución low-cost» (1995) arranca con precios demasiado bajos.** La ocupación queda clavada en 98%: el precio inicial low-cost (82% de la referencia) deja plata sobre la mesa y nada lo avisa.
3. **[C] «Al borde de la quiebra» (1989) quiebra en 8 meses si no indexás.** Es la idea del escenario, pero el único aviso es un mensaje en la bandeja.
4. **[C] «Charter regional» (1972) rinde poco.** Dos F27 dan unos $150 K por mes sobre $18 M de caja (1% mensual). Crecer depende de comprar aviones sin ninguna guía de qué conviene.
5. **[C] «Cielos abiertos» (1978) pierde plata con la red automática.** Unos $2 M por mes desde el shock del 79, sin avisos de qué rutas cerrar.
6. **[C] La contratación automática siempre toma gente «con experiencia» (al doble de costo).** Es un gasto que no se ve.
7. **[C] El centro de gravedad es decorativo.** Ver el punto 8 de (a).
8. **[H] La primera crisis de la lista (tormenta en el hub) sale mucho más seguido que las demás.** El sorteo corta en el primer éxito.

## Plan en 3 fases

### Fase 1 · Celular y primeros 15 minutos
- Partida rápida desde el título y desde el asistente.
- Misiones cortas con premio, revisadas a diario y siempre visibles en una píldora sobre el mapa.
- Rutas recomendadas con «Abrir y asignar» en un toque.
- Logros revisados a diario, velocidad inicial ×4, ganancia de cada vuelo flotando en el mapa y resumen al cerrar cada mes.
- En celular: botones de 44 px, campos de 16 px, hoja a media altura para elegir en el mapa, deslizar hacia abajo para cerrar desde cualquier parte, motivo visible de las opciones deshabilitadas, cabina sin scroll, mapa que no gasta batería tapado y +/− para las frecuencias.

### Fase 2 · «Una partida más»
- Contratos y oportunidades con tiempo límite sobre el mapa: charters, eventos deportivos y rutas subsidiadas.
- Un rival con nombre que reacciona a tus movimientos.
- Récords y de 1 a 3 estrellas por escenario.
- Misiones que se generan sin fin una vez terminada la serie inicial.
- Resumen de la sesión al volver.

### Fase 3 · Balance y claridad
- Precio sugerido por clase y aviso de rutas que pierden plata.
- Ajustar la dificultad de COVID y de la low-cost.
- Que el centro de gravedad tenga efecto real o sacarlo.
- Sorteo de crisis justo y costos automáticos visibles.
- Modo simple o avanzado en las pantallas más densas.

## Estado

- **Fase 1 · hecha.** Partida rápida, misiones, rutas recomendadas, festejos y resumen mensual. En celular: botones de 44 px, hoja a media altura y deslizar para cerrar.
- **Fase 2 · hecha.** Contratos con tiempo límite, aerolínea rival, estrellas y récords por escenario, misiones sin fin y resumen de la última sesión.
- **Fase 3 · hecha.**
  - **Precio sugerido por clase:** busca la máxima ganancia, contando el costo de cada pasajero extra y lo que deja en extras.
    - Medido en la simulación (18 meses, red automática): en «Cielos abiertos» pasa de perder $20 M al año a ganar $2 M; en «Tormenta perfecta» suma unos $12 M; en «Charter regional», en promedio de 4 partidas, de $0,64 M a $0,96 M.
  - **Alertas:** rutas que pierden plata, rutas llenas al tope y gasto de contratación automática.
  - **Escenarios:**
    - «Tormenta perfecta»: pandemia por fases más profunda y objetivos nuevos (antes se ganaba sin hacer nada y no se podían conseguir 2 o 3 estrellas).
    - Low-cost: precio inicial más alto.
    - «Al borde de la quiebra»: la bienvenida ofrece indexar tarifas y salarios.
  - **Centro de gravedad con efecto real:** hasta 1,2% de combustible.
  - **Otros:**
    - Sorteo de crisis justo.
    - Premios de contratos y misiones que crecen menos que la facturación.
    - Usados recomendados cuando no hay aviones libres.
    - Modo avanzado para el plan de vuelo: apagado en partidas nuevas, encendido en las existentes.
