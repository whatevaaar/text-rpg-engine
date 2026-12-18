# Proyecto de ficción interactiva — plan de implementación v0.1

**Estado:** propuesta de preproducción, 17/12/2026. Aventura de referencia aprobada: Rise of the Blood Olms. No iniciar implementación de producto antes de resolver la puerta de decisión de la fase 0.

**Objetivo:** crear un motor web de RPG de ficción interactiva, con mundos persistentes y simulación semántica, aventuras escritas por personas y sistemas de reglas sustituibles. El motor no es una réplica de Zork ni una adaptación de su contenido. La primera entrega es un juego completo y pequeño, no una plataforma genérica vacía.

## 1. Decisiones de producto acordadas

| Área | Decisión |
|---|---|
| Interacción | Comandos en español y UI contextual; ambos emiten la misma acción canónica. |
| Narración | Textos autorales y consecuencias mecánicas predefinidas. Cero LLM en ejecución. |
| Arte | Recursos humanos con autorización verificable. Ninguna imagen generada por IA. |
| Contenido | Módulos de aventuras independientes, escritos por humanos; el motor no inventa tramas. |
| Reglas | Adaptación explícita de reglamentos de mesa al medio digital, sin prometer fidelidad literal. |
| Protagonista | Un personaje jugable; compañeros NPC autónomos. Se les sugieren acciones y pueden negarse. |
| Combate | Por turnos, narrativo, posición y distancia abstractas, sin cuadrícula. |
| Tiradas | Ocultas en la experiencia normal; resultados perceptibles, trazabilidad técnica interna. |
| Tiempo | Solo avanza mediante acciones relevantes ejecutadas; consultar UI o reformular sintaxis no cuesta tiempo. |
| Puzles | Combinación de observación y razonamiento del jugador con capacidades del personaje. |
| Muerte | Configurable por campaña: irreversible o retorno a checkpoint, claramente anunciado. |
| Personaje | Cuestionario opcional que propone una hoja editable; creación manual alternativa. |
| Plataforma | Propuesta: web responsive, local-first, usable con teclado o táctil. Sin cuentas ni servidor en v0.1. |

La última fila es una recomendación técnica, no una decisión ya aprobada. Prioridad: la sensación de agencia, seguida por legibilidad, coherencia y profundidad. No optimizar la cantidad de acciones a costa de su significado.

## 2. Aventura de referencia

### Selección: CAS-2 — Rise of the Blood Olms

- Autor: Yochai Gal. Reglamento: Cairn Second Edition.
- [Texto oficial](https://cairnrpg.com/adventures/first-party/cas-2/), [descarga](https://cairnpress.itch.io/rise-of-the-blood-olms).
- Texto bajo CC BY-SA 4.0. Mantener atribución, avisos de licencia y misma licencia para el contenido adaptado distribuido. No asumir que mapas, ilustraciones o maquetación tienen esa misma licencia; comprobar cada recurso. Mantenerlos fuera del primer prototipo cuando no sea posible comprobarlo.
- Referencia de duración: una experiencia de mesa reporta completar el módulo en poco más de dos horas, incluyendo personajes ([reporte](https://freethrall.substack.com/p/day-11-of-rpgaday2024)). No equivale a una duración digital comprobada.
- Referencia de reglas: [Cairn 2e, reglas centrales](https://cairnrpg.com/second-edition/players-guide/core-rules/); [creación de personaje](https://cairnrpg.com/second-edition/players-guide/character-creation/).

**Por qué:** combina un entorno subterráneo conectado, supervivientes, pistas ambientales, amenazas sensibles a ruido y calor, una fuente de gas, obstáculos de barro, inundación y un artefacto de usos limitados. El problema no se resuelve necesariamente eliminando enemigos. Es un banco de pruebas acotado pero suficientemente sistémico.

**Límite importante:** es fantasía de horror y no Call of Cthulhu. La parte social y detectivesca urbana es menos exigente. Se elige por alcance y licencia, no porque cubra absolutamente todos los requisitos del producto.

El módulo es referencia de diseño. No reproducir literalmente un juego existente ni reutilizar su representación visual; cualquier contenido autoral integrado debe tener autorización para adaptación y revisión humana. No redactar nuevas tramas ni diálogos creativos mediante IA. Si falta una descripción o una respuesta de personaje, crear una tarea editorial pendiente, no llenar el hueco inventando ficción. Una traducción o adaptación editorial en español debe ser aprobada por el responsable humano del contenido antes de publicar.

### Otras referencias

- [The Haunting — Chaosium](https://www.chaosium.com/cthulhu-quickstart/): primer referente para investigación urbana y cordura, disponible gratis; no se ha verificado licencia de adaptación digital. No distribuir como módulo sin permiso explícito.
- [Trouble in Twin Lakes](https://cairnrpg.com/adventures/first-party/cas-1/): CC BY-SA 4.0 para texto; dos misterios y tramas paralelas. Excelente segundo escenario para validar conocimiento de NPC, eventos con plazos y rutas de investigación. Es más extenso y no se presupone que sea un one-shot corto.
- [Escape to Blackboot Bog](https://xenokraft.itch.io/escape-to-blackboot-bog): one-shot de 2–3 horas según sus autores, texto CC BY-SA 4.0, ilustraciones reservadas. Valida escolta, caminos y presión temporal.
- [BRP ORC Content Document](https://www.chaosium.com/orc-license/): base abierta de reglas de Chaosium para probar, en una fase posterior, un reglamento de horror porcentual. No confundir la licencia de BRP con permiso para usar marcas o aventuras específicas de Call of Cthulhu.

## 3. Qué debe demostrar el primer producto

Escenarios de aceptación derivados del tipo de situaciones de la aventura (no son una transcripción narrativa ni una especificación completa de su contenido):

| ID | Capacidad | Resultado verificable |
|---|---|---|
| S01 | Luz y observación | En oscuridad, las entidades que requieren visión no aparecen en la vista ni en el autocompletado. Una fuente de iluminación cambia lo observable. |
| S02 | Consecuencias ambientales | Una fuente de ignición en una zona con gas activa reglas de peligro; otro método de iluminación se evalúa por sus propiedades. |
| S03 | Tiempo y herramientas | Despejar un obstáculo con o sin herramienta tiene costes temporales distintos; las condiciones del objeto cambian persistentemente. |
| S04 | Simulación entre zonas | Cambiar el estado de una barrera hidráulica puede desencadenar una secuencia de cambios de niveles de agua y rutas, incluso fuera de la zona actual. |
| S05 | Percepción artificial | Un NPC con sensores no visuales reacciona a estímulos relevantes; no conoce automáticamente la ubicación del jugador. |
| S06 | Investigación | Inspeccionar rastros, objetos y testimonios agrega evidencia al diario sin revelar la solución o el mapa secreto. |
| S07 | Diálogo | Pedir información a un NPC cambia su relación según el contexto; responde con líneas existentes o un fallback mecánico aprobado. |
| S08 | Compañero | Un superviviente puede aceptar acompañar al jugador, rechazar una sugerencia peligrosa o actuar por iniciativa propia. No crear nuevo diálogo sin revisión humana. |
| S09 | Conflicto | Es posible atacar, cambiar de posición, interactuar con el entorno o retirarse; no todos los encuentros exigen combatir. |
| S10 | Inventario y herramienta especial | La resolución de acción comprueba requisitos, propiedad, alcance y usos restantes; gastar un uso se conserva en la partida. |
| S11 | Resultado | Los objetivos de rescate y recuperación pueden evaluarse por separado; se reconocen resultados parciales cuando el contenido los permite. |
| S12 | Persistencia | Volver a una zona o cargar una partida mantiene objetos desplazados, NPCs, riesgos, evidencia y consecuencias pendientes. |

No es necesario simular dinámica de fluidos: estados discretos de agua, propagación por conexiones declaradas y eventos retrasados son suficientes. No simular toda la ecología de una región. Cada regla sistémica necesita al menos dos usos significativos o debe permanecer como mecanismo específico del paquete, salvo infraestructura imprescindible.

## 4. Evaluación de motores existentes

| Candidato | Evidencia pública | Evaluación de arquitectura |
|---|---|---|
| [ngPAWS](https://github.com/Utodev/ngPAWS) | Motor clásico que produce HTML/JS, dos idiomas, parser con español. Las librerías JS de runtime son MIT; compilador e IDE GPL v2 o posterior. [Documentación](https://www.ngpaws.com/ngpaws/es.html). | Primer candidato para un spike de parser. Su modelo de bases y runtime es más rígido que el contrato de acciones estructuradas que buscamos. No asumir que el parser se puede extraer sin modificarlo. |
| [Inform 7/10](https://github.com/ganelson/inform) + [INFSP](https://github.com/sarganar/I7-Spanish) + [Quixe](https://github.com/erkyrath/quixe) | Inform tiene mundo, reglas y acciones consolidados, licencia Artistic 2.0; Quixe es intérprete web MIT. El [hilo de mantenimiento](https://intfiction.org/t/infsp-mantencion-enlaces-utiles-de-inform-en-espanol/62063) documenta la extensión española para Inform 10. | Excelente referencia conceptual. Compilar cada aventura a Glulx y sincronizar la VM con una hoja de personaje y vistas externas puede imponer dos autoridades sobre el estado. Verificar licencia de la extensión y combinación exacta de versiones si se considera. |
| [Aetheria Game Engine](https://github.com/komoku/aetheria) | Motor Java originalmente diseñado en español, mundos XML y scripting BeanShell. | Interesante para estudiar resolución de referencias; menos adecuado a una web local-first en TypeScript. |
| [QuestJS (ThePix)](https://github.com/ThePix/QuestJS) | Motor web JavaScript MIT, ejemplos de RPG y acciones. | Referente útil para interfaz; no se ha verificado parser español plenamente funcional. No confundir con el repositorio archivado de otro QuestJS. |
| [Ink](https://github.com/inkle/ink) | Lenguaje narrativo condicional, [documentación](https://www.inklestudios.com/ink/web-tutorial/). | Puede apoyar diálogos condicionales; no sustituye un modelo de mundo ni un parser español. No introducirlo inicialmente para evitar duplicación de estado. |
| [Peggy](https://peggyjs.org/documentation) | Generador de parsers JavaScript a partir de gramáticas. | Plan B: gramática española controlada y resolver entidades con un catálogo contextual. No aporta comprensión del español por sí mismo. |

**Decisión recomendada, todavía provisional:** núcleo propio modular en TypeScript, interfaz React; intentar reutilizar el parser MIT de ngPAWS. Si integrarlo equivale a heredar otro motor de estado, usar una capa léxica/gramática propia reducida, eventualmente con Peggy. No construir un NLP general ni utilizar un LLM.

### ADR-001: puerta de decisión de fase 0

Timebox sugerido: 1–2 días de trabajo técnico. Es una investigación y prototipo desechable, no la construcción del juego.

1. Obtener una revisión fija del repositorio ngPAWS y registrar licencias por archivo y dependencias transitivas.
2. Identificar el punto entre reconocimiento sintáctico y ejecución del runtime. Buscar entrada string, salida de intención y referencias no resueltas; documentar acoplamientos al vocabulario y estado.
3. Definir el puerto Parser. Implementar una prueba aislada con un mundo sintético original, 3 zonas y 8 entidades. Comparar ngPAWS con una gramática mínima TypeScript/Peggy.
4. Corpus de al menos 100 entradas etiquetadas previamente: órdenes simples, sinónimos mexicanos y peninsulares, dos objetos, pronombres cuando tengan referencia, acentos, errores tipográficos limitados, ambigüedad, cancelación y comandos no válidos.
5. Medir exactitud, necesidad de modificar upstream, pureza de la función, tamaño de dependencia, facilidad de pruebas y compatibilidad navegador.
6. Aprobar ngPAWS solo si supera >=95% de las órdenes válidas del corpus de alcance pactado, nunca ejecuta un comando ambiguo/no válido, puede emitir ActionIntent sin modificar el estado, y su integración conserva dependencias y licencias razonables.
7. Si falla un requisito duro, elegir la gramática controlada propia. Congelar decisión, versión y licencias en ADR; no prolongar indefinidamente el spike.

La evaluación actual se hizo leyendo documentación y repositorios publicados, no ejecutando los motores. No declarar compatibilidad demostrada hasta realizar este spike.

## 5. Arquitectura propuesta

Monorepo pnpm con TypeScript estricto:

    apps/
      player-web/          # Biblioteca, creación, experiencia y accesibilidad
    packages/
      engine/              # Estado, acciones, entidades, reglas de interacción, reloj
      parser/              # Adaptador lingüístico sin efectos; español primero
      ruleset-cairn/        # Adaptador y reglas aprobadas de Cairn 2e
      ruleset-contract/    # Contratos para reglasets
      content-schema/       # Validación estática + tipos
      content-compiler/     # Compilador de paquetes; inspector y lint
      persistence/          # Guardado, versiones y replay
      ui/                  # Componentes accesibles, no invoca reglas directamente
    adventures/
      engine-fixtures/     # Mundos originales sintéticos no narrativos para pruebas
      first-module/        # Contenido autoral autorizado, separado del código
    docs/
      adr/
      playtest/
      attribution/

Stack propuesto: Vite, React, TypeScript, Zod o JSON Schema + Ajv (elegir uno en ADR), IndexedDB mediante un wrapper pequeño, Vitest + Playwright, ESLint, Prettier, CI. Sin microservicios ni servidor en la primera entrega. Editor de aventuras, cuentas y sincronización quedan fuera.

### 5.1 Modelo de autoridad

Solo engine cambia el GameState. El parser y UI nunca consumen tiempo, hacen tiradas ni modifican entidades por su cuenta. Cada ruleset produce decisiones y efectos estructurados, no escribe directamente un objeto global.

    Texto --------> Parser --------+
                                  +-> ActionIntent -> Engine.step -> Events -> GameState
    UI contextual -> ActionIntent +        ^              |
                                           |              +-> PlayerView (filtrado)
                                     Ruleset/content      +-> Debug trace (solo desarrollo)

Tipos conceptuales (no implementación):

- ActionIntent: actionId, actorId, targetId?, instrumentId?, topicId?, destinationId?, modifiers?, inputSource.
- ParseResult: intent, clarification(candidates), unknown, unsupported, or incomplete. Clarification conserva la intención pendiente; no crea una acción.
- State: campaignId, campaignVersion, rulesetId/version, playerId, entities, clock, eventQueue, knownFacts, beliefs, relationships, encounter, objectiveStates, rngState, pendingChoice.
- Result: accepted/blocked/clarification, events, timeCost, publicMessages, publicStateDelta. Si no se acepta una acción no se altera RNG, tiempo ni mundo.
- Entity: id estable, tipo, componentes declarados y estado. Componentes iniciales: contenedor, transportable, conectividad, iluminación, visibilidad, abrible, bloqueable, frágil, líquido/agua, superficie climática, alimento, herramienta, recursos, actor, percepción. No crear una clase específica por objeto.
- Event: id, tipo, actor/origen, payload validado y tick. Ejemplos: ItemMoved, LightChanged, NoiseEmitted, FactDiscovered, RelationshipChanged, TimeAdvanced, ActorInjured, ObjectiveResolved.
- PlayerView: solo conocimiento, entidades perceptibles, acciones plausibles y consecuencias observables. El estado de autor/depuración no se incorpora a las vistas del jugador.

### 5.2 Resolución: transacción lógica

1. Clasificar el input sin mutar. Normalizar o pedir aclaración.
2. Resolver referencias únicamente dentro del alcance perceptible/conocido.
3. Validar intención, permisos, presencia, equipo, recursos y precondiciones; calcular riesgo perceptible.
4. Si es imposible por limitación del parser, dar ayuda. Si se trata de un intento válido pero físicamente infructuoso, aplicar el coste que la acción defina.
5. Resolver por reglas de simulación y/o el adaptador RPG. Tirar solo cuando el diseño de riesgo lo requiera.
6. Aplicar efectos atómicos. Avanzar reloj acordado, ejecutar eventos vencidos, estímulos y reacciones de actores de forma determinista; las reacciones simultáneas tendrán orden estable y los planes se revalidarán.
7. Verificar condiciones de objetivos, derrota, victoria o continuación.
8. Construir nueva PlayerView y emitir mensajes localizados aprobados.
9. Autoguardar en límite de acción confirmado. Si el guardado falla, informar y permitir reintento/exportación.

Un RNG sembrado con contador o estado explícito y orden de eventos estable permite reproducir bugs. No basar reglas en Date.now(), Math.random() global ni tiempos reales del navegador. Limitar cadenas de reacciones y recurrencia por paso para detectar ciclos en el contenido, no ocultarlos.

### 5.3 Parser español

El parser no busca ser conversación abierta. El contrato inicial cubre:

| Entrada ilustrativa | Intención |
|---|---|
| mirar / examina el cofre / inspeccionar caja | look / examine(target) |
| ve al corredor / norte | move(destination) |
| abre la puerta con la llave | open(target, instrument) |
| toma la cuerda / coge la cuerda | take(target) |
| úsala en la puerta | use(target, instrument), si el referente está claro |
| habla con la exploradora / pregunta por las huellas | talk / ask(actor, topic) |
| dile a tu compañero que espere | suggest(actor, action) |
| escucha / busca en el cajón | listen / search(target) |
| retrocede / cúbrete / huye | combatMove / defend / retreat |

No atribuir alcance a verbos conjugados que no estén soportados. Crear un diccionario localizado de verbos y aliases por paquete; guardar IDs canónicos, no cadenas traducidas. Normalizar mayúsculas y tildes, conservar el texto original visible. Resolver pronombres solo cuando haya una referencia única reciente. Ambigüedad: ofrecer candidatos visibles y preguntar; no elegir silenciosamente.

Desambiguar dos objetos antes de ejecutar. Restricción de v0.1: una intención por envío; cadenas de acciones se rechazan con ayuda específica, salvo frases de instrumento/modificador. Autocompletado por verbo y entidades visibles; sugerir la familia de acciones, no la combinación exacta que resuelve un misterio. Los comandos desconocidos no descuentan turnos: distinguir parser no entiende de intento válido con fracaso de mundo.

### 5.4 Ruleset y personaje

Puerto obligatorio:
- createCharacter(manualOrQuestionnaire, seededRandom)
- validateCharacter / migrateCharacter
- describeCapabilities / publicCharacterSheet
- resolveRisk(actionContext)
- resolveEncounter(turnContext)
- applyRecovery / advanceCharacter
- validateEquipment / ruleRequirements

Implementar solo las reglas de Cairn 2e necesarias, verificadas contra documentación y especificadas en ADR de adaptación: atributos físicos/sociales, HP, equipo, protección, fatiga, tiradas de riesgo, daño, recuperación y consecuencias del combate. Cairn normalmente realiza tiradas de salvación bajo atributo y ataques que impactan automáticamente; no introducir ataque d20 de D&D por inercia. Resolver distancia abstracta y decisiones de retirada con reglas explícitas. Aislar cada desviación del original y probarla.

El cuestionario asocia respuestas a propuestas de trasfondo/equipo; no inventa una biografía. Mostrar el impacto mecánico, permitir edición y validar presupuesto. Hoja manual y cuestionario convergen al mismo objeto. Los personajes se guardan por ruleset compatible; no trasladar sin conversión atributos de Cairn a BRP o a 5E. Exportar solo información autorizada para el jugador.

### 5.5 Tiempo, conocimiento y NPC

- Tiempo discreto en unidades de campaña, no tiempo de lectura. Consultar diario, hoja, ayuda, mapa conocido, reexaminar una descripción ya disponible y desambiguar no avanza el reloj. Buscar activamente, mover, descansar, discutir con un NPC o manipular puede avanzar según el coste explícito.
- El scheduler procesa eventos vencidos tras cada acción que consume tiempo y durante transiciones de combate. Los eventos de respuesta inmediata pueden ocurrir aunque coste cero si son parte de una acción aceptada; nunca por una lectura pasiva.
- Modelo de hechos: truth (solo engine), knownFacts (jugador), beliefs (cada actor). Una evidencia tiene fuente, descubrimiento y estado; no confundir rumor con hecho probado.
- NPC: percepción + metas + política de reacción + confianza + umbrales/coste. Elegir acciones de una lista válida con prioridades deterministas; permitir desempate sembrado. No usar árboles de estado gigantes por campaña.
- En conversación, los temas se filtran por conocimiento y disponibilidad. Existen temas sensibles/ocultos que no se publicitan hasta una pista, salvo que el jugador ya pueda introducirlos explícitamente y el diseño lo permita.
- Los compañeros puntúan sugerencias según confianza, peligro, objetivo y recursos; se pueden negar mediante una respuesta aprobada que permita entender el riesgo. Revalidan sus acciones si el mundo cambia. No son marionetas ni omniscientes.
- Evitar rerolls: clave de intento por identidad de acción, contexto relevante y objetivo. Solo un cambio material (herramienta, información, posición, nueva estrategia, recurso consumido) desbloquea un nuevo intento cuando corresponda al reglamento. No impedir una acción repetidamente válida de combate por esta regla.

### 5.6 Combate sin cuadrícula

Sistema de encuentros activado por enemistad, amenaza u objetivos, no un modal que aísla el mundo. Zonas abstractas/relaciones de alcance (contacto, cercano, distante), cobertura, accesos de huida, actores presentes y estados. Resolver orden y tiradas según ruleset. La interfaz expone peligro observable sin probabilidades ni HP exacto de enemigos salvo que el diseño lo autorice.

El jugador puede atacar, defenderse, asistir, reposicionarse, huir, usar equipo o interactuar con una entidad cuando sea válido. NPCs pueden retirarse, reaccionar al entorno o negociar si su política y el paquete lo permiten. El mundo sigue avanzando dentro del encuentro. Resolver salida cuando ya no hay conflicto o se alcanza condición de campaña.

## 6. Paquete de aventura y adaptación editorial

Propuesta data-driven declarativa, compilada a IDs, sin ejecutar JavaScript arbitrario de paquetes importados:

    manifest.json           # id, versión, compatibilidad, idioma, metadatos, licencia
    world.json              # entidades, conexiones, condiciones de descubrimiento
    actors.json             # actores, políticas, conocimientos y relaciones
    actions.json            # extensiones declarativas o capacidades de objetos
    events.json             # disparadores, efectos, plazos, prioridades
    objectives.json         # predicados y resultados
    narrative/es/*.json     # texto autoral y respuestas revisadas
    narrative/en/*.json     # cuando esté autorizado y se necesite
    assets/                 # recursos autorizados, opcionales
    provenance.json         # fuente, autor, versión, licencia, permisos por elemento
    tests/scenarios.json    # recorridos de validación y expectativas

Las expresiones serán un DSL de condiciones/efectos con operadores en allowlist (all/any/not, estado de componente, conoce hecho, alcance, tiempo, inventario, evento recibido); límites de evaluación y referencias verificadas. No eval(), no scripts descargados del usuario y no plugin remoto. Acciones especializadas requieren una implementación revisada y registrada en el runtime; el módulo solo selecciona parámetros.

Proceso de adaptación:
1. Mapear el material del autor a entidades, objetivos, hechos, restricciones y eventos. Registrar localización dentro de la fuente y derechos.
2. Identificar decisiones dejadas al director de juego, ambigüedades y puntos de improvisación. Mantener lista de decisiones de adaptación pendientes de autorización humana.
3. Preparar textos y diálogos originales/autorizados; revisar traducción/español, estados alternativos y fallback. Nunca emplear un LLM para escribir durante la partida; tampoco inventar narrativa de relleno durante el desarrollo.
4. Validar contenido con esquema y lint: IDs inexistentes, ciclos no acotados, referencias huérfanas, efectos sin texto aprobado, estados terminales, claves de traducción faltantes, recursos sin licencia.
5. Probar caminos y alternativas; corregir el motor en lugar de añadir excepciones de historia al núcleo.
6. Aprobar editorialmente y empaquetar. Los recursos y el texto se distribuyen con sus avisos/licencias independientes del código.

No convertir el manual en una sucesión de elecciones prefijadas. El grafo espacial, las acciones y los estados deben ser jugables en distintos órdenes. Los objetivos se expresan como predicados del mundo y pueden alcanzarse de más de una manera si el módulo lo permite.

## 7. UX y dirección visual

Primera versión web responsive, sin pantalla de chat artificial.

- Biblioteca: portada autorizada o composición tipográfica original, sin falsas ilustraciones; sistema, tono y estado de aventura; continuar/nueva partida.
- Creación: cuestionario con back/undo y vista de atributos/equipo; modo manual alternativo.
- Escritorio de juego: columna narrativa amplia, encabezado de localización y tiempo narrativo, entradas recientes diferenciadas de descripciones permanentes; panel de hoja, inventario, mapa de lugares conocidos y diario de evidencias.
- Input fijo accesible: prompt, autocompletado navegable con teclado, historial, comandos contextuales. Seleccionar entidad permite un menú de acciones plausible. El texto no se transforma sistemáticamente en listas de soluciones.
- Móvil: lectura principal, entrada siempre accesible, paneles secundarios en hojas pestañadas, navegación táctil completa. No depender de hover. Mantener estado y scroll al abrir paneles.
- Encuentros: conservar contexto narrativo y mostrar actores, peligro, distancia y cobertura. Tiradas ocultas; hoja del personaje disponible.
- Tema inicial: horror editorial, tipografía legible, alto contraste, iconografía discreta, transiciones cortas, sonidos solo si existe licencia y control de volumen. Evitar apariencia de chatbot, pergamino recargado o tablero corporativo.
- Accesibilidad: foco visible, navegación completa con teclado, nombres accesibles, contraste WCAG AA como objetivo, respeto a reduced-motion, mensajes nuevos mediante live region no intrusiva, tamaños usables en móvil.
- Diario: registrar acciones/descubrimientos importantes y documentos consultados, evitando duplicación de ruido y spoilers.

No introducir imágenes generadas, servicios de narración ni peticiones a modelos. Arte opcional en v0.1. La experiencia textual debe sostenerse sola.

## 8. Roadmap y puertas de entrega

Las fases son orden de dependencia, no fechas prometidas. Los estimados de duración del juego son metas que se ajustan tras playtest.

| Fase | Entregable | Criterio de salida |
|---|---|---|
| 0 — Spike y preproducción | ADR parser, fuentes y matriz de derechos, esquema inicial, reglas de adaptación, lista editorial | Contrato y estrategia parser aprobados; revisión humana de contenido prevista; cero compromiso con fork antes de pruebas. |
| 1 — Shell + motor | Biblioteca, creación temporal con fixture, motor puro, reloj, RNG, guardado inicial y CLI de debug | Explorar 3 zonas sintéticas, ejecutar acciones no narrativas, alterar estados, recargar y reproducir exactamente una secuencia. |
| 2 — Interacción | Parser español, acciones UI y resolución de entidades, inventario, visibilidad, eventos | Las rutas input/UI generan mismos eventos; corpus parser satisfactorio; S01/S03/S10 básicos. |
| 3 — Cairn + mundo reactivo | Hoja editable, reglas, peligro, combate narrativo, NPCs y conocimiento | Las reglas acordadas pasan vectores de prueba; rescate y retirada funcionan en fixture; S02/S04/S05/S06/S07/S08/S09. |
| 4 — Corte vertical editorial | Un segmento autorizado de la aventura, jugable de principio a fin; 20–40 minutos como objetivo | Experiencia real con exploración, diálogo, uso de herramienta, riesgo, consecuencia persistente. Cero trucos de branching book. Playtest humano antes de ampliar. |
| 5 — Primera aventura completa | Paquete completo aprobado, finales/resultados definidos y pulido visual | Se satisfacen S01–S12, recorrido completo y resultados alternativos probados; sin softlocks no intencionales ni placeholders de narrativa. |
| 6 — Prueba de portabilidad | Segundo microescenario original de investigación con un adaptador RPG porcentual (basado en documento BRP ORC o alternativa autorizada) | No modificar interfaces ni agregar nombres de campaña en engine. Si se requiere una abstracción nueva, ADR y pruebas en ambos paquetes. |
| 7 — Beta | Playtests, ajustes de dificultad, ayuda, accesibilidad, documentación de creación de paquetes | Umbrales de calidad y checklist de publicación satisfechos, licencia y créditos visibles. |

Cada fase: PR pequeño, tests de regresión, changelog y criterios verificables. No iniciar Fase 5 si el corte vertical no es divertido. No sacar un editor gráfico, marketplace, multijugador, generación procedural de historias, voice acting, mapas tácticos o sistema universal de magia antes de la primera aventura completa.

### Backlog inicial ordenado

- P0: ADR-001 parser, ADR-002 almacenamiento y RNG, ADR-003 licencia/autoría, ADR-004 Cairn adaptado.
- P0: contratos del motor, fixture mínimo, actions, eventos, scheduler, PlayerView, determinismo, save/load.
- P0: corpus español, alcance y entidades, UI contextual con paridad, inventario y luz.
- P0: reglas, hoja, editor de personaje, relaciones, conocimiento, riesgos, encuentro y compañero.
- P0: inventariar y validar paquete de aventura, contenido aprobado, corte vertical, playtest.
- P1: biblioteca completa, mapa conocido, diario robusto, muerte/checkpoint, pulido desktop/móvil.
- P1: completar aventura y segundo microescenario de portabilidad.
- P2: editor visual de aventuras, importación pública de paquetes, más reglamentos, sincronización. No iniciar por mera disponibilidad de IA.

## 9. Pruebas, métricas y Definition of Done

- Unitarias: transición de mundo, precondiciones, RNG, coste de tiempo, no reroll gratuito, política NPC, reglas de Cairn con resultados conocidos, licencia/validación de manifiestos.
- Contract/integration: cada adaptador cumple contrato; mismo input canónico produce mismos eventos en parser/UI; cambios de escenario no cambian reglas; guardado y restauración con eventos pendientes.
- Property-based cuando aporte valor: inventario no duplica IDs, una entidad tiene una ubicación coherente, eventos vencidos no se ejecutan dos veces, reloj no retrocede, replay idéntico con mismo estado/semilla/acciones; acciones no aceptadas no mutan estado.
- Replay snapshots: guardar ejemplos de secuencias de juego, comparar huellas de estado y eventos (no depender de snapshots de todo el DOM). Probar migraciones con partidas históricas; si incompatibles, permitir exportar o informar y no destruir datos.
- E2E Playwright escritorio y móvil: crear personaje por ambos modos, navegar, desambiguar, resolver S01–S12, manipular, sugerir a compañero, cerrar/recargar, activar muerte configurable. Ejecutar con varias semillas controladas.
- No spoilers: pruebas sobre PlayerView, diario, mapa y sugerencias. Una aplicación local no es protección criptográfica contra inspeccionar archivos; objetivo es no revelar secretos accidentalmente en la UI.
- Paquetes: comprobar rutas inválidas, claves de texto faltantes, efectos desconocidos, condiciones imposibles; búsqueda acotada de alcanzabilidad cuando sea viable y revisión manual de recorridos previstos. Distinguir consecuencias intencionales de softlocks.
- CI: lint, typecheck, tests, build y E2E en cada rama; merge solo con revisión y gates verdes. Cobertura como señal, no objetivo de vanity metrics: meta inicial >=85% de branches de módulos críticos, revisar excepciones. No afirmar calidad por pasar solo unit tests.
- Rendimiento objetivo: acción normal <100 ms de CPU en dispositivo de prueba modesto, no bloqueo durante guardado. Medir p95 en corpus, ajustar después porque aún no hay baseline.
- Playtest humano: al menos tres sesiones exploratorias del corte vertical, incluyendo móvil. Medir porcentaje de intenciones comprendidas, errores sin recuperación, tiempo desde error a resolución, acciones útiles no previstas como solución principal, sensación de agencia, entendimiento de riesgo y tedio. Meta provisional: al menos 90% de intentos basados en comandos documentados se expresan sin reformulación manual; ningún error parser cuesta tiempo; ningún bloqueo técnico de progresión; caminos alternativos descubiertos sin ayuda externa; revisar con evidencia y no confundir la meta con un resultado ya observado.
- Publicación: 100% de textos y recursos aprobados con procedencia, licencia visible y atribución completa; ninguna llamada LLM en producción; jugar offline una vez cargados los recursos si la instalación/caché se encuentra habilitada.

## 10. Riesgos y respuestas

| Riesgo | Decisión |
|---|---|
| Construir un engine demasiado amplio | Una aventura y un corte primero; segunda prueba mínima después. Generalizar solo sobre casos reales. |
| Parser parece incompetente | Reconocimientos fiables, autocompletado, mensajes de recuperación, UI como alternativa equivalente. |
| Aventura parece menú de opciones | Estado mundial real, entidades reutilizables, distintas estrategias y respuestas persistentes. |
| Explosión combinatoria de ficción | Componentes semánticos acotados, reglas composables, efectos declarativos, texto humano y fallbacks mecánicos revisados. |
| NPCs arbitrarios | Políticas basadas en lo que perciben, estado, metas y confianza; rastreo de razón de decisión. |
| Ocultar dados produce injusticia | Riesgo perceptible, feedback de consecuencias, combate inteligible; debug detallado en desarrollo. |
| Contenido gratis pero no abierto | Proceso de procedencia/atribución; no publicar adaptación no autorizada. |
| Primer módulo no cubre horror urbano | Usar segundo escenario de investigación para BRP y conocimiento de NPC. |
| Diferencia mesa vs solitario | Adaptar encuentros y recursos explícitamente, validar supervivencia y salida sin asumir una party de cuatro. |
| Cambiar paquetes rompe partidas | Versiones, migraciones tipadas, guardado vinculado a reglas y aventura, tests de replay. |

## 11. Decisiones que faltan ratificar antes de escribir producto

1. [Acordado] Cairn + Rise of the Blood Olms como primer benchmark. Mantener BRP/horror de investigación en la roadmap, no construirlo simultáneamente.
2. Aprobar web local-first y el stack TypeScript/React propuesto.
3. Aprobar quién realiza y revisa la adaptación editorial y los textos españoles del primer paquete.
4. Tras el spike, aceptar ADR-001: reutilizar parser ngPAWS si supera los criterios, o construir gramática propia. No comprometerse con el fork por adelantado.

**Primer paso al recibir autorización:** ejecutar únicamente la fase 0, documentar resultados comparados, presentar ADR de parser y revisión editorial del módulo. No crear código de juego ni empezar a programar toda la arquitectura hasta cerrar esa puerta.
