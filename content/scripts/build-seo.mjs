// Genera las páginas SEO por idioma (app/<lang>/index.html), sitemap.xml y robots.txt.
// Uso: BASE=https://dominio/ node content/scripts/build-seo.mjs
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'app');
const BASE = (process.env.BASE || 'https://alonsovine.github.io/jurafacil/').replace(/\/?$/, '/');
const ccse = JSON.parse(readFileSync(join(ROOT, 'data', 'ccse.json'), 'utf8'));
const N = ccse.questions.length;
const ED = ccse.source.edition;

const P = {
  es: {
    dir: 'ltr', title: `Examen CCSE ${ED} y DELE A2: simulacros gratis | Jura Fácil`,
    desc: `Practica gratis las ${N} preguntas del CCSE (manual ${ED} del Instituto Cervantes) con simulacros cronometrados, y prepara el DELE A2 para la nacionalidad española. Web no oficial.`,
    h1: 'Prepara gratis el examen de la nacionalidad española',
    intro: `Para la nacionalidad española por residencia necesitas aprobar dos pruebas del Instituto Cervantes: el CCSE (conocimientos constitucionales y socioculturales) y, salvo que seas nacional de un país donde el español es idioma oficial, el DELE A2. Jura Fácil te deja practicar las dos desde el móvil, gratis y sin registrarte.`,
    cta: 'Empezar a practicar',
    faq: [
      ['¿Cómo es el examen CCSE?', `Son 25 preguntas tipo test sacadas de un banco público de ${N} preguntas, divididas en 5 tareas. Tienes 45 minutos y apruebas con 15 aciertos.`],
      ['¿De dónde salen las preguntas?', `Del «Manual de preparación de la prueba CCSE ${ED}», publicado por el Instituto Cervantes. Lo citamos como fuente; Jura Fácil no es una web oficial.`],
      ['¿Tengo que hacer el DELE A2?', 'Sí, salvo que seas nacional de un país o territorio donde el español es idioma oficial. El DELE A2 tiene cuatro pruebas: lectura, comprensión auditiva, expresión escrita y expresión oral.'],
      ['¿Qué incluye Jura Fácil?', 'Simulacros del CCSE con tiempo, práctica por tareas, repaso de fallos, textos de lectura del DELE A2, corrección automática de la escritura y práctica oral con el micrófono.'],
    ],
  },
  en: {
    dir: 'ltr', title: `Spanish citizenship test (CCSE ${ED}) & DELE A2 practice, free | Jura Fácil`,
    desc: `Free practice for the Spanish citizenship exams: all ${N} CCSE questions from the Instituto Cervantes ${ED} manual with timed mock tests, plus DELE A2 Spanish practice. Unofficial site.`,
    h1: 'Free prep for the Spanish citizenship exams',
    intro: 'To get Spanish nationality by residence you must pass two Instituto Cervantes exams: the CCSE (Spanish constitution and culture) and, unless you are a national of a Spanish-speaking country, the DELE A2 Spanish exam. Jura Fácil lets you practise both on your phone, free and without signing up. The interface is in English; the questions stay in Spanish, as in the real exam.',
    cta: 'Start practising',
    faq: [
      ['What is the CCSE test like?', `25 multiple-choice questions taken from a public bank of ${N}, in 5 sections. You have 45 minutes and need 15 correct answers to pass.`],
      ['Where do the questions come from?', `From the “Manual de preparación de la prueba CCSE ${ED}” published by the Instituto Cervantes, cited as the source. Jura Fácil is not an official website.`],
      ['Do I need the DELE A2?', 'Yes, unless you are a national of a country or territory where Spanish is an official language. The DELE A2 has four parts: reading, listening, writing and speaking.'],
      ['What does Jura Fácil include?', 'Timed CCSE mock exams, practice by section, review of your mistakes, DELE A2 reading texts, automatic writing feedback and speaking practice with your microphone.'],
    ],
  },
  fr: {
    dir: 'ltr', title: `Examen de nationalité espagnole (CCSE ${ED}) et DELE A2 : entraînement gratuit | Jura Fácil`,
    desc: `Entraînement gratuit aux examens de la nationalité espagnole : les ${N} questions du CCSE (manuel ${ED} de l’Instituto Cervantes) en examens blancs chronométrés, et le DELE A2. Site non officiel.`,
    h1: 'Préparez gratuitement les examens de la nationalité espagnole',
    intro: 'Pour obtenir la nationalité espagnole par résidence, il faut réussir deux examens de l’Instituto Cervantes : le CCSE (Constitution et culture espagnoles) et, sauf si vous êtes ressortissant d’un pays hispanophone, le DELE A2. Jura Fácil vous permet de vous entraîner aux deux sur votre téléphone, gratuitement et sans inscription. L’interface est en français ; les questions restent en espagnol, comme à l’examen.',
    cta: 'Commencer',
    faq: [
      ['Comment se passe le CCSE ?', `25 questions à choix multiple tirées d’une banque publique de ${N} questions, en 5 parties. Vous avez 45 minutes et il faut 15 bonnes réponses pour réussir.`],
      ['D’où viennent les questions ?', `Du « Manual de preparación de la prueba CCSE ${ED} » publié par l’Instituto Cervantes, cité comme source. Jura Fácil n’est pas un site officiel.`],
      ['Dois-je passer le DELE A2 ?', 'Oui, sauf si vous êtes ressortissant d’un pays ou territoire où l’espagnol est langue officielle. Le DELE A2 comprend quatre épreuves : lecture, écoute, écrit et oral.'],
      ['Que propose Jura Fácil ?', 'Examens blancs du CCSE chronométrés, entraînement par partie, révision des erreurs, textes de lecture du DELE A2, correction automatique de l’écrit et entraînement oral au micro.'],
    ],
  },
  ar: {
    dir: 'rtl', title: `امتحان الجنسية الإسبانية CCSE ${ED} و DELE A2: تدريب مجاني | Jura Fácil`,
    desc: `تدرّب مجاناً على امتحانَي الجنسية الإسبانية: كل أسئلة CCSE (${N} سؤال من دليل معهد ثيربانتس ${ED}) مع امتحانات تجريبية بالوقت، والتحضير لـ DELE A2. موقع غير رسمي.`,
    h1: 'استعد مجاناً لامتحانات الجنسية الإسبانية',
    intro: 'للحصول على الجنسية الإسبانية بالإقامة يجب أن تنجح في امتحانين من معهد ثيربانتس: امتحان CCSE (الدستور والثقافة الإسبانية)، وامتحان اللغة DELE A2 إلا إذا كنت من مواطني بلد لغته الرسمية الإسبانية. مع Jura Fácil تتدرّب على الامتحانين من هاتفك، مجاناً ودون تسجيل. الواجهة بالعربية، والأسئلة تبقى بالإسبانية كما في الامتحان الحقيقي.',
    cta: 'ابدأ التدريب',
    faq: [
      ['كيف يكون امتحان CCSE؟', `25 سؤالاً من نوع الاختيار من متعدد من بنك عام فيه ${N} سؤال، مقسّمة إلى 5 أقسام. المدة 45 دقيقة، وتنجح بـ 15 إجابة صحيحة.`],
      ['من أين الأسئلة؟', `من «دليل التحضير لامتحان CCSE ${ED}» الذي ينشره معهد ثيربانتس، مع ذكر المصدر. Jura Fácil ليس موقعاً رسمياً.`],
      ['هل يجب أن أقدّم DELE A2؟', 'نعم، إلا إذا كنت من مواطني بلد أو إقليم لغته الرسمية الإسبانية. يتكوّن DELE A2 من أربعة أجزاء: القراءة والاستماع والكتابة والتحدث.'],
      ['ماذا يقدّم Jura Fácil؟', 'امتحانات CCSE تجريبية بالوقت، وتدريب حسب الأقسام، ومراجعة الأخطاء، ونصوص قراءة لـ DELE A2، وتصحيح آلي للكتابة، وتدريب على التحدث بالميكروفون.'],
    ],
  },
  ur: {
    dir: 'rtl', title: `ہسپانوی شہریت کا امتحان CCSE ${ED} اور DELE A2: مفت تیاری | Jura Fácil`,
    desc: `ہسپانوی شہریت کے امتحانات کی مفت تیاری: انستیتوتو سروانتیس کے ${ED} مینوئل کے CCSE کے تمام ${N} سوالات، وقت کے ساتھ نمونہ امتحانات، اور DELE A2 کی مشق۔ غیر سرکاری ویب سائٹ۔`,
    h1: 'ہسپانوی شہریت کے امتحانات کی مفت تیاری',
    intro: 'رہائش کی بنیاد پر ہسپانوی شہریت کے لیے انستیتوتو سروانتیس کے دو امتحان پاس کرنا ضروری ہیں: CCSE (ہسپانوی آئین اور ثقافت) اور، اگر آپ کسی ہسپانوی بولنے والے ملک کے شہری نہیں ہیں تو DELE A2۔ Jura Fácil کے ساتھ آپ اپنے فون پر دونوں کی مفت اور بغیر رجسٹریشن تیاری کر سکتے ہیں۔ ایپ اردو میں ہے؛ سوالات اصل امتحان کی طرح ہسپانوی میں ہیں۔',
    cta: 'مشق شروع کریں',
    faq: [
      ['CCSE کا امتحان کیسا ہوتا ہے؟', `${N} سوالات کے عوامی بینک سے 25 کثیر انتخابی سوالات، 5 حصوں میں۔ وقت 45 منٹ ہے اور پاس ہونے کے لیے 15 درست جوابات چاہییں۔`],
      ['سوالات کہاں سے لیے گئے ہیں؟', `انستیتوتو سروانتیس کے شائع کردہ «Manual de preparación de la prueba CCSE ${ED}» سے، جس کا حوالہ دیا گیا ہے۔ Jura Fácil سرکاری ویب سائٹ نہیں ہے۔`],
      ['کیا مجھے DELE A2 دینا ہوگا؟', 'جی ہاں، سوائے اس کے کہ آپ کسی ایسے ملک کے شہری ہوں جہاں ہسپانوی سرکاری زبان ہے۔ DELE A2 کے چار حصے ہیں: پڑھنا، سننا، لکھنا اور بولنا۔'],
      ['Jura Fácil میں کیا ہے؟', 'وقت کے ساتھ CCSE کے نمونہ امتحانات، حصوں کے مطابق مشق، غلطیوں کی دہرائی، DELE A2 کی پڑھائی، تحریر کی خودکار اصلاح اور مائیکروفون کے ساتھ بولنے کی مشق۔'],
    ],
  },
};
const DISC = {
  es: 'Jura Fácil no es una web oficial ni tiene relación con el Instituto Cervantes.',
  en: 'Jura Fácil is not an official website and is not affiliated with the Instituto Cervantes.',
  fr: 'Jura Fácil n’est pas un site officiel et n’a aucun lien avec l’Instituto Cervantes.',
  ar: 'Jura Fácil ليس موقعاً رسمياً ولا علاقة له بمعهد ثيربانتس.',
  ur: 'Jura Fácil سرکاری ویب سائٹ نہیں ہے اور اس کا انستیتوتو سروانتیس سے کوئی تعلق نہیں۔',
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const langs = Object.keys(P);

for (const l of langs) {
  const p = P[l];
  const alt = langs.map((x) => `<link rel="alternate" hreflang="${x}" href="${BASE}${x}/">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${BASE}es/">`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: l,
    mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
  const sample = ccse.questions.filter((q) => q.tarea === 1).slice(0, 3);
  const html = `<!DOCTYPE html>
<html lang="${l}" dir="${p.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
<link rel="canonical" href="${BASE}${l}/">
${alt}
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${BASE}${l}/">
<meta property="og:image" content="${BASE}icons/icon-512.png">
<meta name="theme-color" content="#0F5257">
<link rel="icon" href="../icons/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../css/app.css">
<script src="../js/config.js"></script>
<script src="../js/analytics.js" defer></script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<header class="top"><a href="../?lang=${l}#/" class="brand"><img src="../icons/icon.svg" alt="" width="30" height="30"><span>jura<b>fácil</b></span></a>
<nav>${langs.map((x) => `<a href="../${x}/" hreflang="${x}">${x.toUpperCase()}</a>`).join('')}</nav></header>
<main>
<section class="hero"><h1 class="lead">${esc(p.h1)}</h1><p>${esc(p.intro)}</p>
<a class="btn" href="../?lang=${l}#/">${esc(p.cta)}</a></section>
${p.faq.map(([q, a]) => `<div class="card"><h2>${esc(q)}</h2><p>${esc(a)}</p></div>`).join('\n')}
<div class="card" lang="es" dir="ltr"><h2>CCSE · Tarea 1</h2><ol>${sample.map((q) => `<li>${esc(q.q)}</li>`).join('')}</ol>
<p><a href="../?lang=${l}#/ccse/tarea/1">→ ${esc(p.cta)}</a></p></div>
</main>
<footer class="foot"><p>${esc(DISC[l])}</p><p><a href="../privacidad.html">Privacidad</a></p></footer>
</body>
</html>
`;
  mkdirSync(join(ROOT, l), { recursive: true });
  writeFileSync(join(ROOT, l, 'index.html'), html);
}

const today = new Date().toISOString().slice(0, 10);
const urls = ['', ...langs.map((l) => `${l}/`), 'privacidad.html'];
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${BASE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
writeFileSync(join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${BASE}sitemap.xml\n`);
console.log('SEO generado para', langs.join(', '), 'con BASE', BASE);
