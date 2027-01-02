/* ══════════════════════════════════════════════════════════════
   mosaicos.js · Inicio de un módulo que agrupa a otros
   Un mosaico por submódulo, con su ícono, como en Costeo operativo (de su
   bloque «mosaicos» salen este dibujo y este reparto). Va al final del
   <body> de cada uno de esos módulos, como en aseguramiento_calidad.html:

       <main class="ini" id="inicio"></main>
       <script src="nav.js?v=…"></script>
       <script src="marco.js?v=…"></script>
       <script src="mosaicos.js?v=…"></script>
       <script>Mosaicos.poner({ n: 'Nombre del módulo', p: '…', a: '…' }, [submódulos]);</script>

   De cada submódulo:
     h  su página             k  su permiso (el de MODULO, en acceso.js)
     n  su nombre             d  qué hay dentro
     f  el color              p  los trazos del ícono, en 48 × 48
     a  su parte en ámbar     x  los trazos sobre esa parte
   Del módulo, n, p y a: salen mientras no tenga submódulos.

   Solo salen los que puede abrir el usuario y, si es uno, se abre directo.
   Esto decide qué se enseña: los datos los protegen la página de cada
   submódulo y la base. Al añadir uno, su página va también en la lista de
   su módulo en nav.js y marco.js, para que siga marcado en los menús.
   ══════════════════════════════════════════════════════════════ */
window.Mosaicos = (function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', rejilla = null, falta = null;

  var css = document.createElement('style');
  css.textContent = [
    /* Como en Costeo, sin la cabecera verde: la página empieza justo debajo de la barra de módulos */
    '.gjr-header[hidden]{display:none !important}',
    '@media screen{html body{margin:0;padding-top:34px !important}}',
    '.ini{box-sizing:border-box;max-width:1680px;padding:22px 18px 16px}',
    ".ini p{margin:14px 0 0;font:400 14px/1.45 'DM Sans',system-ui,sans-serif;color:#4C5A50}",
    '.mos{display:grid;grid-gap:16px}',
    '.mos a{box-sizing:border-box;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;min-width:0;',
    '  padding:var(--aire,22px);border-radius:14px;overflow:hidden;color:#fff;text-decoration:none;-webkit-tap-highlight-color:transparent}',
    '.mos svg{display:block;flex:none;width:var(--icono,96px);height:var(--icono,96px);margin:-5px 0 0 -8px}',
    ".mos b{display:block;font:400 var(--nombre,24px)/1.12 'DM Serif Display',Georgia,serif}",
    ".mos small{display:block;margin-top:6px;font:400 var(--dice,13.5px)/1.35 'DM Sans',system-ui,sans-serif;color:#E8F5E9}",
    '.mos.sin small{display:none}',
    '.mos a:focus-visible{outline:3px solid #F9A825;outline-offset:3px}',
    '@media(hover:hover){.mos a:hover{filter:brightness(1.1)}}',
    /* El módulo que todavía no tiene submódulos */
    '.mos-vacio{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:300px;',
    '  padding:30px 20px;border:2px dashed #B3C4AF;border-radius:14px;text-align:center;color:#1B5E20}',
    '.mos-vacio svg{display:block;width:104px;height:104px}',
    ".mos-vacio h1{margin:10px 0 0;font:400 28px/1.15 'DM Serif Display',Georgia,serif;color:#1B5E20}",
    '.mos-vacio p{margin-top:8px}',
    /* El menú lateral, en pantallas estrechas, se abre desde el principio de la barra de módulos */
    '@media(max-width:900px){.ini{padding:20px 24px 16px}body #nvg-barra{padding-left:46px}',
    '  body #mrc-menu{top:0;left:0;z-index:99999;width:42px;height:34px;padding:0;border:0;border-right:1px solid rgba(255,255,255,.16);border-radius:0;background:#0E2412;font-size:19px}}',
    '@media(max-width:599px){.ini{padding:14px 14px 12px}}'
  ].join('\n');
  document.head.appendChild(css);

  function trazo(d, o) {
    var p = document.createElementNS(NS, 'path'), k; p.setAttribute('d', d);
    for (k in o) p.setAttribute(k, o[k]);
    return p;
  }
  function icono(d, fondo) {
    var s = document.createElementNS(NS, 'svg'), linea = function (color, ancho) { return { fill: 'none', stroke: color, 'stroke-width': ancho, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }; };
    s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('aria-hidden', 'true');
    s.appendChild(trazo(d.a, { fill: '#F9A825' })); s.appendChild(trazo(d.p, linea('currentColor', 2.2)));
    if (d.x) s.appendChild(trazo(d.x, linea(fondo, 2.4)));
    return s;
  }
  function mosaico(d) {
    var a = document.createElement('a'), t = document.createElement('span'), b = document.createElement('b'), i = document.createElement('small');
    a.href = d.h; a.style.background = d.f; b.textContent = d.n; i.textContent = d.d;
    t.appendChild(b); t.appendChild(i); a.appendChild(icono(d, d.f)); a.appendChild(t);
    return a;
  }

  /* Los mosaicos entran sin tener que deslizar: cuántos por fila, su alto y el tamaño de ícono y nombre salen del espacio que hay */
  function medir() {
    var g = rejilla, n = g ? g.children.length : 0, w = g ? g.clientWidth : 0; if (!n || !w) return;
    var cel = w < 560, hueco = cel ? 10 : 16, r = g.getBoundingClientRect(), i, k;
    var libre = window.innerHeight - r.top - window.pageYOffset - (g.parentNode.getBoundingClientRect().bottom - r.bottom) - 24;   // sin lo que va debajo ni la barra de estado
    function pon(x, v) { g.style.setProperty(x, v); }
    function reparte(col) {
      var filas = Math.ceil(n / col), ancho = (w - hueco * (col - 1)) / col, alto = Math.max(108, Math.min(cel ? 200 : 300, Math.floor((libre - hueco * (filas - 1)) / filas)));
      return { col: col, ancho: ancho, alto: alto, vale: Math.min(ancho, alto * 1.3, 340) };
    }
    var T = (n < 4 ? [cel ? 1 : n === 1 ? 3 : n] : n === 5 || n === 6 ? [3, 2] : [4, 2]).map(reparte).reduce(function (a, b) { return b.vale > a.vale ? b : a; });   // el reparto con los mosaicos más holgados
    g.style.gridGap = hueco + 'px'; g.style.gridTemplateColumns = 'repeat(' + T.col + ',minmax(0,1fr))'; g.style.gridAutoRows = T.alto + 'px'; g.classList.toggle('sin', T.alto < (T.ancho < 215 ? 210 : 150));
    pon('--aire', (T.ancho < 215 ? 13 : T.alto < 200 ? 17 : 21) + 'px'); pon('--dice', (T.ancho > 340 ? 15 : 13.5) + 'px');
    for (i = 0; i < n; i++) g.children[i].style.gridColumn = i === n - 1 && T.col === 2 && n % 2 ? 'span 2' : '';   // el que queda solo en su fila la ocupa entera
    for (k = 1; k > 0.55; k -= 0.07) {   // si un nombre no cabe, bajan todos a la vez
      pon('--icono', Math.round(Math.max(40, Math.min(124, T.ancho * 0.42, T.alto * 0.45) * k)) + 'px'); pon('--nombre', Math.max(16, Math.min(29, T.ancho * 0.06 + 8.5) * k).toFixed(1) + 'px');
      for (i = 0; i < n && g.children[i].scrollHeight <= g.children[i].clientHeight; i++);
      if (i === n) break;
    }
  }

  function parrafo(t) { var p = document.createElement('p'); p.textContent = t; return p; }
  function pintar(mod, lista) {
    var sitio = document.getElementById('inicio'), puede = window.GJRAcceso && GJRAcceso.puede ? GJRAcceso.puede : function () { return true; };
    var L = lista.filter(function (d) { return puede(d.k); });
    if (lista.length > 1 && L.length === 1) { location.replace(L[0].h); return; }   // con uno solo se entra directo
    sitio.textContent = ''; rejilla = null;
    if (!lista.length) {
      var v = document.createElement('section'), h = document.createElement('h1'); v.className = 'mos-vacio'; h.textContent = mod.n;
      v.appendChild(icono(mod, '#EFF2ED')); v.appendChild(h); v.appendChild(parrafo('Todavía no tiene submódulos.')); sitio.appendChild(v); return;
    }
    rejilla = document.createElement('nav'); rejilla.className = 'mos'; rejilla.setAttribute('aria-label', 'Submódulos de ' + mod.n);
    L.forEach(function (d) { rejilla.appendChild(mosaico(d)); }); sitio.appendChild(rejilla);
    if (L.length < lista.length) { falta = parrafo(L.length ? '¿Te falta un submódulo? Pídeselo a quien administra los accesos.' : 'Todavía no tienes submódulos asignados. Pídeselos a quien administra los accesos.'); sitio.appendChild(falta); }
    medir();
  }

  function poner(mod, lista) {
    var hazlo = function () { pintar(mod, lista); };
    if (window.GJRAcceso && GJRAcceso.comprobado) GJRAcceso.comprobado.then(hazlo, hazlo); else hazlo();
  }
  window.addEventListener('resize', medir); window.addEventListener('load', medir);
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', medir);   // la letra de los nombres llega después
  return { poner: poner };
})();
