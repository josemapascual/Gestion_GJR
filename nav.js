/* ══════════════════════════════════════════════════════════════
   nav.js · Barra de módulos común
   Se añade a cualquier pantalla con una sola línea, antes de </body>:
       <script src="nav.js"></script>

   Todas las clases llevan el prefijo nvg- para que NUNCA choquen
   con el CSS de la página que la aloja. (Antes usaba .emp y .sep,
   nombres que index.html también usaba para sus tarjetas: por eso
   salía un recuadro blanco con el texto invisible dentro.)
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var MODULOS = {
    tb: {
      etiqueta: 'Tropical Báez',
      inicio: 'tb.html',
      items: [
        ['Partidas',         'tb.html'],
        ['Cuadro de mandos', 'cuadro_mando.html'],
        ['Compras',          'compras.html'],
        ['Almacén',          'almacen_v7.html'],
        ['Calidad',          'calidad.html'],
        ['Ventas',           'facturacion_v22.html'],
        ['Fiscal IVA',       'fiscal.html'],
        ['Facturas',         'facturas.html'],
        ['Liquidaciones',    'analisis_liquidaciones_v1.html'],
        ['Cuentas de venta', 'cuentas_venta.html'],
        ['Gestión',          'gestion.html'],
        ['Manual',           'manual.html'],
        ['Facturar',         'manual_paola.html'],
        ['Regímenes',        'manual_facturacion.html']
      ]
    },
    gjr: {
      etiqueta: 'Grupo Juan Ruiz',
      inicio: 'gjr.html',
      items: [
        /* Un módulo que agrupa a otros lleva detrás sus páginas: al abrir una sigue marcado, y tocarlo vuelve a sus mosaicos */
        ['Abastecimiento y Campo', 'abastecimiento_campo.html', ['metas.html']],
        ['Producción',    'produccion.html'],
        ['Aseguramiento de la Calidad', 'aseguramiento_calidad.html',
          ['sistema_trazabilidad_grupo_juan_ruiz.html', 'dashboard_defectos_criticos.html', 'evaluacion_productores.html']],
        ['Costeo',        'costeo_operativo.html'],
        ['CRM',           'crm.html'],
        ['Divisas',       'control_divisas.html'],
        ['Liquidaciones', 'liquidaciones_app_v6.html'],
        ['Viáticos',      'viaticos.html']
      ]
    },
    grupo: {
      etiqueta: 'Reporte gerencial',
      inicio: 'reporte_gerencial.html',
      items: [
        ['Reporte', 'reporte_gerencial.html'],
        ['Manual',  'manual_reporte.html']
      ]
    }
  };

  var ALTO = 34;
  var actual = (location.pathname.split('/').pop() || 'index.html').toLowerCase();

  /* costeo_operativo.html lleva dentro submódulos de otros módulos: dice en window.GJRModulo de cuál es lo que enseña y,
     si cambia sin salir de la página, avisa con «gjr:modulo» */
  function esta(i) { var p = window.GJRModulo || actual; return i[1].toLowerCase() === p || (i[2] || []).indexOf(p) >= 0; }
  var empresa = null;
  for (var k in MODULOS) {
    if (MODULOS[k].items.some(esta)
        || MODULOS[k].inicio.toLowerCase() === actual) { empresa = k; }
  }
  if (actual === 'index.html' || actual === '') empresa = null;

  var esc = function (s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  };

  var css = document.createElement('style');
  css.textContent = [
    '#nvg-barra{position:fixed;top:0;left:0;right:0;height:' + ALTO + 'px;z-index:99999;',
    '  background:#0E2412;display:flex;align-items:center;gap:2px;padding:0 10px;',
    "  font:500 12px/1 'DM Sans',system-ui,sans-serif;overflow-x:auto;scrollbar-width:none;",
    '  box-shadow:0 1px 0 rgba(255,255,255,.08)}',
    '#nvg-barra::-webkit-scrollbar{display:none}',
    '#nvg-barra *{background:none;border:0;border-radius:0;box-shadow:none;margin:0;',
    '  text-transform:none;letter-spacing:normal;font:inherit;color:rgba(255,255,255,.72)}',
    '#nvg-barra .nvg-i{display:inline-block;padding:6px 10px;border-radius:4px;',
    '  text-decoration:none;white-space:nowrap}',
    '#nvg-barra .nvg-i:hover{background:rgba(255,255,255,.10);color:#fff}',
    '#nvg-barra .nvg-i.nvg-on{background:rgba(255,255,255,.16);color:#fff;',
    '  box-shadow:inset 0 -2px 0 #F9A825}',
    '#nvg-barra .nvg-emp{color:#fff;font-weight:600;padding:6px 10px 6px 4px;white-space:nowrap}',
    '#nvg-barra .nvg-sep{width:1px;height:16px;background:rgba(255,255,255,.16);',
    '  flex:none;margin:0 6px}',
    '#nvg-barra .nvg-otra{margin-left:auto;padding-left:14px}',
    '#nvg-barra .nvg-sep2{width:1px;height:16px;background:rgba(255,255,255,.16);',
    '  flex:none;margin:0 8px}',
    '#nvg-barra .nvg-yo{color:rgba(255,255,255,.62);white-space:nowrap;padding:6px 2px}',
    '#nvg-barra .nvg-salir{color:rgba(255,255,255,.78)}',
    /* Los nombres de GJR son largos: en un portátil van más juntos y, si no basta, cede el correo, para que «Salir» siga a la vista */
    '@media(min-width:1240px) and (max-width:1500px){#nvg-barra.nvg-gjr .nvg-i{padding:6px 7px}}',
    '@media(min-width:1240px){#nvg-barra.nvg-gjr .nvg-yo{min-width:0;overflow:hidden;text-overflow:ellipsis}}',
    'body{padding-top:' + ALTO + 'px !important}',
    '.topbar{top:' + ALTO + 'px !important}',
    '.tabs{top:' + (ALTO + 50) + 'px !important}',
    '.app{height:calc(100vh - ' + ALTO + 'px) !important}',
    '@media print{#nvg-barra{display:none}body{padding-top:0 !important}}'
  ].join('\n');
  document.head.appendChild(css);

  var html = '<a class="nvg-i" href="index.html">◄ Inicio</a><span class="nvg-sep"></span>';

  if (empresa) {
    var m = MODULOS[empresa];
    html += '<span class="nvg-emp">' + esc(m.etiqueta) + '</span>';
    html += m.items.map(function (i) {
      var on = esta(i) ? ' nvg-on' : '';
      return '<a class="nvg-i nvg-m' + on + '" href="' + i[1] + '">' + esc(i[0]) + '</a>';
    }).join('');
    var otras = empresa === 'tb' ? ['gjr'] : empresa === 'gjr' ? ['tb'] : ['tb', 'gjr'];
    html += otras.map(function (o, n) {
      return '<a class="nvg-i' + (n === 0 ? ' nvg-otra' : '') + '" href="' + MODULOS[o].inicio + '">'
           + esc(MODULOS[o].etiqueta) + ' \u25BA</a>';
    }).join('');
    html += '<span class="nvg-sep2"></span>';
  } else {
    html += '<a class="nvg-i" href="tb.html">Tropical B\u00e1ez</a>'
          + '<a class="nvg-i" href="gjr.html">Grupo Juan Ruiz</a>'
          + '<a class="nvg-i" href="reporte_gerencial.html">Reporte gerencial</a>';
  }

  /* Identidad: se lee de la sesión que guarda Supabase en el navegador,
     así aparece igual en las 20 pantallas sin depender de cada módulo. */
  function correoSesion(){
    /* supabase-js guarda la sesión con la clave sb-<proyecto>-auth-token.
       Las versiones recientes la parten en varios trozos con sufijo .0, .1…
       y a veces la codifican en base64. Hay que contemplarlo todo. */
    var almacenes = [];
    try{ almacenes.push(localStorage); }catch(e){}
    try{ almacenes.push(sessionStorage); }catch(e){}

    for (var a = 0; a < almacenes.length; a++){
      var st = almacenes[a], trozos = {}, sueltas = [];
      try{
        for (var i = 0; i < st.length; i++){
          var k = st.key(i);
          if (!k) continue;
          var m = k.match(/^(sb-.*-auth-token)(?:\.(\d+))?$/);
          if (!m) continue;
          if (m[2] === undefined) sueltas.push(k);
          else { (trozos[m[1]] = trozos[m[1]] || [])[Number(m[2])] = st.getItem(k); }
        }
      }catch(e){ continue; }

      var candidatos = sueltas.map(function(k){ return st.getItem(k); });
      for (var base in trozos) candidatos.push(trozos[base].join(''));

      for (var c = 0; c < candidatos.length; c++){
        var correo = extraerCorreo(candidatos[c]);
        if (correo) return correo;
      }
    }
    return null;
  }

  function extraerCorreo(v){
    if (!v) return null;
    try{
      if (v.indexOf('base64-') === 0) v = decodeURIComponent(escape(atob(v.slice(7))));
      var s = JSON.parse(v);
      var u = s && (s.user || (s.currentSession && s.currentSession.user));
      if (u && u.email) return u.email;
      /* Si no viene el usuario, se lee del propio token de acceso. */
      var t = s && (s.access_token || (s.currentSession && s.currentSession.access_token));
      if (t){
        var p = t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
        var d = JSON.parse(decodeURIComponent(escape(atob(p + '==='.slice((p.length + 3) % 4)))));
        if (d && d.email) return d.email;
      }
    }catch(e){}
    return null;
  }

  var correo = correoSesion();
  html += '<span class="nvg-yo"' + (correo ? ' title="' + esc(correo) + '">' + esc(correo) : '>Sin sesión') + '</span>';
  if (correo) html += '<button class="nvg-i nvg-salir" type="button">Salir</button>';

  var barra = document.createElement('div');
  barra.id = 'nvg-barra';
  if (empresa) barra.className = 'nvg-' + empresa;
  barra.innerHTML = html;

  function salir(){
    try{
      for (var i = localStorage.length - 1; i >= 0; i--){
        var k = localStorage.key(i);
        if (/^sb-.*-auth-token(\.\d+)?$/.test(k)) localStorage.removeItem(k);
      }
      sessionStorage.clear();
    }catch(e){}
    location.href = 'index.html';
  }
  var bs = barra.querySelector('.nvg-salir');
  if (bs) bs.addEventListener('click', salir);

  function alaVista() {
    var act = barra.querySelector('.nvg-on');
    if (act && act.scrollIntoView) act.scrollIntoView({block: 'nearest', inline: 'center'});
  }
  function montar() {
    if (document.getElementById('nvg-barra')) return;
    document.body.insertBefore(barra, document.body.firstChild);
    alaVista();
  }
  document.addEventListener('gjr:modulo', function () {
    var L = barra.querySelectorAll('.nvg-m');
    for (var n = 0; n < L.length; n++) L[n].classList[esta(MODULOS[empresa].items[n]) ? 'add' : 'remove']('nvg-on');
    alaVista();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar);
  else montar();

  /* El cliente puede tardar un instante en dejar la sesión guardada. */
  if (!correo){
    var reintentos = 0;
    var t = setInterval(function(){
      var c = correoSesion();
      reintentos++;
      if (c){
        clearInterval(t);
        var yo = barra.querySelector('.nvg-yo');
        if (yo) yo.textContent = yo.title = c;
        if (!barra.querySelector('.nvg-salir')){
          var b = document.createElement('button');
          b.className = 'nvg-i nvg-salir'; b.type = 'button'; b.textContent = 'Salir';
          b.addEventListener('click', salir);
          barra.appendChild(b);
        }
      } else if (reintentos > 20) clearInterval(t);
    }, 500);
  }
})();
