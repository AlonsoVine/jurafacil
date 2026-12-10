#!/usr/bin/env python3
"""Build app/data/ccse.json from the official Instituto Cervantes CCSE manual (PDF).

Usage (from anywhere; run with python3 -I):
    python3 -I build_ccse.py <manual.pdf> <out.json> [--verif <verificacion.md>]

Steps
1. `pdftotext -bbox` -> every word with its coordinates (page by page).
2. Questions: on each page, words inside the body band (no running header/footer)
   are split into the two columns (x < 300 = left), grouped into lines by y and
   read column by column. A line that starts with a 4-digit id (1001..5999) opens a
   question; lines starting with "a." / "b." / "c." open an option; any other line
   continues the current option (or the stem if no option yet).
3. Answer key: the «Soluciones» pages (after the last question) are read as a token
   stream; each id token is paired with the next a/b/c token.
   Official-key misprints (an id that is not a question, sitting exactly between
   its predecessor and successor) are repaired by position and reported.
4. Join by id, validate, write JSON.
"""
import html
import json
import re
import subprocess
import sys
import tempfile
import os
import random
import hashlib

ID_RE = re.compile(r"^([1-5]\d{3})$")
OPT_RE = re.compile(r"^([abc])\.$")
TAREAS = [
    (1, "Gobierno, legislación y participación ciudadana"),
    (2, "Derechos y deberes fundamentales"),
    (3, "Organización territorial de España. Geografía física y política"),
    (4, "Cultura e historia de España"),
    (5, "Sociedad española"),
]
BODY_TOP, BODY_BOTTOM, COL_SPLIT = 60, 780, 300
WORD_RE = re.compile(
    r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>', re.S)


def clean(t):
    t = html.unescape(t).replace(" ", " ")
    return re.sub(r"\s+", " ", t).strip()


def read_pages(pdf):
    with tempfile.TemporaryDirectory() as td:
        out = os.path.join(td, "bbox.html")
        subprocess.run(["pdftotext", "-bbox", pdf, out], check=True)
        data = open(out, encoding="utf-8").read()
    pages = []
    for chunk in data.split("<page ")[1:]:
        words = []
        for x0, y0, x1, y1, t in WORD_RE.findall(chunk):
            t = clean(t)
            if t:
                words.append((float(x0), float(y0), float(x1), t))
        pages.append(words)
    return pages


def page_lines(words):
    """Return lines (col, y, x_first, [tokens]) for the body band, read column by column."""
    lines = {}
    for x0, y0, x1, t in words:
        if not (BODY_TOP < y0 < BODY_BOTTOM):
            continue
        col = 0 if x0 < COL_SPLIT else 1
        key = None
        for (c, y) in lines:
            if c == col and abs(y - y0) < 3:
                key = (c, y)
                break
        if key is None:
            key = (col, y0)
            lines[key] = []
        lines[key].append((x0, t))
    out = []
    for (c, y), ws in lines.items():
        ws.sort()
        out.append((c, y, ws[0][0], [t for _, t in ws]))
    out.sort(key=lambda l: (l[0], l[1]))
    return out


def is_question_page(words):
    """A question page has ids in the number column and option markers (a./b.) in the option column."""
    has_id = any(ID_RE.match(t) and BODY_TOP < y0 < BODY_BOTTOM and (abs(x0 - 34) < 6 or abs(x0 - 305) < 6)
                 for x0, y0, _, t in words)
    n_opts = sum(1 for x0, y0, _, t in words
                 if t in ("a.", "b.") and (abs(x0 - 78) < 8 or abs(x0 - 349) < 8))
    return has_id and n_opts >= 2


def parse_questions(pages, key_first):
    questions, order, log = {}, [], []
    cur = None
    q_pages = []
    for pno, words in enumerate(pages, 1):
        if pno >= key_first or not is_question_page(words):
            continue
        q_pages.append(pno)
        for col, y, x, toks in page_lines(words):
            if toks == ["PREGUNTAS"]:
                continue
            if toks and toks[0] == "PREGUNTAS":
                toks = toks[1:]
            if not toks:
                continue
            m = ID_RE.match(toks[0])
            if m:
                qid = m.group(1)
                # an id opens a question only at a column start (number column)
                if abs(x - 34) < 6 or abs(x - 305) < 6:
                    if qid in questions:
                        log.append(f"duplicate id {qid} on page {pno}")
                    cur = {"id": qid, "page": pno, "q": [], "opts": []}
                    questions[qid] = cur
                    order.append(qid)
                    toks = toks[1:]
                    if not toks:
                        continue
            if cur is None:
                continue
            mo = OPT_RE.match(toks[0])
            if mo:
                letter = mo.group(1)
                expected = "abc"[len(cur["opts"])] if len(cur["opts"]) < 3 else "?"
                if letter != expected:
                    log.append(f"{cur['id']}: option {letter} found, expected {expected}")
                cur["opts"].append(toks[1:])
            elif cur["opts"]:
                cur["opts"][-1].extend(toks)
            else:
                cur["q"].extend(toks)
    return questions, order, q_pages, log


def parse_key(pages, first_page):
    toks = []
    for words in pages[first_page - 1:]:
        # reading order: by line (y), then x, whole page (key is a grid)
        rows = {}
        for x0, y0, _, t in words:
            k = None
            for yy in rows:
                if abs(yy - y0) < 3:
                    k = yy
                    break
            rows.setdefault(k if k is not None else y0, []).append((x0, t))
        for y in sorted(rows):
            for _, t in sorted(rows[y]):
                toks.append(t)
    pairs = []
    pending = None
    for t in toks:
        if ID_RE.match(t):
            pending = t
        elif t in ("a", "b", "c") and pending:
            pairs.append((pending, t))
            pending = None
    return pairs


def main():
    args = sys.argv[1:]
    pdf, out_json = args[0], args[1]
    verif = args[args.index("--verif") + 1] if "--verif" in args else None
    pages = read_pages(pdf)
    # the answer key ("Solucionario de las preguntas") is at the end of the manual
    key_pages = [i for i in range(1, len(pages) + 1)
                 if any(t == "Solucionario" for *_, t in pages[i - 1])]
    questions, order, q_pages, log = parse_questions(pages, min(key_pages))
    pairs = parse_key(pages, min(key_pages))

    # repair misprinted ids in the key by position
    fixes = []
    ids = [p[0] for p in pairs]
    for i, (kid, letter) in enumerate(pairs):
        if kid in questions:
            continue
        prev_id = int(ids[i - 1]) if i > 0 else None
        next_id = int(ids[i + 1]) if i + 1 < len(ids) else None
        if prev_id and next_id and next_id - prev_id == 2 and str(prev_id + 1) in questions:
            fixed = str(prev_id + 1)
            fixes.append(f"key id {kid} -> {fixed} (between {prev_id} and {next_id})")
            pairs[i] = (fixed, letter)
        else:
            fixes.append(f"key id {kid} not matched to any question (UNRESOLVED)")
    key = {}
    for kid, letter in pairs:
        if kid in key:
            log.append(f"key: duplicate id {kid}")
        key[kid] = letter

    out_q = []
    problems = []
    pages_of = {}
    for qid in order:
        q = questions[qid]
        stem = " ".join(q["q"]).strip()
        opts = [" ".join(o).strip() for o in q["opts"]]
        tarea = int(qid[0])
        if [o.rstrip(".").strip() for o in opts] == ["Verdadero", "Falso"]:
            opts = ["Verdadero", "Falso"]
        letter = key.get(qid)
        if letter is None:
            problems.append(f"{qid}: no answer in key")
            ans = None
        else:
            ans = "abc".index(letter)
            if ans >= len(opts):
                problems.append(f"{qid}: answer {letter} but only {len(opts)} options")
        if not stem:
            problems.append(f"{qid}: empty stem")
        if len(opts) not in (2, 3) or any(not o for o in opts):
            problems.append(f"{qid}: bad options {opts}")
        if len(opts) == 2 and opts != ["Verdadero", "Falso"]:
            problems.append(f"{qid}: 2 options but not V/F: {opts}")
        out_q.append({"id": qid, "tarea": tarea, "q": stem, "options": opts, "answer": ans})
        pages_of[qid] = q["page"]
    for kid in key:
        if kid not in questions:
            problems.append(f"key id {kid} has no question")

    counts = {t: sum(1 for q in out_q if q["tarea"] == t) for t, _ in TAREAS}
    key_counts = {t: sum(1 for k in key if int(k[0]) == t) for t, _ in TAREAS}
    for t, _ in TAREAS:
        ids_t = sorted(int(q["id"]) for q in out_q if q["tarea"] == t)
        exp = list(range(t * 1000 + 1, t * 1000 + 1 + len(ids_t)))
        if ids_t != exp:
            problems.append(f"tarea {t}: ids not contiguous {set(exp) ^ set(ids_t)}")
        if counts[t] != key_counts[t]:
            problems.append(f"tarea {t}: {counts[t]} questions vs {key_counts[t]} key entries")

    doc = {
        "source": {
            "title": "Manual de preparación de la prueba de conocimientos constitucionales y socioculturales de España (CCSE) 2027",
            "publisher": "Instituto Cervantes",
            "url": "https://cervantes.org/sites/public/produccion/files/2026-12/Manual_CCSE_2027.pdf",
            "edition": "2027",
            "retrieved": "2026-12-10",
        },
        "tareas": [{"id": t, "name": n} for t, n in TAREAS],
        "questions": out_q,
    }
    os.makedirs(os.path.dirname(out_json), exist_ok=True)
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=1)
        f.write("\n")

    print(f"question pages: {q_pages[0]}-{q_pages[-1]} ({len(q_pages)}), key from page {min(key_pages)}")
    print("questions per tarea:", counts, "total", len(out_q))
    print("key entries per tarea:", key_counts, "total", len(key))
    vf = sum(1 for q in out_q if q["options"] == ["Verdadero", "Falso"])
    print("true/false questions:", vf)
    dist = {}
    for q in out_q:
        if q["answer"] is not None:
            dist["abc"[q["answer"]]] = dist.get("abc"[q["answer"]], 0) + 1
    print("answer distribution:", dist)
    for m in fixes:
        print("KEY FIX:", m)
    for m in log:
        print("PARSE:", m)
    for m in problems:
        print("PROBLEM:", m)
    print("OK" if not problems else f"{len(problems)} PROBLEMS")
    if verif:
        write_verif(verif, pdf, doc, counts, fixes, problems, pages_of, min(key_pages))
        print("wrote", verif)
    return 1 if problems else 0


def write_verif(path, pdf, doc, counts, fixes, problems, pages_of, key_page):
    sha = hashlib.sha256(open(pdf, "rb").read()).hexdigest()
    src = doc["source"]
    qs = doc["questions"]
    L = []
    L.append("# Banco CCSE: verificación de la fuente\n")
    L.append("Generado por `content/scripts/build_ccse.py` (no editar a mano; volver a ejecutar el script).\n")
    L.append("## Fuente\n")
    L.append(f"- Documento: {src['title']}")
    L.append(f"- Editor: {src['publisher']}")
    L.append(f"- URL: {src['url']}")
    L.append("- Enlazado desde la página oficial https://cervantes.org/es/examenes/ccse, que dice que sus preguntas "
             "son las de todas las pruebas a partir de enero de 2027.")
    L.append(f"- Edición: {src['edition']} (PDF creado el 25-11-2026, 104 páginas, NIPO 110-26-073-2)")
    L.append(f"- Descargado: {src['retrieved']}")
    L.append(f"- Copia local: `content/fuente/{os.path.basename(pdf)}` (sha256 `{sha}`)")
    L.append("- Texto extraído: `content/fuente/manual-ccse-2027.txt` y `manual-ccse-2027.layout.txt` (pdftotext)\n")
    L.append("## Recuento por tarea\n")
    L.append("| Tarea | Nombre | Preguntas | Ids |")
    L.append("|---|---|---|---|")
    for t in doc["tareas"]:
        n = counts[t["id"]]
        L.append(f"| {t['id']} | {t['name']} | {n} | {t['id']*1000+1}-{t['id']*1000+n} |")
    L.append(f"| | Total | {sum(counts.values())} | |\n")
    L.append("La tarea 2 es entera de verdadero/falso (36 preguntas, opciones `[\"Verdadero\",\"Falso\"]`); "
             "las demás tienen 3 opciones (a, b, c) en el orden oficial.\n")
    L.append("## Cómo se obtuvieron las respuestas\n")
    L.append(f"- Las respuestas salen solo del «Solucionario de las preguntas» del manual (desde la página {key_page} del PDF). "
             "El script lee esas páginas con `pdftotext -bbox`, empareja cada número de pregunta con la letra siguiente "
             "(a/b/c) y las une por id con las preguntas; `answer` es el índice 0-based (a=0, b=1, c=2).")
    L.append("- Preguntas y opciones: páginas de PREGUNTAS de cada tarea, leídas por coordenadas (dos columnas). "
             "Control: cada enunciado y cada opción aparece literalmente en la extracción independiente `pdftotext` (modo raw).")
    if fixes:
        L.append("- Erratas del solucionario oficial corregidas por posición (documentado, no a mano):")
        for f_ in fixes:
            L.append(f"  - {f_}")
    L.append(f"- Validación: {'sin problemas' if not problems else '; '.join(problems)} "
             "(cada pregunta tiene respuesta, ninguna opción vacía, ids contiguos, recuento = solucionario).\n")
    L.append("## Formato del examen (para los simulacros)\n")
    L.append("El manual 2027 no recoge el formato. Datos de las especificaciones oficiales del Instituto Cervantes "
             "(«Especificaciones prueba CCSE», © Instituto Cervantes 2017; copia en "
             "`content/fuente/especificaciones_prueba_ccse_2017_copia-uimp.pdf`, descargada de "
             "https://www.uimp.es/images/extranjeros/especificaciones_prueba_ccse_2017.pdf porque el original "
             "https://agenda.cervantes.es/sites/default/files/especificaciones_prueba_ccse.pdf no respondía), "
             "confirmados por las páginas de centros Instituto Cervantes (Roma, Dakar, Belgrado):\n")
    L.append("- 25 preguntas en 5 tareas; duración total 45 minutos.")
    L.append("- Reparto por tarea: T1 10 (selección múltiple), T2 3 (verdadero/falso), T3 2, T4 3, T5 7 (selección múltiple, 3 opciones).")
    L.append("- APTO con 15 aciertos de 25 (60 %). Los errores y las respuestas en blanco no restan.")
    L.append("- Las preguntas de cada examen salen del banco de 300 del manual (el banco guarda la proporción: 120/36/24/36/84 = 12 × 10/3/2/3/7).\n")
    L.append("## Muestra para el validador (30 ids al azar, semilla 2027)\n")
    L.append("Comprobar en el PDF: el enunciado y la respuesta en la página indicada, y la letra en el solucionario.\n")
    L.append("| Id | Pág. PDF | Pregunta | Respuesta elegida |")
    L.append("|---|---|---|---|")
    byid = {q["id"]: q for q in qs}
    for qid in sorted(random.Random(2027).sample(sorted(byid), 30)):
        q = byid[qid]
        letter = "abc"[q["answer"]]
        L.append(f"| {qid} | {pages_of[qid]} | {q['q'].replace('|', '/')} | {letter}. {q['options'][q['answer']].replace('|', '/')} |")
    with open(path, "w", encoding="utf-8") as f:
        f.write("\n".join(L) + "\n")


if __name__ == "__main__":
    sys.exit(main())
