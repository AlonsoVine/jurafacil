// Analítica respetuosa con la privacidad: Cloudflare Web Analytics, sin cookies ni datos personales.
// Solo se carga si hay token en config.js. Los eventos propios (jfTrack) no salen del navegador mientras no haya analítica.
(function () {
  var c = window.JF_CONFIG || {};
  window.jfTrack = function () {};
  if (!c.cfBeacon) return;
  var s = document.createElement('script');
  s.defer = true;
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  s.setAttribute('data-cf-beacon', JSON.stringify({ token: c.cfBeacon, spa: true }));
  document.head.appendChild(s);
})();
