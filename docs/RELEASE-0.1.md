# Umbral 0.1

## Criterios del primer corte jugable

- Una partida puede empezar, recuperar el objetivo y terminar sin combate; los objetivos secundarios son opcionales.
- Hay rutas con peligros y alternativas que se abren al explorar. Fuerza, destreza y voluntad influyen en distintos tipos de resolución.
- El jugador dispone de acciones en UI y parser que convergen en el mismo motor.
- La derrota respeta la opción elegida por campaña: retirada o fin definitivo.
- Consultas y errores no avanzan el reloj. El tiempo sí desencadena reacción de NPCs y efectos programados.
- El estado de partida se guarda, incluido el historial visible, y se restaura sin recalcular las tiradas.
- La compilación autónoma no depende de red en ejecución.

## Decisiones

Las reglas de Cairn fueron simplificadas para un protagonista y una expedición corta. Se redujo el escenario original y se reorganizaron sus zonas, manteniendo los elementos de premisa de la fuente. No hay contenido narrativo generativo en ejecución ni arte IA. Los textos de presentación son paráfrasis informativas, no una trama nueva. Los efectos y condiciones se expresan como datos del paquete, las mecánicas de combate viven en la capa de expedición.

La cobertura de los tests es funcional: corpus español, resolución ambigua, visibilidad, inventario, guardado, determinismo, replay de eventos, distintas rutas de finalización, combate, peligros, compañero y derrotas. El smoke real mezcla UI y comandos, guarda/restaura y termina dos partidas.

## Después de 0.1

1. Pulir la experiencia a partir de playtesting humano: claridad del primer minuto, ritmo de exploración, variedad y sensación de agencia.
2. Extender el contrato de sistemas de rol, extraer reglas genéricas de la capa Cairn y añadir validaciones más completas del esquema de campaña.
3. Herramientas de autoría para que el contenido se pueda introducir y corregir sin tocar el motor.
4. Segunda campaña con un sistema de investigación distinto; no extender el motor mediante condicionales específicos de una historia.
