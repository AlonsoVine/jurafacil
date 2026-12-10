# Jura Fácil (repo `nacionalia`)

App web (PWA) gratuita para preparar los dos exámenes de la nacionalidad española por residencia: el **CCSE** y el **DELE A2**. Interfaz en español, inglés, francés, árabe y urdu. Parte de [Autónoma](../autonoma/CEO.md). El nombre de trabajo era «Nacionalia»; se cambió porque ya lo usa un bufete del sector (ver `docs/exploracion.md` §7).

**No es una web oficial.** Las preguntas del CCSE salen del manual público del Instituto Cervantes, que se cita como fuente.

## Estructura
- `app/`: la web estática que se publica (sin compilación). Datos en `app/data/` y textos de la interfaz en `app/js/i18n.js`.
- `content/scripts/build_ccse.py`: reconstruye `app/data/ccse.json` desde el PDF oficial (`content/fuente/`, que no se sube al repo).
- `content/scripts/build-seo.mjs`: genera las páginas SEO por idioma, `sitemap.xml` y `robots.txt`. Ejecútalo con `BASE=https://<dominio>/ node content/scripts/build-seo.mjs`.
- `content/scripts/icons.py`: genera los PNG del icono.
- `docs/`: la exploración de mercado y la validación adversaria.

## Probar en local
`python3 -m http.server 8765 --directory app`

## Publicar
GitHub Pages con `.github/workflows/pages.yml`, que publica `app/` en cada push a `main`. Al cambiar los archivos, sube `VERSION` en `app/sw.js`.

## Analítica
Cloudflare Web Analytics, sin cookies. Para activarla, pon el token en `app/js/config.js` (vacío = desactivada).
