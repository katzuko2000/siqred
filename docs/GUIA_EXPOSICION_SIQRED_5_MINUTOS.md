# SIQRED — Guía de exposición de cinco minutos

## Antes de presentar

Abra http://127.0.0.1:4206/ con el servidor iniciado. En Herramientas de presentación pulse Preparar datos de presentación. Si ya utilizó los escenarios y quiere recuperar sus etapas iniciales, Restablecer → confirmar → Preparar. Descargue el PDF de informe de presentación desde esas herramientas. Ensaye con el mismo navegador y puerto que utilizará en la exposición.

Use Integridad N3 **Inspectoría 1** y N4 **Inspectoría 11**. Los datos preparados pertenecen al núcleo Alfa. Los CINV son distintos en cada preparación: busque por el número `DOC-INT-ESCENARIO-N`.

## 0:00–0:35 — Presentación

Seleccione Integridad Nivel 2 → INICIO.

“SIQRED es el Sistema de Quejas, Reclamos, Denuncias e Integridad. Esta versión es un prototipo académico interactivo. Mantiene la interfaz del proyecto y utiliza expedientes y documentos de presentación guardados en este navegador.”

Señale los módulos, el selector de nivel y el resumen calculado. Aclare que el selector simula el rol para explicar el proceso.

## 0:35–1:20 — Registro y catálogos

Abra REGISTRAR → NUEVO DOCUMENTO. Muestre categoría INTEGRIDAD, tipo y número, identificación anónima, motivo y detalle. Seleccione Núcleo Alfa → Gran Unidad 1-1 → Unidad 11-1. Señale Núcleo IG e inspectoría responsable N4 11. Adjunte la denuncia de presentación.

Para guardar un caso nuevo use un número como `DOC-INT-EXPOSICION`, datos expresamente de presentación y fechas válidas. Guarde y muestre el CINV. Si solo dispone de cinco minutos, puede cancelar el formulario tras enseñar los campos y usar el ESCENARIO-1, ya registrado, para continuar.

## 1:20–2:00 — Consulta, plazo y envío

En el caso nuevo o ESCENARIO-1, abra la consulta. Enseñe las tres pestañas DOC REGISTRADO, DOC ADJUNTO y SEGUIMIENTO. El visor muestra el PDF local.

En SEGUIMIENTO guarde un plazo de siete días contando inicio y término. Escriba un motivo de presentación y envíe a Nivel 3. Muestre la confirmación.

## 2:00–2:40 — Llegada y derivación

Cambie a Integridad Nivel 3. PENDIENTES carga automáticamente. Abra el mismo número de documento. La responsable es N4: escriba el motivo de derivación y envíe a Nivel 4.

“El expediente sigue siendo el mismo. Cambian su receptor y su bandeja. La ubicación y la inspectoría responsable son conceptos separados.”

## 2:40–3:45 — Respuesta

Cambie a Integridad Nivel 4 y abra el caso. Pulse DAR RESPUESTA, complete nombre, tipo INFORME, fecha y descripción de presentación; seleccione `informe.pdf` y guarde.

Abra DOCUMENTOS ADJUNTOS. Señale que puede añadir documentos y corregir un documento conservando el historial. Escriba el motivo de envío y remita a N3.

Si necesita abreviar, use ESCENARIO-4, que ya tiene un informe preparado. Indique que cambia a un caso preparado; no lo presente como el mismo caso recién registrado.

## 3:45–4:30 — Retorno a N2

Cambie a N3. En la bandeja de respuestas N4 recibidas, abra el caso, consulte el informe y pulse REMITIR RESPUESTAS N4 A IGE. Complete el motivo y marque la confirmación solicitada. Remita.

Cambie a N2, abra la remisión recibida y consulte el informe. La respuesta queda pendiente de revisión; el prototipo no concluye ni archiva automáticamente.

## 4:30–5:00 — Trazabilidad y cierre

Abra SEGUIMIENTO → VER TRAZABILIDAD. Señale registro, plazo, envío, recepciones, derivación, documentos y remisión, con fechas, actor, origen, destino y observación. Abra ESTADÍSTICA para ver los conteos actuales.

“QRD conserva un recorrido equivalente en sus vistas. La demostración funciona con almacenamiento local y PDF persistentes; sus reglas académicas no constituyen procedimientos ni seguridad institucionales.”

## Plan breve con escenarios preparados

| Escenario por módulo | Estado inicial | Vista para mostrarlo |
|---|---|---|
| 1 | Recién registrado | N2, REGISTRAR / Listado |
| 2 | Pendiente en N3 | N3, PENDIENTES |
| 3 | Derivado a N4 | N4, PENDIENTES |
| 4 | Informe preparado | N4, PENDIENTES → DAR RESPUESTA |
| 5 | Respuesta remitida a N2 | N2, remisiones recibidas / Pendientes QRD |

Para preguntas del jurado: F5 conserva registros y PDF; el servidor solo entrega archivos; los envíos actualizan IndexedDB; Preparar no duplica; Restablecer exige confirmación y afecta únicamente los datos del prototipo.
