/* ══════════════════════════════════════════════════════════════
   traza_motor.js · Cálculo de los resultados de laboratorio (GJR)
   Lo usa la pantalla «Resultados de Laboratorio». No dibuja nada ni guarda nada:
   recibe el Excel de muestras y los certificados PDF ya leídos y
   devuelve cada análisis con su estado y su veredicto por mercado.

   CRITERIO (definido por Reynaldo, Calidad)
   · Cadmio: rechazado si supera el límite del Reglamento (UE) 2023/915:
     0.05 mg/kg en palta y 0.02 mg/kg en mango.
   · LMR: cada pesticida se compara con el límite de cada mercado. Si
     supera el de EU, KOR o JPN, el análisis queda rechazado.
   · Límite usado: el de la tabla de referencia si el compuesto está
     ahí; si no, el que informa el laboratorio en el certificado.
   · Si no hay límites con los que comparar, vale lo marcado en el Excel.

   REGLA DE SEGURIDAD
   Un PDF que no se ha podido leer bien nunca aprueba un análisis: se
   usa el dato del Excel y el caso sale en «Verificación».
   ══════════════════════════════════════════════════════════════ */
(function (raiz) {
  'use strict';

  var CD = 'Cadmio (MP)', LMR = 'LMR (pesticidas)', SUELO = 'Suelos';
  var MK = [
    { k: 'eu',  c: 'EU',  n: 'Unión Europea' },
    { k: 'kor', c: 'KOR', n: 'Corea' },
    { k: 'jpn', c: 'JPN', n: 'Japón' },
    { k: 'usa', c: 'USA', n: 'Estados Unidos' }
  ];
  var FOCO = ['eu', 'kor', 'jpn'];
  var LOQ_CD = 0.01;                       // por debajo de esto el Excel anota 0.01

  /* ── Texto ─────────────────────────────────────────────────── */
  function norm(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/\s+/g, ' ').trim();
  }
  function cod(v) { return String(v == null ? '' : v).replace(/\s+/g, '').toUpperCase(); }
  function num(v) {
    if (v == null || v === '') return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }
  function copia(o) { var r = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; return r; }

  /* Erratas frecuentes del Excel y nombres distintos del mismo compuesto */
  var ALIAS = {
    'fludioxinil': 'fludioxonil', 'fludioxinl': 'fludioxonil', 'metomilo': 'metomil', 'pirinetanil': 'pirimetanil',
    'lambda-chalotrina': 'lambda-cihalotrina', 'cihezatin': 'cihexatin', 'buprofecina': 'buprofezin',
    'boscalida': 'boscalid', 'clotianidina': 'clotianidin', 'etoxanol': 'etoxazol', 'permetrina': 'permetrin',
    'procloraz (sum)': 'procloraz (suma)', 'procloraz (sp)': 'procloraz', 'cihezatin (suma)': 'cihexatin (suma)',
    'fenifenol-2': 'fenilfenol-2', 'bts 44595': 'procloraz bts44595', 'bts 44596': 'procloraz bts44596',
    'bts44595': 'procloraz bts44595', 'bts44596': 'procloraz bts44596'
  };
  /* Clave con la que se compara un compuesto, venga del Excel, del PDF o de la tabla de límites */
  function clave(p) {
    var t = norm(p).replace(/\s+q$/, '').replace(/\^\d+/g, '').replace(/\s*\(incl\..*$/, '').trim();
    return ALIAS[t] || t;
  }
  /* Familia: «Spirotetramat (suma)» y «Spirotetramat-enol» son el mismo residuo */
  function familia(p) { return clave(p).replace(/\(.*$/, '').trim().split(/[\s-]/)[0]; }
  /* Nombre que quedó partido al leer el PDF: «Lambda-cihalotrina (incl. gamma-» */
  function cortado(p) {
    var t = String(p || '').trim();
    return /-$/.test(t) || (t.indexOf('(') >= 0 && t.indexOf(')') < 0);
  }
  function nombreLimpio(p) {
    var t = String(p || '').replace(/\s+Q$/, '').replace(/\^\d+$/, '').trim();
    t = t.replace(/\s*\(incl\..*$/, '');                        // «Lambda-cihalotrina (incl. gamma-cihalotrina)»
    return cortado(t) ? t.replace(/\s*\([^)]*$/, '').replace(/-$/, '') : t;
  }

  function limiteCadmio(producto) { return /mango/.test(norm(producto)) ? 0.02 : 0.05; }

  /* ── 1. Excel + certificados ───────────────────────────────── */
  function buscarMuestra(M, inf) {
    var c = cod(inf.codigo_informe), i, r, uno = null, n = 0;
    for (i = 0; i < M.length; i++) if (c && cod(M[i].codigo_informe) === c) return M[i];
    /* Código de informe mal tecleado en el Excel: manda el código de muestra.
       No sirve en AGQ, donde ese dato es el método o el presupuesto y se repite. */
    if (inf.codigo_muestra && inf.laboratorio !== 'AGQ') {
      for (i = 0; i < M.length; i++) {
        r = M[i];
        if (!r.inf && cod(r.codigo_muestra) === cod(inf.codigo_muestra)) { uno = r; n++; }
      }
      if (n === 1) return uno;
    }
    if (inf.cod_traza) {
      for (i = 0; i < M.length; i++) {
        r = M[i];
        if (!r.inf && !r.codigo_informe && cod(r.cod_traza) === cod(inf.cod_traza)
            && (r.analisis === inf.tipo || /^Pend/.test(r.analisis || ''))) return r;
      }
    }
    return null;
  }

  function combinar(base, informes) {
    var M = ((base && base.muestras) || []).map(copia), porId = {};
    M.forEach(function (m) {
      porId[m.id] = m;
      m.xl = { estado: m.estado || null, cadmio: num(m.cadmio), codigo: m.codigo_informe || null, dets: [], rech: {} };
      MK.forEach(function (x) { if (/^s[ií]$/i.test(String(m['rech_' + x.k] || ''))) m.xl.rech[x.k] = true; });
      m.inf = null;
    });
    ((base && base.detecciones) || []).forEach(function (d) { if (porId[d.muestra_id]) porId[d.muestra_id].xl.dets.push(d); });

    (informes || []).filter(function (i) { return i && i.codigo_informe; })
      .slice().sort(function (a, b) { return String(a.subido_en || '').localeCompare(String(b.subido_en || '')); })
      .forEach(function (inf) {
        var m = buscarMuestra(M, inf), par = null, i, r;
        if (!m) {
          for (i = 0; i < M.length && !par; i++) {
            r = M[i];
            if (inf.cod_traza && cod(r.cod_traza) === cod(inf.cod_traza) && r.proveedor && r.proveedor !== 'Sin dato') par = r;
          }
          var zona = /^(fruto|fruta|palta|mango)\b/.test(norm(inf.zona_fundo)) ? null : (inf.zona_fundo || null);
          m = {
            id: 'I-' + cod(inf.codigo_informe), fecha_envio: inf.fecha_muestreo || inf.fecha_informe || null,
            producto: inf.producto || (par ? par.producto : 'Palta'),
            muestreador: inf.muestreador || (par ? par.muestreador : 'Sin dato'),
            departamento: par ? par.departamento : 'Sin dato', provincia: par ? par.provincia : null,
            distrito: par ? par.distrito : null, zona_fundo: zona || (par ? par.zona_fundo : null),
            proveedor: par ? par.proveedor : 'Sin dato', solo_pdf: true,
            xl: { estado: null, cadmio: null, codigo: null, dets: [], rech: {} }
          };
          M.push(m);
        }
        m.inf = inf;
        m.codigo_informe = inf.codigo_informe;
        m.codigo_muestra = inf.codigo_muestra || m.codigo_muestra || null;
        m.cod_traza = inf.cod_traza || m.cod_traza || null;
        if (inf.laboratorio && inf.laboratorio !== 'Sin dato') m.laboratorio = inf.laboratorio;
        if (m.analisis !== SUELO) m.analisis = inf.tipo || m.analisis;
        m.informe_pdf = inf.archivo || null;
        m.storage_path = inf.storage_path || null;
      });
    return M;
  }

  /* Un proveedor escrito con y sin tilde es el mismo: se usa la grafía más repetida */
  function unificar(M, campo) {
    var g = {};
    M.forEach(function (m) {
      var v = String(m[campo] || '').replace(/\s+/g, ' ').trim(); if (!v) return;
      var c = norm(v); g[c] = g[c] || {}; g[c][v] = (g[c][v] || 0) + 1;
    });
    M.forEach(function (m) {
      var v = String(m[campo] || '').replace(/\s+/g, ' ').trim(); if (!v) return;
      var op = g[norm(v)], mejor = null;
      Object.keys(op).forEach(function (x) {
        if (mejor === null || op[x] > op[mejor] || (op[x] === op[mejor] && /[^\x00-\x7F]/.test(x) && !/[^\x00-\x7F]/.test(mejor))) mejor = x;
      });
      m[campo] = mejor;
    });
  }

  /* ── 2. Límites ────────────────────────────────────────────── */
  /* Lo que el laboratorio viene informando para cada compuesto (el dato más reciente).
     Sirve para evaluar residuos que solo constan en el Excel. */
  function limitesDelLaboratorio(M) {
    var L = {};
    M.forEach(function (m) {
      if (!m.inf) return;
      (m.inf.detecciones || []).forEach(function (d) {
        var c = clave(d.pesticida), f = m.fecha_envio || '';
        var o = L[c] || (L[c] = { compuesto: nombreLimpio(d.pesticida), n: 0, _f: {} });
        o.n++;
        ['eu', 'kor', 'jpn', 'usa', 'bra', 'codex', 'chn'].forEach(function (k) {
          var v = num(d['mrl_' + k]);
          if (v != null && (o._f[k] === undefined || f >= o._f[k])) { o[k] = v; o._f[k] = f; }
        });
      });
    });
    Object.keys(L).forEach(function (c) { delete L[c]._f; });
    return L;
  }

  function evaluarDeteccion(d, m, i, origen, REF, LAB) {
    var c = clave(d.pesticida), r = REF[c], l = LAB[c];
    var o = {
      id: m.id + '-' + (i + 1), muestra_id: m.id, pesticida: (l && l.compuesto) || nombreLimpio(d.pesticida), clave: c, familia: familia(d.pesticida),
      valor: num(d.valor_mg_kg), origen: origen, cortado: cortado(d.pesticida), lim: {}, lab: {}, ex: {}
    };
    var propio = false, difiere = false, deOtros = false;
    MK.forEach(function (x) { if (num(d['mrl_' + x.k]) != null) propio = true; });
    MK.forEach(function (x) {
      var k = x.k, lab = num(d['mrl_' + k]), ref = r ? num(r[k]) : null, otro = (!propio && l) ? num(l[k]) : null;
      if (lab != null && ref != null && Math.abs(lab - ref) > 1e-9) difiere = true;
      var lim = ref != null ? ref : lab != null ? lab : otro;
      if (ref == null && lab == null && otro != null) deOtros = true;
      o.lab[k] = lab; o.lim[k] = lim;
      o.ex[k] = (lim == null || o.valor == null) ? null : o.valor > lim + 1e-12;
    });
    o.difiere = difiere;
    o.verificacion = r ? (difiere ? 'Difiere de la referencia' : propio ? 'Coincide con la referencia' : 'Límite de referencia')
      : propio ? 'Límite del laboratorio' : deOtros ? 'Límite de otros certificados' : 'Sin límite propio';
    return o;
  }

  /* Veredicto de un conjunto de residuos en un mercado: true apto, false no apto, null sin límite con que comparar.
     Un metabolito sin límite propio no deja el análisis en el aire si su familia sí lo tiene. */
  function veredicto(dets, k) {
    var sinLimite = false, conLimite = {};
    for (var i = 0; i < dets.length; i++) if (dets[i].ex[k] === true) return false;
    dets.forEach(function (d) { if (d.lim[k] != null) conLimite[d.familia] = true; });
    dets.forEach(function (d) { if (d.ex[k] == null && !conLimite[d.familia]) sinLimite = true; });
    return sinLimite ? null : true;
  }

  function f(v) { return v == null ? '—' : String(+(+v).toFixed(4)); }
  function listaDets(ds) { return ds.map(function (d) { return nombreLimpio(d.pesticida) + (num(d.valor_mg_kg) != null ? ' ' + f(d.valor_mg_kg) : ''); }).join(', '); }

  /* ── 3. Evaluación ─────────────────────────────────────────── */
  function evaluar(base, informes, hoy) {
    var M = combinar(base, informes);
    unificar(M, 'proveedor'); unificar(M, 'muestreador');
    var REF = {};
    ((base && base.limites) || []).forEach(function (l) { if (l && l.compuesto) REF[clave(l.compuesto)] = l; });
    var LAB = limitesDelLaboratorio(M), D = [], A = [];
    hoy = hoy || new Date().toISOString().slice(0, 10);

    function avisar(m, tipo, nivel, txt) {
      var a = { tipo: tipo, nivel: nivel, txt: txt, muestra: m };
      m.avisos.push(a); A.push(a);
    }

    M.forEach(function (m) {
      var xl = m.xl, inf = m.inf, xlMarcado = (xl.estado === 'Aprobado' || xl.estado === 'Rechazado') ? xl.estado : null;
      m.avisos = []; m.dets = []; m.ver = { eu: null, kor: null, jpn: null, usa: null };
      m.mes = m.fecha_envio ? m.fecha_envio.slice(0, 7) : null;
      m.proveedor = m.proveedor || 'Sin dato'; m.muestreador = m.muestreador || 'Sin dato';
      m.departamento = m.departamento || 'Sin dato'; m.laboratorio = m.laboratorio || 'Sin dato';
      m.limite_cd = limiteCadmio(m.producto);
      m.cadmio = null; m.cadmio_loq = false; m.fuente = null;

      if (m.analisis === CD) evaluarCadmio(m, xl, inf, xlMarcado);
      else if (m.analisis === LMR) evaluarLMR(m, xl, inf, xlMarcado);
      else {
        m.estado = xlMarcado || 'Pendiente';
        m.decision = xlMarcado ? 'Marcado en el Excel' : inf ? 'Suelo: el límite de la fruta no se aplica' : 'Sin resultado';
      }

      m.resultado = m.analisis === SUELO ? (inf && num(inf.cadmio) != null ? 'Cadmio en suelo ' + f(inf.cadmio) : '') : m.analisis === CD
        ? (m.cadmio != null ? 'Cadmio ' + (m.cadmio_loq ? '< ' : '') + f(m.cadmio) : '')
        : m.dets.map(function (d) { return d.pesticida + (d.valor != null ? ' ' + f(d.valor) : ''); }).join('; ');

      if (m.proveedor === 'Sin dato') avisar(m, 'proveedor', 'media', m.solo_pdf
        ? 'El certificado no tiene fila en el Excel: falta asignarle proveedor.' : 'Análisis sin proveedor en el Excel.');
      if (m.estado === 'Pendiente' && !inf && m.fecha_envio) {
        var dias = Math.round((Date.parse(hoy) - Date.parse(m.fecha_envio)) / 864e5);
        if (dias > 30) avisar(m, 'pendiente', 'media', 'Enviado hace ' + dias + ' días y sigue sin resultado.');
      }
    });

    function evaluarCadmio(m, xl, inf, marcado) {
      var v = null;
      if (inf) {
        v = num(inf.cadmio);
        if (v != null) m.fuente = 'certificado';
        else if (inf.cadmio_menor_loq && xl.cadmio != null && xl.cadmio > LOQ_CD) {
          /* Nadie apunta 0.063 a partir de un «< 0.010»: lo probable es que el lector haya cogido otra columna */
          v = xl.cadmio; m.fuente = 'Excel';
          avisar(m, 'lectura', xl.cadmio > m.limite_cd ? 'alta' : 'media', 'El PDF se leyó como «por debajo de lo cuantificable», pero el Excel dice ' + f(xl.cadmio) + ' mg/kg. Se usa el del Excel hasta comprobarlo.');
        }
        else if (inf.cadmio_menor_loq) {
          v = xl.cadmio != null ? xl.cadmio : LOQ_CD;
          m.cadmio_loq = true; m.fuente = 'certificado';
        }
        else if (xl.cadmio != null) {
          v = xl.cadmio; m.fuente = 'Excel';
          if (xl.cadmio <= LOQ_CD) m.cadmio_loq = true;          // «no cuantificado»: el Excel anota 0.01
          else avisar(m, 'lectura', xl.cadmio > m.limite_cd ? 'alta' : 'media',
            'El PDF se leyó sin valor de cadmio. Se usa el del Excel: ' + f(xl.cadmio) + ' mg/kg.');
        }
        if (num(inf.cadmio) != null && xl.cadmio != null && Math.abs(num(inf.cadmio) - xl.cadmio) > 1e-9)
          avisar(m, 'cadmio', (num(inf.cadmio) > m.limite_cd) !== (xl.cadmio > m.limite_cd) ? 'alta' : 'media',
            'El certificado dice ' + f(inf.cadmio) + ' mg/kg y el Excel ' + f(xl.cadmio) + '.');
      } else if (xl.cadmio != null) { v = xl.cadmio; m.fuente = 'Excel'; }

      if (v == null) {
        m.estado = marcado || 'Pendiente';
        m.decision = marcado ? 'Marcado en el Excel' : 'Sin resultado';
        if (inf) avisar(m, 'lectura', 'alta', 'El PDF se subió, pero no se pudo leer el cadmio y el Excel tampoco lo tiene.');
        if (marcado) m.ver.eu = marcado === 'Aprobado';
        return;
      }
      m.cadmio = v;
      m.estado = v > m.limite_cd ? 'Rechazado' : 'Aprobado';
      m.ver.eu = v <= m.limite_cd;
      m.decision = 'Cadmio del ' + m.fuente + ' frente a ' + m.limite_cd;
      if (marcado && marcado !== m.estado && !m.avisos.length)
        avisar(m, 'estado', 'media', 'El Excel lo marca ' + marcado.toLowerCase() + ' y el cadmio es ' + f(v) + ' mg/kg.');
    }

    function evaluarLMR(m, xl, inf, marcado) {
      var pdf = inf ? (inf.detecciones || []) : [], famPdf = {}, sucio = false;
      pdf.forEach(function (d) { famPdf[familia(d.pesticida)] = true; });
      var faltan = xl.dets.filter(function (d) { return !famPdf[familia(d.pesticida)]; });
      var lista = pdf.map(function (d, i) { return evaluarDeteccion(d, m, i, 'certificado', REF, LAB); })
        .concat(faltan.map(function (d, i) { return evaluarDeteccion(d, m, pdf.length + i, 'Excel', REF, LAB); }));
      m.dets = lista; lista.forEach(function (d) { D.push(d); });

      if (inf && !pdf.length && faltan.length) {
        sucio = true;
        avisar(m, 'lectura', 'alta', 'El PDF se leyó sin residuos, pero el Excel tiene: ' + listaDets(faltan) + '. Se usa el Excel.');
      } else if (inf && !pdf.length && !marcado && inf.lectura !== 'sin_residuos') {
        sucio = true;
        avisar(m, 'lectura', 'alta', 'No se encontraron residuos al leer el PDF y no hay otro dato que lo confirme.');
      } else if (inf && faltan.length) {
        sucio = true;
        avisar(m, 'faltan', 'media', 'El Excel tiene residuos que la lectura del PDF no trae: ' + listaDets(faltan) + '.');
      } else if (inf && pdf.some(function (d) { return cortado(d.pesticida); })) {
        sucio = true;
        avisar(m, 'faltan', 'media', 'La lectura del PDF se cortó en «' + nombreLimpio(pdf[pdf.length - 1].pesticida) + '»: puede haber más residuos en el certificado.');
      }

      if (!lista.length) {
        m.estado = marcado || (inf && !sucio ? 'Aprobado' : 'Pendiente');
        m.decision = inf && !sucio ? 'Sin residuos en el certificado' : marcado ? 'Marcado en el Excel' : 'Sin resultado';
        if (m.estado === 'Aprobado') MK.forEach(function (x) { m.ver[x.k] = true; });
        return;
      }
      MK.forEach(function (x) {
        m.ver[x.k] = veredicto(lista, x.k);
        /* Mercado que el Excel marca como rechazado y que aquí no se puede calcular del todo */
        if (xl.rech[x.k] && (m.ver[x.k] === null || sucio)) m.ver[x.k] = false;
      });
      var rechaza = FOCO.some(function (k) { return m.ver[k] === false; });
      var completo = FOCO.every(function (k) { return m.ver[k] === true; });
      m.fuente = pdf.length ? 'certificado' : 'Excel';
      if (rechaza) { m.estado = 'Rechazado'; m.decision = 'Residuos del ' + m.fuente + ' frente al LMR'; }
      else if (completo && inf && !sucio) { m.estado = 'Aprobado'; m.decision = 'Residuos del certificado frente al LMR'; }
      else {
        m.estado = marcado || 'Pendiente';
        m.decision = marcado ? 'Marcado en el Excel' : 'Sin límite con que comparar';
        /* El Excel lo da por rechazado y con lo leído no se ve en qué mercado: no se afirma que sea apto */
        if (marcado === 'Rechazado') MK.forEach(function (x) { if (m.ver[x.k] === true) m.ver[x.k] = null; });
        if (!marcado && !sucio) avisar(m, 'limite', 'media', 'Hay residuos sin límite en algún mercado: ' + lista.filter(function (d) {
          return FOCO.some(function (k) { return d.lim[k] == null; }); }).map(function (d) { return d.pesticida; }).join(', ') + '.');
      }
      if (lista.some(function (d) { return d.difiere; }))
        avisar(m, 'limite', 'media', 'El límite del laboratorio no coincide con la tabla de referencia: '
          + lista.filter(function (d) { return d.difiere; }).map(function (d) { return d.pesticida; }).join(', ') + '.');
      if (marcado && marcado !== m.estado) {
        var donde = MK.filter(function (x) { return m.ver[x.k] === false; }).map(function (x) { return x.n; });
        avisar(m, 'estado', 'info', m.estado === 'Rechazado'
          ? 'El Excel lo da por aprobado; supera el límite de ' + donde.join(' y ') + '.'
          : 'El Excel lo da por rechazado; con el certificado no supera ningún límite.');
      }
    }

    /* Código cruzado: el valor del Excel es justo el de otro certificado del mismo día que no tiene fila */
    A.forEach(function (a) {
      if (a.tipo !== 'cadmio') return;
      var x = M.filter(function (o) {
        return o.solo_pdf && o.analisis === CD && o.laboratorio === a.muestra.laboratorio && o.fecha_envio === a.muestra.fecha_envio
          && num(o.inf.cadmio) === a.muestra.xl.cadmio;
      })[0];
      if (x) a.txt += ' Ese ' + f(a.muestra.xl.cadmio) + ' es el del certificado ' + x.codigo_informe + ', que está sin fila: puede haber un código cruzado.';
    });

    M.sort(function (a, b) {
      return String(b.fecha_envio || '').localeCompare(String(a.fecha_envio || '')) || String(b.codigo_informe || '').localeCompare(String(a.codigo_informe || ''));
    });
    var fechas = {}; M.forEach(function (m, i) { fechas[m.id] = i; });
    D.sort(function (a, b) { return fechas[a.muestra_id] - fechas[b.muestra_id]; });
    return { muestras: M, detecciones: D, avisos: A, limitesLab: LAB, limitesRef: REF };
  }

  /* ── 4. Resúmenes para la pantalla ─────────────────────────── */
  /* Cada filtro admite un valor o una lista: 'Rechazado' o ['Rechazado', 'Pendiente'] */
  function varios(v) {
    return (Array.isArray(v) ? v : [v]).filter(function (x) { return x != null && x !== ''; });
  }
  /* Dentro de un filtro basta con cumplir uno de los valores marcados; entre filtros se cumplen todos.
     «Rechazado para» y «Pesticida» funcionan igual: con uno de los marcados el análisis entra. */
  function filtrar(E, p) {
    p = p || {};
    var q = norm(p.q), merc = varios(p.mercado), pest = varios(p.pest), conPest = null;
    var campos = [['proveedor', varios(p.prov)], ['laboratorio', varios(p.lab)], ['analisis', varios(p.analisis)], ['estado', varios(p.estado)],
      ['departamento', varios(p.depto)], ['muestreador', varios(p.muestreador)], ['producto', varios(p.producto)]].filter(function (c) { return c[1].length; });
    if (pest.length) { conPest = {}; E.detecciones.forEach(function (d) { if (pest.indexOf(d.pesticida) >= 0) conPest[d.muestra_id] = 1; }); }
    return E.muestras.filter(function (m) {
      if (campos.some(function (c) { return c[1].indexOf(m[c[0]] || 'Sin dato') < 0; })) return false;
      if (q && norm([m.proveedor, m.codigo_informe, m.codigo_muestra, m.cod_traza, m.zona_fundo, m.provincia, m.distrito].join(' ')).indexOf(q) < 0) return false;
      if (merc.length && !merc.some(function (k) { return m.ver[k] === false; })) return false;
      if (conPest && !conPest[m.id]) return false;
      if (p.desde && !(m.fecha_envio && m.fecha_envio >= p.desde)) return false;
      if (p.hasta && !(m.fecha_envio && m.fecha_envio <= p.hasta)) return false;
      return true;
    });
  }

  function agrupar(filas, campo) {
    var g = {}, orden = [];
    filas.forEach(function (m) {
      var v = m[campo] || 'Sin dato';
      if (!g[v]) { g[v] = { grupo: v, Aprobado: 0, Rechazado: 0, Pendiente: 0, total: 0 }; orden.push(g[v]); }
      g[v][m.estado]++; g[v].total++;
    });
    return orden;
  }
  function indicadores(filas) {
    var o = { total: filas.length, aprobados: 0, rechazados: 0, pendientes: 0, cd: 0, cdSobre: 0, cdSuma: 0, cdN: 0, lmr: 0, lmrRech: 0, lmrSoloAsia: 0, avisos: 0, altas: 0 }, prov = {}, labs = {};
    filas.forEach(function (m) {
      if (m.estado === 'Aprobado') o.aprobados++; else if (m.estado === 'Rechazado') { o.rechazados++; labs[m.laboratorio] = (labs[m.laboratorio] || 0) + 1; } else o.pendientes++;
      if (m.proveedor !== 'Sin dato') prov[norm(m.proveedor)] = 1;
      if (m.analisis === CD) { o.cd++; if (m.cadmio != null) { o.cdN++; o.cdSuma += m.cadmio; if (m.cadmio > m.limite_cd) o.cdSobre++; } }
      if (m.analisis === LMR) { o.lmr++; if (m.estado === 'Rechazado') { o.lmrRech++; if (m.ver.eu === true) o.lmrSoloAsia++; } }
      if (m.avisos.some(function (a) { return a.nivel !== 'info'; })) o.avisos++;
      if (m.avisos.some(function (a) { return a.nivel === 'alta'; })) o.altas++;
    });
    o.proveedores = Object.keys(prov).length;
    o.pct = o.total ? o.rechazados / o.total : 0;
    o.cdProm = o.cdN ? o.cdSuma / o.cdN : null;
    o.labTop = Object.keys(labs).sort(function (a, b) { return labs[b] - labs[a]; })[0] || null;
    return o;
  }
  function porMercado(filas) {
    var r = MK.map(function (x) {
      return { k: x.k, c: x.c, n: x.n, lmr: filas.filter(function (m) { return m.analisis === LMR && m.ver[x.k] === false; }).length,
        cd: filas.filter(function (m) { return m.analisis === CD && m.ver[x.k] === false; }).length };
    });
    r.push({ k: '', c: 'Sin indicar', n: 'Rechazos sin mercado indicado', cd: 0, lmr: filas.filter(function (m) {
      return m.estado === 'Rechazado' && MK.every(function (x) { return m.ver[x.k] !== false; }); }).length });
    return r;
  }
  function pesticidas(E, filas) {
    var ok = {}, g = {};
    filas.forEach(function (m) { ok[m.id] = 1; });
    E.detecciones.forEach(function (d) {
      if (!ok[d.muestra_id]) return;
      var o = g[d.clave] || (g[d.clave] = { pesticida: d.pesticida, n: 0, max: null, supera: 0 });
      o.n++; if (d.valor != null && (o.max == null || d.valor > o.max)) o.max = d.valor;
      if (FOCO.some(function (k) { return d.ex[k] === true; })) o.supera++;
    });
    return Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return b.n - a.n || a.pesticida.localeCompare(b.pesticida); });
  }

  var API = {
    CD: CD, LMR: LMR, SUELO: SUELO, MK: MK, FOCO: FOCO,
    norm: norm, cod: cod, num: num, clave: clave, familia: familia, cortado: cortado, nombreLimpio: nombreLimpio,
    limiteCadmio: limiteCadmio, evaluar: evaluar, varios: varios, filtrar: filtrar, agrupar: agrupar,
    indicadores: indicadores, porMercado: porMercado, pesticidas: pesticidas, fmt: f
  };
  raiz.TrazaMotor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
