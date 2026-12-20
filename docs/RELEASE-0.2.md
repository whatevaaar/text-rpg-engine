# Umbral 0.2 — candidata a release
La primera expedición conserva el módulo reducido y su atribución. El motor sigue siendo determinista por semilla, sin LLM ni servicios externos. No se añadió una aventura, arte ni trama nueva; las descripciones, temas y desenlaces reorganizan hechos de la adaptación y estados del juego.

## Fases
- [Fase 0: línea base](UX-BASELINE.md)
- [Fase 1: interfaz](UX-PHASE-1.md)
- [Fase 2: lenguaje y capacidades](UX-PHASE-2.md)
- [Fase 3: exploración](UX-PHASE-3.md)
- [Fase 4: agencia](UX-PHASE-4.md)

## Validación
166 tests (incluye validación de referencias del paquete, replay de observaciones, equivalencia de intenciones y simulación con semillas). Browser smoke de rescate, atajo, ambigüedad, recarga, peligro, distracción y retirada. Cuatro tamaños de pantalla.
Release smoke: seis partidas sin red (390/1440 px, UI, comandos e híbrido); todas completan rescate y objetivo en 15 intervalos, con el mismo destino de reliquia y acompañante. Se verifica persistencia y ambas configuraciones de muerte en navegador. No se expone RNG al jugador.
El cierre distingue reliquia entregada de hallada, rescate real y restauración, y muestra las consecuencias de derrota. Se explica qué aportan las características en la creación guiada. El laboratorio queda secundario.

## Pendientes de aceptación
No se realizaron pruebas ciegas con cinco personas externas, ni en teléfonos físicos. Por eso se identifica como RC, no como validación humana final. La libertad del parser sigue limitada a intenciones soportadas y temas escritos; no se pretende comprensión ilimitada. La muestra de balance no permite generalizar tasas de supervivencia. La campaña sigue siendo una adaptación reducida; ampliar historia requiere texto autorizado del usuario.
