# Fase 1 — Interfaz 0.2 alfa

- Escena presente y resultado completo de la última acción, no solo el último mensaje. Historial persistido, desplegable e independiente.
- Escritorio: lectura principal y herramientas en panel lateral; estado vital junto al lugar; separaciones Entorno, Mochila, Mapa, Diario y Ficha.
- Móvil: una superficie, comandos anclados, objetos y salidas próximos en la escena, vistas de herramientas en panel cerrable. Una acción cierra el panel y devuelve la atención al resultado. No hay scroll global durante el juego.
- El modo de sigilo se selecciona explícitamente y se reinicia tras desplazarse; no hay botón duplicado junto a cada salida.
- La descripción del lugar se obtiene de PlayerView, por lo que iluminarlo cambia inmediatamente lo visible sin consumir otro turno.
- El guardado sigue siendo compatible con v0.1; no cambia el motor ni el contenido.

Verificación: 148 tests unitarios existentes; smoke de dos expediciones completas (escritorio híbrido y móvil UI), recarga, diario y final; escenario reproducible en cuatro tamaños, comprobando que todo el resultado del gas esté dentro del viewport, y que el panel móvil no lo cubra. Revisión de capturas en Chromium. No equivale a prueba externa en teléfonos físicos. El contrato de acciones contextuales y el parser se abordarán en fase 2; el mapa conectado y la mejora de descripciones en fase 3.
