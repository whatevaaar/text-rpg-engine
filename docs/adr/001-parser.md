# ADR 001 — parser español independiente
Estado: aceptado provisionalmente para el primer corte.

Se inspeccionó ngPAWS [runtime.js (blob 5a5ca62)](https://github.com/Utodev/ngPAWS/blob/master/jsl/runtime.js#L1068-L1337), junto con la división de licencias indicada en su repositorio. Sus funciones getLogicSentence y toParserBuffer cambian flags, buffer y referencias globales, resuelven objetos a través de su runtime, y findVocabulary devuelve la primera coincidencia aproximada. Por ello, no supera el requisito duro de aislamiento y desambiguación sin efectos; extraerlo exigiría reescribir esa frontera. No se ejecutó una prueba comparativa completa de ngPAWS y no se ha vendorizado su código.

Decisión: una gramática controlada TypeScript, con alias y resolución contextual, sin NLP ni LLM. No corregir silenciosamente errores tipográficos, no ejecutar cadenas de órdenes, no elegir entre candidatos ambiguos. Las referencias conocidas se pasan explícitamente; todas las intenciones terminan en la misma función step. El corpus versionado documenta el alcance real. Se podrá sustituir el parser sin modificar engine.
