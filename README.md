# Umbral — motor de ficción interactiva

Nombre provisional. Motor de RPG de un jugador, en español, sin LLM en ejecución. El objetivo es simular mundos reactivos y sistemas de rol, no presentar una sucesión de elecciones preescritas.

## Inicio local

Requiere Node.js 22+ y npm.

```sh
npm ci
npm run dev
```

```sh
npm run check
```

La aplicación abre un banco de pruebas abstracto, **no una aventura publicada**. Crea un personaje y explora las habitaciones con texto o UI contextual. Puedes usar `mirar`, `examinar lámpara`, `tomar lámpara`, `encender lámpara`, `ir a sala b`, `abrir puerta con llave`, entre otros. Una referencia ambigua exige aclaración.

## Contratos y estructura

- `src/engine`: estado serializable, proyección de información conocida, resolución de acciones, eventos, reloj discreto y azar sembrado. Las reglas de riesgo de prueba se pueden sustituir.
- `src/parser`: interpretación sin efectos de comandos españoles a intenciones estructuradas. No ejecuta acciones directamente.
- `src/content`: fixture técnico de habitaciones y objetos; separado de las reglas y la interfaz.
- `src/ui`: React, interfaz adaptable, creación guiada/manual, exploración, diario e inventario. Los comandos y los controles convergen en la misma resolución de acciones.
- `src/persistence`: almacenamiento local con versión del paquete.
- `tests`: regresiones del parser y del motor; CI ejecuta los tests, chequeo de tipos y compilación.

## Alcance de esta primera entrega

Exploración, visibilidad, búsqueda, objetos transportables y contenedores, accesos con llave, iluminación, evidencias, interacción física con resultado oculto, eventos diferidos y restauración de estado. Las tiradas no se muestran al jugador.

No implementados aún: adaptación completa de Cairn, importación de campañas, combate, NPC autónomos, muerte configurable, herramientas de autoría y guardado avanzado. El historial visible de acciones no persiste todavía. El banco de pruebas no contiene narrativa ni arte generados.

El módulo elegido para la primera campaña es **CAS-2: Rise of the Blood Olms**; antes de incorporarlo habrá que verificar atribución, licencia del contenido concreto y de cada recurso visual. No se distribuye material del módulo en este commit.

## Diseño

- [Plan de implementación](docs/PLAN.md)
- [ADR 001: parser español](docs/adr/001-parser.md)

La implementación actual es el primer corte vertical del plan, no una promesa de que cada módulo del plan ya existe.
