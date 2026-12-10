# Validación adversaria de Jura Fácil (antes de publicar)

Fecha: 2026-12-10. Revisión estática (sin servidor). No se ha tocado ningún archivo de `app/`.

Recuento: **BLOQUEANTE 0 · IMPORTANTE 8 · MENOR 21**

---

## 1. Exactitud del CCSE (resultado: correcto)

**Método independiente.** Leí el solucionario de `content/fuente/manual-ccse-2027.layout.txt` (líneas 4962-5160) con un parseo propio (pares «número + letra», sin usar `build_ccse.py`) y lo comparé con `app/data/ccse.json`.

- El solucionario tiene 300 entradas. Fuera de rango aparece solo **1125** (línea 5015: `1021 b · 1022 b · 1023 b · 1024 a · 1125 b`). Está entre 1024 y 1026 y no hay ninguna 1025, así que es una errata por 1025. **1025 → b** está confirmada por el contenido: «El Congreso de los Diputados y el Senado constituyen el poder…» → `legislativo.` (índice 1). Correcto.
- **Las 300 respuestas de `ccse.json` coinciden** con mi lectura del solucionario (0 discrepancias). Eso incluye los 30 ids de la muestra de `content/ccse-verificacion.md` y estos 20 elegidos por mí, repartidos por las 5 tareas: 1012, 1026, 1050, 1070, 1100, 1119, 2005, 2015, 2030, 3001, 3005, 3015, 4002, 4010, 4020, 4033, 5005, 5030, 5050, 5070 (más 5079 y 5081). En los 22 comprobé además que la respuesta tiene sentido por el contenido. Ninguna es dudosa.
- En la tarea 2, el manual ordena las opciones «a. Verdadero. / b. Falso.» (layout, línea 1505 y siguientes). El mapeo a=0 → Verdadero es correcto.
- Los 300 enunciados y las 264 opciones de las tareas 1, 3, 4 y 5 aparecen literalmente en `manual-ccse-2027.txt`: 0 textos inventados.
- Estructura: 300 ids únicos y 120/36/24/36/84 por tarea; 3 opciones en T1/T3/T4/T5 y 2 en T2.
- **Formato** (`app/js/app.js:28`, `EXAM_DEFAULT`: 25 preguntas, 45 min, aprobado con 15, reparto 10/3/2/3/7). Coincide con `content/ccse-verificacion.md` y con las especificaciones (`especificaciones_prueba_ccse_2017_copia-uimp.txt`, líneas 26-69). El manual de 2027 no recoge el formato (en el texto no aparecen «minutos», «APTO» ni «25 preguntas»). Por eso la fuente del formato es de 2017; ver MENOR-1.

---

## IMPORTANTE

**I-1. Texto de entrada falso sobre quién tiene que hacer el DELE A2 (4 idiomas).**
`content/scripts/build-seo.mjs:18, 31, 44, 57, 70`, que genera `app/{es,en,fr,ar,ur}/index.html`. Dice «si tu idioma no es el español / unless Spanish is your mother tongue / si votre langue n'est pas l'espagnol / إذا لم تكن الإسبانية لغتك الأم / اگر آپ کی مادری زبان ہسپانوی نہیں». La exención depende de la **nacionalidad** (nacionales de países o territorios con el español como idioma oficial), no de la lengua materna. Además contradice la FAQ de la misma página. Cambio:
- es: «si tu idioma no es el español» → «salvo que seas nacional de un país donde el español es idioma oficial»
- en: «unless Spanish is your mother tongue» → «unless you are a national of a Spanish-speaking country»
- fr: «si votre langue n’est pas l’espagnol» → «sauf si vous êtes ressortissant d’un pays hispanophone»
- ar: «إذا لم تكن الإسبانية لغتك الأم» → «إلا إذا كنت من مواطني بلد لغته الرسمية الإسبانية»
- ur: «اگر آپ کی مادری زبان ہسپانوی نہیں، تو DELE A2» → «اگر آپ کسی ہسپانوی بولنے والے ملک کے شہری نہیں ہیں تو DELE A2»

Después, volver a ejecutar `build-seo.mjs`.

**I-2. Error de español en un texto modelo del DELE.** En `app/data/dele.json`, w8 (el modelo empieza por «Hola, Mamadou»), pone «¡Qué bien que quieres venir!». «Qué bien que» exige subjuntivo. → «¡Qué bien que quieras venir!» (el recuento de palabras no cambia: 61). Es grave porque es un texto que se pone como modelo de corrección.

**I-3. En árabe, «اختيارياً» significa «opcional», no «de opción múltiple».** `build-seo.mjs:60` (FAQ de `app/ar/index.html`, también en el JSON-LD). Cambio: «25 سؤالاً اختيارياً من بنك عام فيه ${N} سؤالاً» → «25 سؤالاً من نوع الاختيار من متعدد من بنك عام فيه ${N} سؤال». Corrige también el número: tras 300 va el singular genitivo, «300 سؤال», no «300 سؤالاً». Lo mismo en `build-seo.mjs:55` (description): «(${N} سؤالاً من دليل» → «(${N} سؤال من دليل».

**I-4. El cronómetro del simulacro se atrasa o se para con la pantalla bloqueada o la pestaña en segundo plano.** `app/js/app.js:171, 207-212`: `left--` en cada tick de `setInterval`. Chrome limita los intervalos en segundo plano y iOS los congela al bloquear el móvil, así que el «simulacro de 45 min» puede durar mucho más. Le pasa lo mismo a la expresión oral (`app.js:340-342`). Arreglo: guardar `const endAt = Date.now() + cfg.minutes*60e3` y en cada tick calcular `left = Math.max(0, Math.round((endAt - Date.now())/1000))`. Hacer lo mismo en `deleSpeaking`, con un `endAt` por fase.

**I-5. El aviso legal no identifica al responsable ni da un contacto.** `app/privacidad.html:14-27`. La página se titula «Privacidad y aviso legal», pero no dice quién la ofrece ni cómo contactar. El RGPD (art. 13) lo exige desde que hay tratamiento: las IP pasan por GitHub Pages y, si se activa, por Cloudflare. La LSSI (art. 10) lo exige si hay actividad económica. Además, sin contacto no se pueden recibir peticiones de retirada del Instituto Cervantes (ver punto 3). Añadir una tarjeta «Responsable: [nombre o razón social], contacto: [email]» y una línea sobre GitHub Pages como alojamiento (registra IP; transferencia a EE. UU.).

**I-6. La página de privacidad dice que «Borrar mi progreso» lo borra todo, y no es así.** `app/privacidad.html:23` («Puedes borrarlo desde «Progreso»») frente a `app/js/app.js:387`, que solo borra `jurafacil.v1`. Los borradores de escritura se quedan en `localStorage` con la clave `jf.draft.<id>` (`app.js:259, 271`), y son textos libres que pueden llevar datos personales. Arreglo en `app.js:387`: `Object.keys(localStorage).filter(k => k === KEY || k.startsWith('jf.draft.')).forEach(k => localStorage.removeItem(k));`.

**I-7. En urdu, «Pregunta X de N» sale con el orden de palabras mal.** `app/js/app.js:130` monta `${t('question')} ${i+1} ${t('of')} ${n}`. En urdu queda «سوال 3 میں سے 25», que no es gramatical (el urdu diría «25 میں سے سوال 3»). Arreglo: una clave con plantilla, `qOf`, con `es: 'Pregunta {i} de {n}'`, `ur: '{n} میں سے سوال {i}'`, `ar: 'السؤال {i} من {n}'`, etc., y en `questionHTML` usar `t('qOf').replace('{i}', i+1).replace('{n}', n)`. Alternativa mínima: `ur.of: '/'` («سوال 3 / 25»).

**I-8. La etiqueta de contenido generado con IA no aparece en todas las pantallas que muestran ese contenido.** `aiLabel` sale en el menú del DELE (`app.js:233`) y en escritura (`app.js:269`), pero no en lectura (`deleReading`, `app.js:242-246`), ni en expresión oral (`deleSpeaking`, `app.js:334-339`), ni en pronunciación (`delePron`, `app.js:301-306`). El art. 50 de la Ley de IA de la UE aplica desde el 2-8-2026. Para textos de práctica el riesgo es bajo, pero si se va a etiquetar, que sea de forma uniforme: añadir `<p class="muted small">${esc(t('aiLabel'))}</p>` al final de esas tres vistas. Ver MENOR-20 sobre la página de privacidad.

---

## MENOR

**MENOR-1. Formato del CCSE con fuente de 2017.** `app/js/app.js:28`. Es correcto según las especificaciones de 2017 y los centros, pero el manual de 2027 no lo confirma. Conviene revisar `cervantes.org/es/examenes/ccse` antes de la convocatoria de enero de 2027 y decir en «Cómo es el examen» que el formato sale de las especificaciones oficiales de 2017.

**MENOR-2. Escapado incompleto: datos de `localStorage` y del JSON sin pasar por `esc()`.**
- `app.js:383`: `title="${e.d}: ${e.s}/${e.n}"`. Usar `${esc(e.d)}: ${+e.s}/${+e.n}` y `height:${(+e.s / +e.n) * 100}%`.
- `app.js:385`: `${k}: ${v}`. Usar `${esc(k)}: ${esc(v)}` (y mejor mostrar el título de la lectura que el id `r3`).
- `app.js:224`: `${p.minutes}`, `${p.tareas}` → `esc(...)`.
- `app.js:101-102`: `${t('ccseTitle')}`, `${t('deleTitle')}` → `esc(...)`.
- `app.js:261, 337`: `w.words[...]`, `s.prepMinutes` → `+valor`.

Hoy solo serviría para un XSS contra uno mismo. Pero en `alonsovine.github.io` **todas las webs del usuario comparten origen y `localStorage`**, así que otra web del mismo dominio podría escribir `jurafacil.v1`. Ver MENOR-3.

**MENOR-3. Origen compartido en GitHub Pages.** `localStorage`, cachés y permisos de micrófono se comparten con cualquier otro proyecto en `alonsovine.github.io`. Si se va a mantener mucho tiempo, conviene un dominio propio.

**MENOR-4. El service worker guarda en caché también los errores.** `app/sw.js:12-15` guarda cualquier respuesta: 404, 500 y las parciales 206 (con estas, `cache.put` lanza un rechazo que nadie recoge). Arreglo: `if (r.ok && r.status === 200) caches.open(VERSION).then((c) => c.put(e.request, copy));`.

**MENOR-5. El respaldo sin conexión rompe las subpáginas.** `app/sw.js:16`. Cualquier fallo de red devuelve `index.html`, también para CSS, JS e imágenes, y para `/jurafacil/fr/` si no se visitó antes. En ese caso se sirve el `index.html` raíz bajo `fr/`, sus rutas relativas (`css/app.css`) apuntan a `fr/css/...` y la página sale sin estilos ni JS. Arreglo: usar el respaldo solo si `e.request.mode === 'navigate'`; para lo demás, `Response.error()`. Añadir `es/`, `en/`, `fr/`, `ar/` y `ur/` a `CORE`.

**MENOR-6. «Red primero» sin tiempo límite.** `app/sw.js:12`. Con mala cobertura (algo habitual en el móvil), la app espera hasta que el `fetch` falla, que puede tardar decenas de segundos. Opciones: usar «stale-while-revalidate» para `data/*.json` y estáticos, o cortar la espera a unos 3 s con `Promise.race`.

**MENOR-7. `CORE` incompleto.** `app/sw.js:3-4`. Faltan `icons/apple-touch-icon.png`, `icons/icon-512.png` e `icons/icon-maskable-512.png`, que el manifest y el HTML referencian.

**MENOR-8. Al salir del simulacro se pierde sin aviso.** `app.js:76` (`route()` hace `clearTimer()`). En el examen siguen visibles «Inicio» y «Progreso» en la cabecera, y un toque descarta el examen sin confirmar ni guardar. Arreglo: un indicador `examRunning`; en `route()`, si está activo, `confirm(t('confirmFinish'))` y llamar a `finish()` o volver al hash anterior.

**MENOR-9. «Otro simulacro» recarga la página entera.** `app.js:187`: `onclick="location.reload()"` en línea, que no es compatible con una CSP futura y recarga todo. Arreglo: un `<button id="again">` con `onclick = () => route()`.

**MENOR-10. Nota máxima fija.** `app.js:382`: `best + '/25'`. Usar `${best}/${examCfg().questions}`.

**MENOR-11. El micrófono puede quedarse abierto.** `app.js:346-358`. Si el usuario navega mientras `getUserMedia` está pendiente, el `MediaRecorder` arranca después de que `route()` haya llamado a `stopSpeech()`, y el micrófono queda grabando sin interfaz. Además, un doble toque en «Habla →» crea dos grabadores (el `onclick` cambia después del `await`). Arreglo: poner `$('#go').onclick = endSpeak` antes del `await`, y tras el `await` comprobar `if (!document.getElementById('clock')) { stream.getTracks().forEach(t => t.stop()); return; }`. Revocar la URL del blob con `URL.revokeObjectURL` al salir.

**MENOR-12. `?lang=` no se respeta si ya hay un idioma guardado.** `app.js:12`. `store.lang || pickLang()` ignora el `?lang=fr` de los botones de las páginas SEO cuando el usuario ya eligió otro idioma. Arreglo: `let lang = (q && LANGS[q]) ? q : (store.lang || pickLang());` (leyendo `q` arriba).

**MENOR-13. Textos fijos en español.** `app.js:261` usa «palabras» aunque existe `t('words')`: cambiar por `${esc(t('words'))}`. `document.title` no se traduce. En las páginas SEO, el pie dice «Privacidad» en todos los idiomas (`build-seo.mjs:129`): usar la traducción de `T[l].privacy`.

**MENOR-14. Enlace caducado en la fuente del formato DELE.** En `app/data/dele.json`, `format.source` (`examenes.cervantes.es/...Guia_de_examen.pdf`) ya redirige a la portada genérica, según la propia nota del JSON. El enlace de `app.js:226` lleva a una página que no es la fuente. Cambiar por `https://cervantes.org/es/examenes/dele` o quitarlo.

**MENOR-15. `robots.txt` y `hreflang` de la raíz.** `app/robots.txt` en `/jurafacil/robots.txt` no lo lee ningún buscador, porque solo vale en la raíz del dominio: enviar el sitemap por Search Console. `app/index.html:13-17` usa `hreflang` relativos, sin `x-default` y sin `canonical`. Poner URLs absolutas como en las páginas SEO, o quitarlos de la raíz y dejar `<link rel="canonical" href="https://alonsovine.github.io/jurafacil/">`.

**MENOR-16. Flecha en sentido contrario en las páginas RTL.** `build-seo.mjs:127`: «→ ابدأ التدريب» va dentro de una tarjeta `dir="ltr" lang="es"`, con la flecha al revés para árabe y urdu. Sacar el párrafo del enlace fuera de la tarjeta, o ponerle `dir="${p.dir}" lang="${l}"` y usar `${p.dir==='rtl'?'←':'→'}`.

**MENOR-17. DELE r2: pronombre ambiguo.** En `dele.json`, r2, «Solo tienes que decírselo antes del jueves»: el «se» puede ser Javier o Lucía, y la pregunta 4 da por hecho que es Javier. → «Solo tienes que decírselo a Javier antes del jueves.»

**MENOR-18. DELE r8: construcción normativa.** «Les pedimos venir sin niños» → «Les pedimos que vengan sin niños.»

**MENOR-19. DELE w7: el modelo no cubre un punto de la tarea.** La tarea pide «cuándo se celebra» y el modelo no lo dice. Sin salir de 70-80 palabras: cambiar «Me gustan las dos fiestas.» por «Su fecha cambia cada año.» (las mismas 5 palabras; el total sigue en 70).

**MENOR-20. Privacidad incompleta o vaga.** `privacidad.html:26`: «podemos usar Cloudflare Web Analytics». Hoy está desactivado (`js/config.js`, `cfBeacon: ''`); al activarlo, poner «usamos» y enlazar la política de Cloudflare. Otros puntos:
- `:31`: el resumen en inglés no menciona el reconocimiento de voz.
- Faltan los enlaces a la política de LanguageTool y la mención de transferencias (Google, Cloudflare y GitHub en EE. UU.; LanguageTool en Alemania).
- La página solo está en español, y buena parte del público lee árabe o urdu: traducir al menos el resumen.
- Mencionar aquí también la autoría con IA (hoy solo lo dice `:18`, que está bien).

**MENOR-21. FAQ inexacta en en/fr/ur.** «25 multiple-choice / à choix multiple / کثیر انتخابی» (`build-seo.mjs:34, 47, 73`), pero la tarea 2 es de verdadero o falso. → en: «25 multiple-choice and true/false questions»; fr: «25 questions à choix multiple ou vrai/faux»; ur: «25 کثیر انتخابی اور درست/غلط سوالات». La versión en español («tipo test») está bien.

---

## 2. DELE (resumen de la revisión)

- **Lecturas revisadas a fondo:** r1, r2, r3, r5, r7, r9, r11 y r12, además de un repaso de r4, r6, r8 y r10. Todas las respuestas marcadas son correctas y no tienen ambigüedad real, salvo el matiz de r2 (MENOR-17). El nivel de lengua es adecuado para A2: frases cortas, presente y pretérito, vocabulario de trámites. Las respuestas están bien repartidas (a 14 · b 17 · c 14).
- **Modelos de escritura:** los 8 están dentro de su rango con el mismo recuento que la app (`\S+`): w1 66/60-70, w2 68/60-70, w3 73/70-80, w4 62/60-70, w5 75/70-80, w6 64/60-70, w7 70/70-80, w8 61/60-70. **w7 está justo en el mínimo**: si se edita, no quitar palabras. Errores: I-2 (w8) y MENOR-19 (w7).
- El formato DELE de `dele.json` (60/40/45/12 min + 12 de preparación; 30/50 por grupo; 60-70 y 70-80 palabras) coincide con la guía de 2020.
- Oral y pronunciación: español correcto y natural, sin errores.

## 3. Aspectos legales y de marca

- **Ningún archivo da a entender que la web sea oficial.** `index.html` (description: «Web no oficial»), el pie (`disclaimer`, en los 5 idiomas), `privacidad.html:17`, el `manifest` («App no oficial») y las 5 páginas SEO (pie y FAQ) lo dicen. El icono (`icons/icon.svg`) es propio y no imita el logotipo del Cervantes. Usar el nombre «Instituto Cervantes» para citar la fuente es un uso nominativo y está bien. Solo hay que evitar «oficial» en los títulos, y hoy no aparece.
- **Lo que no se puede comprobar:** el aviso «no oficial» solo se pinta con JS (`index.html:28`, `#foot-disclaimer` vacío). Valdría la pena ponerlo también en el HTML estático (MENOR, incluido en MENOR-13).
- **Copiar las 300 preguntas (solo nota):** el manual lleva «© Instituto Cervantes 2027» (txt, línea 59) y no tiene licencia de reutilización. No es una norma legal, así que no le alcanza la exclusión del art. 13 de la LPI. Copiar el banco entero tampoco es una «cita» del art. 32. El riesgo práctico parece bajo o moderado: el Cervantes publica el banco gratis para preparar el examen, hay varias apps que hacen lo mismo, la web es gratuita, sin publicidad y cita la fuente, y el PDF no se redistribuye (está en `.gitignore`). Para reducirlo: dar un contacto para peticiones de retirada (I-5), no monetizar el banco, mantener el enlace a la fuente oficial y no reproducir figuras ni textos del manual.

## 4. Traducciones (`app/js/i18n.js`): cambios recomendados (MENOR, no cuentan aparte)

**fr**
- `progress: 'Progrès'` → `'Ma progression'`
- `failed: 'Échoué'` → `'Non réussi'`
- `correct: 'Correct !'` → `'Bonne réponse !'`
- `mockDesc: '… avec chrono.'` → `'25 questions comme à l’examen, avec chronomètre.'`
- `mistakesDesc: 'Seulement les questions ratées.'` → `'Uniquement les questions que vous avez ratées.'`

**en**
- `correctBtn: 'Correct'` → `'Check my text'` (no confundir con «Correct!»). Ajustar también «tap “Correct”» en `ltNotice` y en `privacidad.html:31`.
- `failed: 'Fail'` / `passed: 'Pass'` → `'Not passed'` / `'Passed'`

**ar**
- `mock: 'امتحان تجريبي بالوقت'` → `'امتحان تجريبي محدد بالوقت'` (lo mismo en `build-seo.mjs:55, 63`: «امتحانات تجريبية بالوقت» → «امتحانات تجريبية محددة بالوقت»)
- `speakingDesc: 'مونولوجات بالوقت وتسجيل وتدريب على النطق.'` → `'حديث فردي محدد بالوقت، مع التسجيل والتدريب على النطق.'`
- `confirmFinish: '… الأسئلة بلا إجابة تُحسب خطأ.'` → `'هل تريد إنهاء الامتحان التجريبي؟ الأسئلة التي لم تُجب عنها تُحسب إجابات خاطئة.'`
- `answered: 'مُجابة'` → `'تمت الإجابة عنها'`
- `examFormat: 'كيف هو الامتحان'` → `'شكل الامتحان'`
- `build-seo.mjs` (FAQ DELE): «بلد أو إقليم لغته الرسمية الإسبانية» → «بلد أو إقليم تكون الإسبانية لغة رسمية فيه»

**ur**
- `home: 'ہوم'` → `'مرکزی صفحہ'`
- `answered: 'جواب دیے'` → `'جواب دیے گئے'`
- `mastered: 'مکمل یاد'` → `'یاد ہو گئے'`
- `speakingDesc: 'وقت کے ساتھ گفتگو، …'` → `'وقت کی پابندی کے ساتھ اکیلے بولنے کی مشق، ریکارڈنگ اور تلفظ کی مشق۔'`
- `points: 'آپ کی تحریر میں یہ شامل ہو:'` → `'آپ کی تحریر میں یہ نکات شامل ہوں:'`
- `build-seo.mjs:70`: «دو امتحان پاس کرنا ضروری ہیں» → «دو امتحان پاس کرنا ضروری ہے»
- `build-seo.mjs:76`: «DELE A2 کی پڑھائی» («پڑھائی» significa «estudios o enseñanza») → «DELE A2 کے پڑھنے کے متن»
- Orden de «Pregunta X de N»: ver I-7.

## 5. Código: lo que está bien

- **No hay rutas absolutas «/…»** en `app/` (ni en HTML ni en JS). `fetch('data/…')`, `register('sw.js')`, el manifest (`start_url: "./#/"`, `scope: "./"`) y las páginas SEO (`../`) funcionan bajo `/jurafacil/`.
- Todo el texto dinámico de los JSON pasa por `esc()`, salvo las excepciones numéricas o de `localStorage` de MENOR-2.
- RTL: `dir` se aplica en `<html>`, las preguntas en español se fuerzan a `dir="ltr"`, la flecha de volver se invierte y el CSS usa `text-align: start`.
- El simulacro coge 10/3/2/3/7 preguntas al azar por tarea; las preguntas sin responder cuentan como fallo, y el aprobado se compara con `cfg.pass`.
- `.claude/` y `.mcp.json` dentro de `app/` están en `.gitignore`, así que no llegan al artefacto de Pages.
