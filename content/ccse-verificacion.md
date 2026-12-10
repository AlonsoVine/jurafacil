# Banco CCSE: verificación de la fuente

Generado por `content/scripts/build_ccse.py` (no editar a mano; volver a ejecutar el script).

## Fuente

- Documento: Manual de preparación de la prueba de conocimientos constitucionales y socioculturales de España (CCSE) 2027
- Editor: Instituto Cervantes
- URL: https://cervantes.org/sites/public/produccion/files/2026-12/Manual_CCSE_2027.pdf
- Enlazado desde la página oficial https://cervantes.org/es/examenes/ccse, que dice que sus preguntas son las de todas las pruebas a partir de enero de 2027.
- Edición: 2027 (PDF creado el 25-11-2026, 104 páginas, NIPO 110-26-073-2)
- Descargado: 2026-12-10
- Copia local: `content/fuente/Manual_CCSE_2027.pdf` (sha256 `1490c98dae8f4268ff2a6f697e75163b557be83ad0a78aec7132607fde88b1ab`)
- Texto extraído: `content/fuente/manual-ccse-2027.txt` y `manual-ccse-2027.layout.txt` (pdftotext)

## Recuento por tarea

| Tarea | Nombre | Preguntas | Ids |
|---|---|---|---|
| 1 | Gobierno, legislación y participación ciudadana | 120 | 1001-1120 |
| 2 | Derechos y deberes fundamentales | 36 | 2001-2036 |
| 3 | Organización territorial de España. Geografía física y política | 24 | 3001-3024 |
| 4 | Cultura e historia de España | 36 | 4001-4036 |
| 5 | Sociedad española | 84 | 5001-5084 |
| | Total | 300 | |

La tarea 2 es entera de verdadero/falso (36 preguntas, opciones `["Verdadero","Falso"]`); las demás tienen 3 opciones (a, b, c) en el orden oficial.

## Cómo se obtuvieron las respuestas

- Las respuestas salen solo del «Solucionario de las preguntas» del manual (desde la página 100 del PDF). El script lee esas páginas con `pdftotext -bbox`, empareja cada número de pregunta con la letra siguiente (a/b/c) y las une por id con las preguntas; `answer` es el índice 0-based (a=0, b=1, c=2).
- Preguntas y opciones: páginas de PREGUNTAS de cada tarea, leídas por coordenadas (dos columnas). Control: cada enunciado y cada opción aparece literalmente en la extracción independiente `pdftotext` (modo raw).
- Erratas del solucionario oficial corregidas por posición (documentado, no a mano):
  - key id 1125 -> 1025 (between 1024 and 1026)
- Validación: sin problemas (cada pregunta tiene respuesta, ninguna opción vacía, ids contiguos, recuento = solucionario).

## Formato del examen (para los simulacros)

El manual 2027 no recoge el formato. Datos de las especificaciones oficiales del Instituto Cervantes («Especificaciones prueba CCSE», © Instituto Cervantes 2017; copia en `content/fuente/especificaciones_prueba_ccse_2017_copia-uimp.pdf`, descargada de https://www.uimp.es/images/extranjeros/especificaciones_prueba_ccse_2017.pdf porque el original https://agenda.cervantes.es/sites/default/files/especificaciones_prueba_ccse.pdf no respondía), confirmados por las páginas de centros Instituto Cervantes (Roma, Dakar, Belgrado):

- 25 preguntas en 5 tareas; duración total 45 minutos.
- Reparto por tarea: T1 10 (selección múltiple), T2 3 (verdadero/falso), T3 2, T4 3, T5 7 (selección múltiple, 3 opciones).
- APTO con 15 aciertos de 25 (60 %). Los errores y las respuestas en blanco no restan.
- Las preguntas de cada examen salen del banco de 300 del manual (el banco guarda la proporción: 120/36/24/36/84 = 12 × 10/3/2/3/7).

## Muestra para el validador (30 ids al azar, semilla 2027)

Comprobar en el PDF: el enunciado y la respuesta en la página indicada, y la letra en el solucionario.

| Id | Pág. PDF | Pregunta | Respuesta elegida |
|---|---|---|---|
| 1007 | 18 | ¿Cuál de estas fuerzas de seguridad es de ámbito autonómico? | c. Policía Foral de Navarra. |
| 1035 | 20 | Las instituciones de una comunidad autónoma son: el consejo de gobierno, el presidente y… | b. la asamblea legislativa. |
| 1040 | 21 | ¿Cuál de los siguientes cuerpos forma parte de las Fuerzas Armadas de España? | c. El Ejército del Aire. |
| 1041 | 21 | ¿Quiénes forman parte del Gobierno? | a. Los ministros. |
| 1056 | 22 | ¿Quién puede reinar en España? | c. Tanto los hombres como las mujeres. |
| 1081 | 23 | ¿Cómo se llama la policía autonómica del País Vasco? | a. Ertzaintza. |
| 1084 | 24 | ¿Quién puede presentar una queja al Defensor del Pueblo? | c. Todos los ciudadanos, españoles o extranjeros. |
| 1092 | 24 | España está organizada en… | b. comunidades autónomas. |
| 1093 | 24 | ¿Cuántos partidos políticos hay en España? | c. Muchos. |
| 1094 | 24 | ¿Dónde se vota para elegir al presidente del Gobierno? | b. En el Congreso de los Diputados. |
| 1113 | 26 | Algunos ciudadanos extranjeros pueden votar en las elecciones… | a. municipales. |
| 1117 | 26 | Los municipios y provincias forman parte de la Administración… | b. local. |
| 2011 | 34 | La Constitución reconoce el derecho de los ciudadanos a asociarse libremente. | a. Verdadero |
| 2022 | 34 | La atención sanitaria pública es gratuita. | a. Verdadero |
| 2028 | 35 | Todos los ciudadanos tienen acceso al sistema de Seguridad Social público, excepto si están desempleados. | b. Falso |
| 2035 | 35 | Los españoles deben ayudar en los casos de catástrofe o calamidad pública. | a. Verdadero |
| 3010 | 45 | ¿Cuál de estos ríos desemboca en el mar Mediterráneo? | b. El Júcar. |
| 3017 | 45 | ¿Cuál de estos ríos desemboca en el océano Atlántico? | a. El Guadalquivir. |
| 3019 | 45 | ¿En qué comunidad autónoma está la ciudad de Huesca? | b. Aragón. |
| 3022 | 45 | España está entre los países de Europa más… | b. montañosos. |
| 3023 | 45 | ¿En qué comunidad autónoma está el parque nacional de Monfragüe? | a. En Extremadura. |
| 4016 | 68 | ¿Qué celebramos el 24 de diciembre? | b. Nochebuena. |
| 4024 | 69 | ¿Qué toman los españoles la noche del 31 de diciembre para celebrar el cambio de año? | b. Uvas. |
| 4025 | 69 | ¿Qué mujer es autora del cuadro La verbena? | a. Maruja Mallo. |
| 4028 | 69 | ¿Qué tres culturas convivieron en la España medieval? | a. La cristiana, la judía y la musulmana. |
| 5002 | 93 | ¿Cuál es el documento que certifica el lugar de residencia del titular? | a. El certificado de empadronamiento. |
| 5017 | 94 | En España está permitido el matrimonio… | b. entre personas del mismo y diferente sexo. |
| 5022 | 95 | En una comunidad de vecinos, una de las normas es… | b. no molestar con ruido. |
| 5024 | 95 | La sidra es una bebida típica de… | a. Asturias. |
| 5044 | 96 | España exporta productos principalmente a países… | b. de la Unión Europea. |
