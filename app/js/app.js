import { LANGS, T } from './i18n.js';

// ---------- estado ----------
const KEY = 'jurafacil.v1';
const store = load();
function load() {
  try { return Object.assign({ lang: null, ccse: {}, exams: [], dele: { reading: {} } }, JSON.parse(localStorage.getItem(KEY) || '{}')); }
  catch { return { lang: null, ccse: {}, exams: [], dele: { reading: {} } }; }
}
function save() { localStorage.setItem(KEY, JSON.stringify(store)); }

const qLang = new URLSearchParams(location.search).get('lang');
let lang = (qLang && LANGS[qLang]) ? qLang : (store.lang || pickLang());
if (qLang && LANGS[qLang] && store.lang !== qLang) { store.lang = qLang; save(); }
function pickLang() {
  const q = new URLSearchParams(location.search).get('lang');
  if (q && LANGS[q]) return q;
  for (const l of navigator.languages || [navigator.language || 'es']) {
    const c = (l || '').slice(0, 2);
    if (LANGS[c]) return c;
  }
  return 'es';
}
const t = (k) => (T[lang] && T[lang][k]) || T.es[k] || k;

// ---------- datos ----------
let CCSE = null, DELE = null;
async function getCCSE() { return CCSE ||= await (await fetch('data/ccse.json')).json(); }
async function getDELE() { return DELE ||= await (await fetch('data/dele.json')).json(); }
const EXAM_DEFAULT = { questions: 25, minutes: 45, pass: 15, perTarea: { 1: 10, 2: 3, 3: 2, 4: 3, 5: 7 } };
const examCfg = () => Object.assign({}, EXAM_DEFAULT, (CCSE && CCSE.exam) || {});

// ---------- utilidades ----------
const $ = (s, r = document) => r.querySelector(s);
const app = () => $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const track = (name) => { try { window.jfTrack && window.jfTrack(name); } catch {} };
let timer = null;
let examRunning = null; // función finish() del simulacro en curso
function clearTimer() { if (timer) { clearInterval(timer); timer = null; } }

function record(id, ok) {
  const r = store.ccse[id] || { c: 0, w: 0 };
  ok ? r.c++ : r.w++;
  r.last = ok ? 1 : 0;
  store.ccse[id] = r;
  save();
}

// ---------- marco ----------
function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = LANGS[lang].dir;
  $('#nav-home').textContent = t('home');
  $('#nav-progress').textContent = t('progress');
  $('#lang-select').value = lang;
  $('#foot-disclaimer').textContent = t('disclaimer');
  $('#foot-privacy').textContent = t('privacy');
}
function setLang(l) { lang = l; store.lang = l; save(); applyLang(); route(); }

// ---------- rutas ----------
const routes = [
  [/^$/, home],
  [/^ccse$/, ccseMenu],
  [/^ccse\/exam$/, ccseExam],
  [/^ccse\/tarea\/(\d)$/, (m) => ccsePractice('t', +m[1])],
  [/^ccse\/fallos$/, () => ccsePractice('fallos')],
  [/^dele$/, deleMenu],
  [/^dele\/lectura\/(\w+)$/, (m) => deleReading(m[1])],
  [/^dele\/escritura\/(\w+)$/, (m) => deleWriting(m[1])],
  [/^dele\/oral\/(\w+)$/, (m) => deleSpeaking(m[1])],
  [/^dele\/pronunciacion$/, delePron],
  [/^progreso$/, progress],
];
async function route() {
  if (examRunning && !location.hash.startsWith('#/ccse/exam')) {
    const fin = examRunning;
    if (confirm(t('confirmFinish'))) { fin(); return; }
    examRunning = null;
  }
  clearTimer();
  examRunning = null;
  stopSpeech();
  const h = location.hash.replace(/^#\/?/, '');
  for (const [re, fn] of routes) {
    const m = h.match(re);
    if (m) {
      try { await fn(m); } catch (e) { console.error(e); app().innerHTML = `<p class="card">Error: ${esc(e.message)}</p>`; }
      window.scrollTo(0, 0);
      track(h || 'home');
      return;
    }
  }
  location.hash = '#/';
}

function header(title, backTo = '#/') {
  return `<div class="bar"><a class="back" href="${backTo}" aria-label="${esc(t('back'))}">${LANGS[lang].dir === 'rtl' ? '→' : '←'}</a><h1>${esc(title)}</h1></div>`;
}

// ---------- inicio ----------
function home() {
  app().innerHTML = `
    <section class="hero">
      <p class="lead">${esc(t('tagline'))}</p>
    </section>
    <a class="tile tile-ccse" href="#/ccse"><span class="tile-k">1</span><span><strong>${esc(t('ccseTitle'))}</strong><small>${esc(t('ccseDesc'))}</small></span></a>
    <a class="tile tile-dele" href="#/dele"><span class="tile-k">2</span><span><strong>${esc(t('deleTitle'))}</strong><small>${esc(t('deleDesc'))}</small></span></a>
    <p class="muted center">${esc(t('offline'))}</p>
    <button id="install" class="btn ghost hidden">${esc(t('install'))}</button>`;
  setupInstall();
}

// ---------- CCSE ----------
async function ccseMenu() {
  const d = await getCCSE();
  const wrongN = d.questions.filter((q) => store.ccse[q.id] && store.ccse[q.id].last === 0).length;
  const cfg = examCfg();
  app().innerHTML = header('CCSE') + `
    <a class="tile" href="#/ccse/exam"><span class="tile-k">⏱</span><span><strong>${esc(t('mock'))}</strong><small>${esc(t('mockDesc'))}</small></span></a>
    <a class="tile" href="#/ccse/fallos"><span class="tile-k">↺</span><span><strong>${esc(t('mistakes'))} (${wrongN})</strong><small>${esc(t('mistakesDesc'))}</small></span></a>
    <h2>${esc(t('practice'))}</h2>
    <p class="muted">${esc(t('practiceDesc'))}</p>
    ${d.tareas.map((ta) => {
      const qs = d.questions.filter((q) => q.tarea === ta.id);
      const done = qs.filter((q) => store.ccse[q.id]).length;
      return `<a class="row" href="#/ccse/tarea/${ta.id}"><span class="row-k">${ta.id}</span><span class="row-t" lang="es">${esc(ta.name)}</span><span class="row-n">${done}/${qs.length}</span></a>`;
    }).join('')}
    <details class="card"><summary>${esc(t('examFormat'))}</summary>
      <p>${cfg.questions} · ${cfg.minutes} min · ${esc(t('passMark'))}</p>
      <p class="muted">${esc(t('source'))}: <a href="${esc(d.source.url)}" rel="noopener" target="_blank">${esc(d.source.title)}</a> (${esc(d.source.publisher)}, ${esc(d.source.edition)})</p>
    </details>`;
}

function questionHTML(q, i, n, chosen, reveal) {
  return `<div class="qhead"><span>${esc(t('qOf').replace('{i}', i + 1).replace('{n}', n))}</span><span class="pill">${esc(t('tarea'))} ${q.tarea}</span></div>
    <p class="q" lang="es" dir="ltr">${esc(q.q)}</p>
    <div class="opts" dir="ltr" lang="es">${q.options.map((o, k) => {
      let cls = 'opt';
      if (chosen === k) cls += ' chosen';
      if (reveal) { if (k === q.answer) cls += ' ok'; else if (chosen === k) cls += ' ko'; }
      return `<button class="${cls}" data-k="${k}"><span class="letter">${'abc'[k] || k + 1}</span><span>${esc(o)}</span></button>`;
    }).join('')}</div>`;
}

async function ccsePractice(mode, tarea) {
  const d = await getCCSE();
  let qs = mode === 't' ? d.questions.filter((q) => q.tarea === tarea)
    : d.questions.filter((q) => store.ccse[q.id] && store.ccse[q.id].last === 0);
  const title = mode === 't' ? `${t('tarea')} ${tarea}` : t('mistakes');
  if (!qs.length) { app().innerHTML = header(title, '#/ccse') + `<p class="card">${esc(t('noMistakes'))}</p>`; return; }
  // primero las no vistas o falladas
  qs = shuffle(qs).sort((a, b) => score(a) - score(b));
  let i = 0, chosen = null;
  const draw = () => {
    const q = qs[i];
    app().innerHTML = header(title, '#/ccse') + `<div class="card">${questionHTML(q, i, qs.length, chosen, chosen !== null)}
      ${chosen !== null ? `<p class="fb ${chosen === q.answer ? 'good' : 'bad'}">${chosen === q.answer ? esc(t('correct')) : esc(t('wrong')) + ' <b lang="es">' + esc(q.options[q.answer]) + '</b>'}</p>` : ''}
      <div class="nav"><button class="btn ghost" id="prev" ${i === 0 ? 'disabled' : ''}>${esc(t('prev'))}</button><button class="btn" id="next" ${i === qs.length - 1 ? 'disabled' : ''}>${esc(t('next'))}</button></div></div>`;
    app().querySelectorAll('.opt').forEach((b) => b.onclick = () => {
      if (chosen !== null) return;
      chosen = +b.dataset.k; record(q.id, chosen === q.answer); draw();
    });
    $('#prev').onclick = () => { i--; chosen = null; draw(); };
    $('#next').onclick = () => { i++; chosen = null; draw(); };
  };
  draw();
}
function score(q) { const r = store.ccse[q.id]; if (!r) return 0; return r.last === 0 ? -1 : 1 + r.c; }

async function ccseExam() {
  const d = await getCCSE();
  const cfg = examCfg();
  let qs = [];
  for (const [ta, n] of Object.entries(cfg.perTarea)) qs.push(...shuffle(d.questions.filter((q) => q.tarea === +ta)).slice(0, n));
  const answers = new Array(qs.length).fill(null);
  let i = 0, left = cfg.minutes * 60;
  const endAt = Date.now() + left * 1000;
  let done = false;
  const startAt = Date.now();
  track('ccse-exam-start');
  const finish = () => {
    if (done) return; done = true;
    clearTimer(); examRunning = null;
    let ok = 0;
    qs.forEach((q, k) => { const good = answers[k] === q.answer; if (good) ok++; record(q.id, good); });
    const secs = Math.round((Date.now() - startAt) / 1000);
    store.exams.push({ d: new Date().toISOString().slice(0, 10), s: ok, n: qs.length, secs }); save();
    track(ok >= cfg.pass ? 'ccse-exam-pass' : 'ccse-exam-fail');
    showResult(ok);
  };
  const showResult = (ok) => {
    const pass = ok >= cfg.pass;
    app().innerHTML = header(t('result'), '#/ccse') + `<div class="card center result ${pass ? 'good' : 'bad'}">
        <div class="big">${ok}/${qs.length}</div><p class="verdict">${esc(pass ? t('passed') : t('failed'))}</p><p class="muted">${esc(t('passMark'))}</p></div>
      <div class="nav"><button class="btn" id="again">${esc(t('again'))}</button></div>
      <h2>${esc(t('review'))}</h2>
      ${qs.map((q, k) => `<div class="card">${questionHTML(q, k, qs.length, answers[k], true)}</div>`).join('')}`;
    app().querySelectorAll('.opt').forEach((b) => b.disabled = true);
    $('#again').onclick = () => route();
  };
  const draw = () => {
    const q = qs[i];
    app().innerHTML = `<div class="bar exam"><span class="timer" id="timer">${fmt(left)}</span><span>${answers.filter((a) => a !== null).length}/${qs.length}</span><button class="btn small" id="end">${esc(t('finish'))}</button></div>
      <div class="card">${questionHTML(q, i, qs.length, answers[i], false)}
      <div class="nav"><button class="btn ghost" id="prev" ${i === 0 ? 'disabled' : ''}>${esc(t('prev'))}</button>${i === qs.length - 1 ? `<button class="btn" id="fin">${esc(t('finish'))}</button>` : `<button class="btn" id="next">${esc(t('next'))}</button>`}</div></div>
      <div class="dots">${qs.map((_, k) => `<button class="dot ${answers[k] !== null ? 'done' : ''} ${k === i ? 'cur' : ''}" data-k="${k}">${k + 1}</button>`).join('')}</div>`;
    app().querySelectorAll('.opt').forEach((b) => b.onclick = () => { answers[i] = +b.dataset.k; if (i < qs.length - 1) { i++; } draw(); });
    app().querySelectorAll('.dot').forEach((b) => b.onclick = () => { i = +b.dataset.k; draw(); });
    $('#prev').onclick = () => { i--; draw(); };
    const n = $('#next'); if (n) n.onclick = () => { i++; draw(); };
    const ask = () => { if (confirm(t('confirmFinish'))) finish(); };
    const f = $('#fin'); if (f) f.onclick = ask;
    $('#end').onclick = ask;
  };
  examRunning = finish;
  draw();
  timer = setInterval(() => {
    left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
    const el = $('#timer');
    if (el) { el.textContent = fmt(left); el.classList.toggle('low', left < 300); }
    if (left <= 0) finish();
  }, 1000);
}

// ---------- DELE ----------
async function deleMenu() {
  const d = await getDELE();
  const list = (arr, base, label) => arr.map((x, k) => {
    const done = base === 'lectura' && store.dele.reading[x.id] != null ? ` · ${store.dele.reading[x.id]}/${x.questions.length}` : '';
    return `<a class="row" href="#/dele/${base}/${x.id}"><span class="row-k">${k + 1}</span><span class="row-t" lang="es">${esc(label(x))}</span><span class="row-n">${done}</span></a>`;
  }).join('');
  app().innerHTML = header('DELE A2') + `
    <details class="card"><summary>${esc(t('examFormat'))}</summary>
      <ul>${(d.format.pruebas || []).map((p) => `<li lang="es">${esc(p.name)}: ${+p.minutes} min${p.tareas ? ` · ${+p.tareas} tareas` : ''}</li>`).join('')}</ul>
      ${d.format.pass ? `<p lang="es">${esc(d.format.pass)}</p>` : ''}
      <p class="muted">${esc(t('source'))}: <a href="${esc(d.format.source)}" target="_blank" rel="noopener">Instituto Cervantes</a></p>
    </details>
    <h2>${esc(t('reading'))}</h2><p class="muted">${esc(t('readingDesc'))}</p>${list(d.reading, 'lectura', (x) => x.title)}
    <h2>${esc(t('writing'))}</h2><p class="muted">${esc(t('writingDesc'))}</p>${list(d.writing, 'escritura', (x) => x.task.slice(0, 70) + (x.task.length > 70 ? '…' : ''))}
    <h2>${esc(t('speaking'))}</h2><p class="muted">${esc(t('speakingDesc'))}</p>
    <a class="row" href="#/dele/pronunciacion"><span class="row-k">🎙</span><span class="row-t">${esc(t('pron'))}</span><span class="row-n"></span></a>
    ${list(d.speaking, 'oral', (x) => x.prompt.slice(0, 70) + (x.prompt.length > 70 ? '…' : ''))}
    <p class="muted small">${esc(t('aiLabel'))}</p>`;
}

async function deleReading(id) {
  const d = await getDELE();
  const r = d.reading.find((x) => x.id === id); if (!r) return (location.hash = '#/dele');
  const ans = new Array(r.questions.length).fill(null);
  let checked = false;
  const draw = () => {
    app().innerHTML = header(t('reading'), '#/dele') + `<article class="card text" lang="es" dir="ltr"><h2>${esc(r.title)}</h2>${esc(r.text).split('\n').map((p) => `<p>${p}</p>`).join('')}</article>
      ${r.questions.map((q, k) => `<div class="card"><p class="q" lang="es" dir="ltr">${k + 1}. ${esc(q.q)}</p><div class="opts" dir="ltr" lang="es">${q.options.map((o, j) => {
        let c = 'opt'; if (ans[k] === j) c += ' chosen'; if (checked) { if (j === q.answer) c += ' ok'; else if (ans[k] === j) c += ' ko'; }
        return `<button class="${c}" data-q="${k}" data-k="${j}"><span class="letter">${'abc'[j]}</span><span>${esc(o)}</span></button>`; }).join('')}</div></div>`).join('')}
      ${checked ? `<div class="card center"><div class="big">${ans.filter((a, k) => a === r.questions[k].answer).length}/${r.questions.length}</div></div>` : `<div class="nav"><button class="btn" id="chk">${esc(t('check'))}</button></div>`}
      <p class="muted small">${esc(t('aiLabel'))}</p>`;
    app().querySelectorAll('.opt').forEach((b) => b.onclick = () => { if (checked) return; ans[+b.dataset.q] = +b.dataset.k; draw(); });
    const c = $('#chk'); if (c) c.onclick = () => {
      checked = true;
      store.dele.reading[id] = ans.filter((a, k) => a === r.questions[k].answer).length; save(); draw();
    };
  };
  draw();
}

async function deleWriting(id) {
  const d = await getDELE();
  const w = d.writing.find((x) => x.id === id); if (!w) return (location.hash = '#/dele');
  const draftKey = 'jf.draft.' + id;
  app().innerHTML = header(t('writing'), '#/dele') + `<div class="card" lang="es" dir="ltr"><p>${esc(w.task)}</p>
      <p class="muted">${+w.words[0]}–${+w.words[1]} palabras</p></div>
    <div class="card"><p><strong>${esc(t('points'))}</strong></p><ul lang="es" dir="ltr">${w.points.map((p) => `<li><label><input type="checkbox"> ${esc(p)}</label></li>`).join('')}</ul></div>
    <textarea id="txt" lang="es" dir="ltr" spellcheck="true" rows="10">${esc(localStorage.getItem(draftKey) || '')}</textarea>
    <p class="muted"><span id="wc">0</span> ${esc(t('words'))}</p>
    <p class="muted small">${esc(t('ltNotice'))}</p>
    <div class="nav"><button class="btn" id="lt">${esc(t('correctBtn'))}</button></div>
    <div id="out"></div>
    <details class="card"><summary>${esc(t('model'))}</summary><p lang="es" dir="ltr">${esc(w.model).replace(/\n/g, '<br>')}</p></details>
    <p class="muted small">${esc(t('aiLabel'))}</p>`;
  const ta = $('#txt');
  const count = () => { const n = (ta.value.trim().match(/\S+/g) || []).length; $('#wc').textContent = n; $('#wc').className = n >= w.words[0] && n <= w.words[1] ? 'okc' : ''; localStorage.setItem(draftKey, ta.value); };
  ta.oninput = count; count();
  $('#lt').onclick = async () => {
    const out = $('#out'); out.innerHTML = '<p class="muted">…</p>';
    track('dele-writing-check');
    try {
      const body = new URLSearchParams({ text: ta.value, language: 'es' });
      const res = await fetch('https://api.languagetool.org/v2/check', { method: 'POST', body });
      if (!res.ok) throw new Error(res.status);
      const j = await res.json();
      if (!j.matches.length) { out.innerHTML = `<p class="fb good">${esc(t('noIssues'))}</p>`; return; }
      out.innerHTML = `<div class="card"><p><strong>${esc(t('issues'))} (${j.matches.length})</strong></p><ul class="lt" lang="es" dir="ltr">${j.matches.map((m) => {
        const bad = ta.value.substr(m.offset, m.length);
        const sug = (m.replacements || []).slice(0, 3).map((r) => r.value).join(' / ');
        return `<li><mark>${esc(bad)}</mark>${sug ? ` → <b>${esc(sug)}</b>` : ''}<br><small>${esc(m.message)}</small></li>`; }).join('')}</ul></div>`;
    } catch { out.innerHTML = `<p class="fb bad">${esc(t('ltError'))}</p>`; }
  };
}

// voz
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, mediaRec = null;
function stopSpeech() { try { rec && rec.stop(); } catch {} rec = null; try { mediaRec && mediaRec.state !== 'inactive' && mediaRec.stop(); } catch {} }
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zñ0-9 ]/g, ' ').split(/\s+/).filter(Boolean);

async function delePron() {
  const d = await getDELE();
  let i = Math.floor(Math.random() * d.pronunciation.length);
  const draw = () => {
    const s = d.pronunciation[i];
    app().innerHTML = header(t('pron'), '#/dele') + `<p class="muted">${esc(t('pronDesc'))}</p>
      <div class="card"><p class="q big-s" lang="es" dir="ltr">${esc(s)}</p>
      <div class="nav"><button class="btn ghost" id="say">🔊</button><button class="btn" id="mic" ${SR ? '' : 'disabled'}>🎙 ${esc(t('record'))}</button></div>
      <div id="out"></div></div>
      <div class="nav"><button class="btn ghost" id="nx">${esc(t('next'))}</button></div>
      <p class="muted small">${esc(SR ? t('micNotice') : t('noSpeech'))}</p>
      <p class="muted small">${esc(t('aiLabel'))}</p>`;
    $('#say').onclick = () => { const u = new SpeechSynthesisUtterance(s); u.lang = 'es-ES'; u.rate = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); };
    $('#nx').onclick = () => { i = (i + 1) % d.pronunciation.length; draw(); };
    $('#mic').onclick = () => {
      if (!SR) return;
      stopSpeech();
      rec = new SR(); rec.lang = 'es-ES'; rec.interimResults = false; rec.maxAlternatives = 1;
      $('#mic').textContent = '… ' + t('speak');
      rec.onresult = (e) => {
        const heard = e.results[0][0].transcript;
        const want = norm(s), got = new Set(norm(heard));
        const hit = want.filter((w) => got.has(w)).length;
        const pct = Math.round((hit / want.length) * 100);
        $('#out').innerHTML = `<p>${esc(t('youSaid'))} <em lang="es" dir="ltr">${esc(heard)}</em></p>
          <p dir="ltr" lang="es">${s.split(/\s+/).map((w) => `<span class="${got.has(norm(w)[0]) ? 'hit' : 'miss'}">${esc(w)}</span>`).join(' ')}</p>
          <p class="fb ${pct >= 80 ? 'good' : 'bad'}">${esc(t('score'))}: ${pct}%</p>`;
        track('dele-pron');
      };
      rec.onend = () => { const m = $('#mic'); if (m) m.textContent = '🎙 ' + t('record'); };
      rec.start();
    };
  };
  draw();
}

async function deleSpeaking(id) {
  const d = await getDELE();
  const s = d.speaking.find((x) => x.id === id); if (!s) return (location.hash = '#/dele');
  app().innerHTML = header(t('speaking'), '#/dele') + `<div class="card" lang="es" dir="ltr"><p class="q">${esc(s.prompt)}</p>
      <p><strong>${esc(t('guide'))}</strong></p><ul>${s.guide.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
      ${s.usefulPhrases && s.usefulPhrases.length ? `<p><strong>${esc(t('phrases'))}</strong></p><ul>${s.usefulPhrases.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>` : ''}</div>
    <div class="card center"><p id="phase">${esc(t('prep'))}</p><div class="big" id="clock">${fmt(+s.prepMinutes * 60)}</div>
      <div class="nav"><button class="btn" id="go">${esc(t('start'))}</button></div><div id="out"></div></div>
    <p class="muted small">${esc(t('micNotice'))}</p>
    <p class="muted small">${esc(t('aiLabel'))}</p>`;
  let phase = 'prep', left = s.prepMinutes * 60, chunks = [], endAt = 0;
  const tick = () => {
    left = Math.round((endAt - Date.now()) / 1000); const c = $('#clock'); if (!c) return clearTimer(); c.textContent = fmt(Math.max(0, left));
    if (left > 0) return;
    if (phase === 'prep') startSpeak(); else endSpeak();
  };
  const startSpeak = async () => {
    phase = 'speak'; left = s.speakMinutes * 60; endAt = Date.now() + left * 1000;
    $('#phase').textContent = t('speak'); $('#clock').textContent = fmt(left);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRec = new MediaRecorder(stream); chunks = [];
      mediaRec.ondataavailable = (e) => chunks.push(e.data);
      mediaRec.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const url = URL.createObjectURL(new Blob(chunks, { type: mediaRec.mimeType }));
        const o = $('#out'); if (o) o.innerHTML = `<p>${esc(t('listen'))}</p><audio controls src="${url}"></audio>`;
      };
      mediaRec.start();
    } catch { /* sin micrófono: el reloj sigue */ }
    $('#go').textContent = t('stop');
    $('#go').onclick = endSpeak;
  };
  const endSpeak = () => { clearTimer(); stopSpeech(); $('#phase').textContent = '✓'; $('#go').remove(); track('dele-speaking'); };
  $('#go').onclick = () => {
    $('#go').textContent = t('speak') + ' →';
    $('#go').onclick = () => startSpeak();
    endAt = Date.now() + left * 1000;
    timer = setInterval(tick, 1000);
  };
}

// ---------- progreso ----------
async function progress() {
  const d = await getCCSE();
  const seen = d.questions.filter((q) => store.ccse[q.id]).length;
  const mastered = d.questions.filter((q) => store.ccse[q.id] && store.ccse[q.id].last === 1 && store.ccse[q.id].c >= 2).length;
  const best = store.exams.reduce((m, e) => Math.max(m, e.s), 0);
  const pct = Math.round((seen / d.questions.length) * 100);
  app().innerHTML = header(t('progress')) + `
    <div class="card"><h2>CCSE</h2>
      <div class="meter"><span style="width:${pct}%"></span></div>
      <p>${seen}/${d.questions.length} ${esc(t('answered'))} · ${mastered} ${esc(t('mastered'))}</p>
      <p>${esc(t('exams'))}: ${store.exams.length} · ${esc(t('best'))}: ${store.exams.length ? best + '/25' : esc(t('none'))}</p>
      ${store.exams.length ? `<div class="spark">${store.exams.slice(-20).map((e) => `<span title="${esc(e.d)}: ${+e.s}/${+e.n}" class="${+e.s >= examCfg().pass ? 'p' : 'f'}" style="height:${(+e.s / +e.n) * 100}%"></span>`).join('')}</div>` : ''}
    </div>
    <div class="card"><h2>DELE A2 · ${esc(t('reading'))}</h2><p>${Object.keys(store.dele.reading).length ? Object.entries(store.dele.reading).map(([k, v]) => `${esc(k)}: ${+v}`).join(' · ') : esc(t('none'))}</p></div>
    <button class="btn ghost danger" id="reset">${esc(t('resetAll'))}</button>`;
  $('#reset').onclick = () => { if (confirm(t('resetConfirm'))) { Object.keys(localStorage).filter((k) => k === KEY || k.startsWith('jf.draft.')).forEach((k) => localStorage.removeItem(k)); location.reload(); } };
}

// ---------- instalación PWA ----------
let deferred = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; setupInstall(); });
function setupInstall() {
  const b = $('#install'); if (!b || !deferred) return;
  b.classList.remove('hidden');
  b.onclick = async () => { deferred.prompt(); await deferred.userChoice; deferred = null; b.classList.add('hidden'); track('pwa-install'); };
}

// ---------- arranque ----------
const sel = $('#lang-select');
sel.innerHTML = Object.entries(LANGS).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');
sel.onchange = () => setLang(sel.value);
applyLang();
window.addEventListener('hashchange', route);
route();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
