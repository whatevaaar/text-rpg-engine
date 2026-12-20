# Línea base de UX 0.2
La prueba `node scripts/ux-baseline.mjs` usa el HTML autónomo (generar con npm run package:html) y Chromium. Se fija una semilla únicamente mediante el harness de navegador, sin modificar la simulación ni la API de producción.

Escenarios en 320, 390, 768 y 1440 px: desambiguación sin coste, oscuridad, iluminación, gas con llama, persistencia y ausencia de errores JS. El smoke existente cubre dos rutas de rescate y el guardado del final. Los tests de motor cubren derrota configurable, atajo y autonomía de NPCs.

Línea base: han pasado los cuatro tamaños. La prueba comprueba mensajes completos en guardado, no su visibilidad: dicha condición se añade en la fase 1, ya que en la versión 0.1 el relato queda fuera de pantalla en móvil y el pie muestra solo el último mensaje.
