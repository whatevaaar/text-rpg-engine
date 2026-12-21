# Umbral v0.4 RC — ficción interactiva

Un motor de RPG en español, sin LLM en ejecución. Explora un mundo reactivo con comandos o controles contextuales; las reglas y los objetos determinan las consecuencias, no un árbol de opciones.

## Jugar

Requiere Node.js 22+ y npm:

```sh
npm ci
npm run dev
```

Abre la dirección que indica Vite. Elige **Rise of the Blood Olms**, crea tu personaje y emprende la expedición. También puedes jugar el laboratorio técnico original.

Para compilar y generar un archivo HTML autónomo:

```sh
npm run package:html
```

Abre `dist/umbral.html` en tu navegador. No requiere servidor ni conexión. El guardado se realiza en el navegador; mover el archivo a otro origen o borrar los datos del navegador puede perder esa partida.

## Acciones

Escribe comandos naturales dentro del vocabulario reconocido, o selecciona objetos y salidas en la interfaz. Ejemplos: `mirar`, `examinar mantas`, `buscar en caja de herramientas`, `encender antorcha`, `ir a [lugar]`, `hablar con [persona]`, `usar [herramienta] en [objeto]`, `atacar [adversario]`. Si un nombre es ambiguo se pide aclaración; las acciones inválidas no consumen tiempo. Las tiradas son internas.

### Alcance de v0.3

- Una adaptación reducida de CAS-2 **Rise of the Blood Olms**, con 11 zonas, objetivo principal y dos secundarios, rutas alternativas, obstáculos interactivos, NPCs, combate y desenlaces.
- Personaje de creación guiada o manual, inventario limitado, iluminación, diario con procedencia y mapa de conexiones observadas.
- Compañero autónomo con confianza y decisiones de acompañamiento, enemigos con reacciones y patrullas, peligros ambientales y efectos diferidos.
- Combate inspirado en Cairn: daño directo, protección, armadura, heridas de fuerza, salvaciones, cicatrices simplificadas; opciones de retirada o muerte definitiva.
- Guardado de estado, semilla aleatoria, eventos programados y últimas 300 entradas del relato.

La campaña no reproduce el mapa del manual ni incluye su arte. Consulta [NOTICE.md](NOTICE.md) para atribución y licencia CC BY-SA 4.0 del contenido adaptado.

## Calidad

```sh
npm run check
npx playwright install chromium
npm run test:e2e
```

El smoke básico hace dos partidas completas en Chromium (escritorio utilizando comandos y UI; móvil utilizando UI). Se puede usar un navegador externo con `CHROMIUM_PATH`. Para probar el archivo autónomo después de empaquetarlo, configura `E2E_FILE=dist/umbral.html`.

CI ejecuta las regresiones del motor, comprobación de tipos, compilación, expediciones completas, escenario de peligro y resoluciones de muerte en Chromium. No hay Sonar configurado.

## Arquitectura

- `src/engine`: estado serializable, proyección visible, reductor de eventos, tiempo, reglas y capa de expedición.
- `src/parser`: comandos en español a intenciones estructuradas; no muta el mundo.
- `src/content`: paquetes de datos, el fixture original y la primera campaña. Las interacciones especiales son condiciones y efectos declarativos.
- `src/ui`: interfaz React adaptable; texto y UI usan el mismo reductor.
- `src/persistence`: guardado versionado, validación al restaurar.
- `tests`, `scripts/smoke.mjs`: pruebas automatizadas y browser smoke.

### Límites deliberados

No es una implementación completa de Cairn ni toda la aventura original. La creación, las heridas, la iniciativa y el comportamiento de NPCs están adaptados al juego individual. No hay aún magia completa, multijugador, editor de campañas, otros reglamentos, un modelo de diálogo abierto ni importación automática de manuales. El mapa representa conexiones conocidas, no una reproducción cartográfica del manual. Los temas de diálogo y las respuestas son autorados; el parser no interpreta lenguaje libre arbitrario.

- [Plan de implementación](docs/PLAN.md)
- [ADR 001: parser español](docs/adr/001-parser.md)
- [Notas de v0.1](docs/RELEASE-0.1.md)

- [Notas de v0.3 RC](docs/RELEASE-0.2.md)

## Inmersión 0.3
Diseño y alcance: [plan de seis fases](docs/PLAN-0.3.md). La narrativa se proyecta a partir de estados reales y las preguntas emergen de evidencias. El motor no genera trama ni arte.

## Umbral 0.4 RC
Lectura central, castellano natural, compañeros con memoria, reglas materiales reutilizables, deducciones opcionales y propósitos que se reflejan en el desenlace. [Notas de versión y criterios de validación](docs/RELEASE-0.4.md).
