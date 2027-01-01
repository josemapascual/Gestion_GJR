/* ══════════════════════════════════════════════════════════════
   traza_lectores.js · Lectores de Excel y de certificados PDF (GJR)
   Se carga solo al subir un archivo desde la pantalla «Resultados de Laboratorio».

   EXCEL   La matriz de Reynaldo (hojas «Muestras», «Detecciones LMR» y
           «Límites referencia») y el formato anterior de trazabilidad.
   PDF     Normec Groen (BST = LMR, EZG y UAX = metales) y AGQ.

   La extracción del texto del PDF es la de Reynaldo. La interpretación
   añade lo que le faltaba:
   · la tabla de residuos se lee entera, aunque un nombre ocupe dos
     líneas, haya varias tablas o siga en la página siguiente;
   · cada lectura dice cómo ha ido (campo «lectura»), para que un PDF
     mal leído no se confunda nunca con un resultado limpio.
   ══════════════════════════════════════════════════════════════ */
(function (W) {
  'use strict';

  /* ══ 1. EXCEL ═══════════════════════════════════════════════ */
  const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const txt = (v) => { if (v == null) return null; const t = String(v).trim(); return t || null; };
  const numX = (v) => { if (v == null || v === '') return null; if (typeof v === 'number') return v; const m = String(v).replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };
  const p2 = (n) => String(n).padStart(2, '0');
  const fechaX = (v) => {
    if (v == null || v === '') return null;
    if (v instanceof Date && !isNaN(v)) return v.getFullYear() + '-' + p2(v.getMonth() + 1) + '-' + p2(v.getDate());
    if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 864e5).toISOString().slice(0, 10);
    const s = String(v).trim(); let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0];
    m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/); if (m) return `${m[3]}-${p2(m[2])}-${p2(m[1])}`;
    return null;
  };
  const tituloX = (t) => t ? t.replace(/_/g, ' ').trim().split(/\s+/).map((w) => (w === w.toLowerCase() || w === w.toUpperCase()) && w.length > 3 ? w[0].toUpperCase() + w.slice(1).toLowerCase() : (w === w.toLowerCase() ? w[0].toUpperCase() + w.slice(1) : w)).join(' ') : null;
  const FIX = {'fludioxinil': 'Fludioxonil', 'fludioxinl': 'Fludioxonil', 'metomilo': 'Metomil', 'pirinetanil': 'Pirimetanil', 'lambda-chalotrina': 'Lambda-cihalotrina', 'cihezatin': 'Cihexatin', 'buprofecina': 'Buprofezin', 'boscalida': 'Boscalid', 'clotianidina': 'Clotianidin', 'etoxanol': 'Etoxazol', 'permetrin': 'Permetrina', 'procloraz (sum)': 'Procloraz (suma)', 'procloraz (suma)': 'Procloraz (suma)', 'procloraz (sp)': 'Procloraz (SP)', 'spirotetramat^2': 'Spirotetramat', 'cihexatin (suma)': 'Cihexatin (suma)', 'cihezatin (suma)': 'Cihexatin (suma)', 'flonicamid (suma)': 'Flonicamid (suma)', 'fenifenol-2': 'Fenilfenol-2'};
  const compuesto = (p) => { p = String(p).trim().replace(/\s+Q\s*$/, '').replace(/^[\s/]+|[\s/]+$/g, ''); if (!p) return null; return FIX[p.toLowerCase()] || (p[0].toUpperCase() + p.slice(1)); };
  const lista = (t) => { if (t == null) return []; let parts = String(t).split(/\r?\n|\//).map((x) => x.trim()).filter(Boolean); if (parts.length === 1 && /\s{2,}/.test(parts[0])) parts = parts[0].split(/\s{2,}/).filter((x) => x.trim()); return parts; };
  const TIPOS = {'mp': 'Cadmio (MP)', 'cadmio': 'Cadmio (MP)', 'cadmio (mp)': 'Cadmio (MP)', 'metales pesados': 'Cadmio (MP)', 'lmr': 'LMR (pesticidas)', 'lmr (pesticidas)': 'LMR (pesticidas)', 'p y m': 'Pend. LMR + MP', 'pend. lmr + mp': 'Pend. LMR + MP', 'pendiente lmr + cadmio': 'Pend. LMR + MP', 'p': 'Pendiente', 'pendiente': 'Pendiente', 'suelos': 'Suelos', 'suelo': 'Suelos'};
  const tipoX = (v) => TIPOS[norm(v)] || (txt(v) || 'Sin dato');
  const siNo = (v) => /^(si|sí|s|x|1|true|rechazado)$/i.test(String(v ?? '').trim()) ? 'Sí' : 'No';
  const estadoTxt = (v) => { const n = norm(v); return n.startsWith('rech') ? 'Rechazado' : n.startsWith('aprob') ? 'Aprobado' : 'Pendiente'; };

  function indice(cab) { const ix = {}; (cab || []).forEach((h, i) => { if (h != null) { const k = norm(h); if (k && !(k in ix)) ix[k] = i; } }); return ix; }
  function buscarCabecera(filas, claves) {
    for (let r = 0; r < Math.min(filas.length, 15); r++) { const ix = indice(filas[r]); if (claves.every((k) => k in ix)) return {r, ix}; }
    return null;
  }
  const g = (fila, ix, ...nombres) => { for (const n of nombres) { const i = ix[norm(n)]; if (i != null && fila[i] != null && fila[i] !== '') return fila[i]; } return null; };
  const llena = (f) => !!f && f.some((v) => v != null && String(v).trim() !== '');

  function filaBase(id, f, ix, an) {
    return {id, fecha_envio: fechaX(g(f, ix, 'Fecha de envío')),
      codigo_informe: txt(g(f, ix, 'Código de informe')), codigo_muestra: txt(g(f, ix, 'Código de muestra')),
      cod_traza: txt(g(f, ix, 'Código de trazabilidad', 'COD. TRAZA')), producto: tituloX(txt(g(f, ix, 'Producto'))),
      muestreador: txt(g(f, ix, 'Muestreador')) || 'Sin dato', departamento: tituloX(txt(g(f, ix, 'Departamento'))) || 'Sin dato',
      provincia: tituloX(txt(g(f, ix, 'Provincia'))), distrito: tituloX(txt(g(f, ix, 'Distrito'))), zona_fundo: txt(g(f, ix, 'Zona/Fundo')),
      laboratorio: txt(g(f, ix, 'Laboratorio')) || 'Sin dato', volumen_tn: numX(g(f, ix, 'Volumen (TN)', 'Volumen del campo')),
      fecha_cosecha: fechaX(g(f, ix, 'Fecha de cosecha')), observacion: txt(g(f, ix, 'Observación')),
      proveedor: (txt(g(f, ix, 'Nombre proveedor')) || 'Sin dato').replace(/\s+/g, ' '), analisis: an};
  }

  /* Matriz: hojas «Muestras» + «Detecciones LMR» + «Límites referencia» */
  function leerMatriz(libro) {
    const hM = Object.keys(libro).find((n) => norm(n) === 'muestras');
    const fm = libro[hM], cab = buscarCabecera(fm, ['codigo de informe', 'tipo de analisis']);
    if (!cab) throw new Error('La hoja «Muestras» no tiene las columnas esperadas (Código de informe y Tipo de análisis).');
    const muestras = [], porInforme = {};
    for (let r = cab.r + 1; r < fm.length; r++) {
      const f = fm[r]; if (!llena(f)) continue;
      const m = filaBase('M' + (r + 1), f, cab.ix, tipoX(g(f, cab.ix, 'Tipo de análisis')));
      m.cadmio = m.analisis === 'Cadmio (MP)' ? numX(g(f, cab.ix, 'Cadmio (mg/kg)')) : null;
      m.estado = estadoTxt(g(f, cab.ix, 'Estado'));
      m.rech_eu = siNo(g(f, cab.ix, 'Rechazado EU')); m.rech_kor = siNo(g(f, cab.ix, 'Rechazado KOR'));
      m.rech_jpn = siNo(g(f, cab.ix, 'Rechazado JPN')); m.rech_usa = siNo(g(f, cab.ix, 'Rechazado USA'));
      muestras.push(m); if (m.codigo_informe) porInforme[m.codigo_informe] = m.id;
    }
    const detecciones = [], hD = Object.keys(libro).find((n) => norm(n).startsWith('detecciones'));
    if (hD) {
      const fd = libro[hD], c = buscarCabecera(fd, ['codigo de informe', 'compuesto']);
      if (c) for (let r = c.r + 1; r < fd.length; r++) {
        const f = fd[r]; if (!llena(f)) continue; const comp = txt(g(f, c.ix, 'Compuesto')); if (!comp) continue;
        const inf = txt(g(f, c.ix, 'Código de informe')), id = porInforme[inf]; if (!id) continue;
        const d = {id: 'D' + (r + 1), muestra_id: id, pesticida: compuesto(comp), valor_mg_kg: numX(g(f, c.ix, 'Resultado (mg/kg)', 'Resultado'))};
        for (const k of ['EU', 'USA', 'KOR', 'JPN', 'BRA', 'Codex']) { const v = numX(g(f, c.ix, 'LMR ' + k)); if (v != null) d['mrl_' + k.toLowerCase()] = v; }
        detecciones.push(d);
      }
    }
    const limites = [], hL = Object.keys(libro).find((n) => norm(n).startsWith('limites'));
    if (hL) {
      const fl = libro[hL], c = buscarCabecera(fl, ['compuesto']);
      if (c) for (let r = c.r + 1; r < fl.length; r++) {
        const f = fl[r]; if (!llena(f)) continue; const comp = txt(g(f, c.ix, 'Compuesto')); if (!comp) continue;
        const l = {compuesto: compuesto(comp), eu: numX(g(f, c.ix, 'EU')), usa: numX(g(f, c.ix, 'USA')), kor: numX(g(f, c.ix, 'KOR')), jpn: numX(g(f, c.ix, 'JPN')),
          chn: numX(g(f, c.ix, 'CHN')), bra: numX(g(f, c.ix, 'BRA')), codex: numX(g(f, c.ix, 'Codex')), fuente: txt(g(f, c.ix, 'Fuente')), fecha_consulta: fechaX(g(f, c.ix, 'Fecha de consulta'))};
        if (['eu', 'usa', 'kor', 'jpn'].some((k) => l[k] != null)) limites.push(l);
      }
    }
    return {formato: 'Matriz GJR', muestras, detecciones, limites};
  }

  /* Formato anterior: una hoja con Fecha de Envío, Análisis, Estado, Pesticida, LMR y CADMIO */
  function leerAnterior(libro) {
    for (const [nombre, filas] of Object.entries(libro)) {
      const cab = buscarCabecera(filas, ['fecha de envio', 'analisis', 'estado']); if (!cab) continue;
      const iEst = cab.ix['estado'], muestras = [], detecciones = [];
      for (let r = cab.r + 1; r < filas.length; r++) {
        const f = filas[r]; if (!f || !llena(f.slice(0, iEst + 1))) continue;
        const id = 'F' + (r + 1), m = filaBase(id, f, cab.ix, tipoX(g(f, cab.ix, 'Análisis')));
        if (!m.codigo_informe && !m.codigo_muestra && m.proveedor === 'Sin dato') continue;
        const pr = txt(g(f, cab.ix, 'Pesticida')), lm = g(f, cab.ix, 'LMR');
        const comps = (pr == null || /^(NC|LRDP)$/i.test(pr)) ? [] : lista(pr).map(compuesto).filter(Boolean);
        const vals = typeof lm === 'number' ? [lm] : lista(lm).map(numX);
        const mk = /observ/.test(norm(cab.ix && (filas[cab.r] || [])[iEst + 1])) ? '' : String(f[iEst + 1] ?? '').toUpperCase();
        m.cadmio = m.analisis === 'Cadmio (MP)' ? numX(g(f, cab.ix, 'CADMIO')) : null;
        m.estado = estadoTxt(f[iEst]);
        m.rech_eu = /\b(EU|UE)\b/.test(mk) ? 'Sí' : 'No'; m.rech_kor = /KOR|COREA/.test(mk) ? 'Sí' : 'No';
        m.rech_jpn = /JPN|JAPON|JAPÓN/.test(mk) ? 'Sí' : 'No'; m.rech_usa = /USA|EEUU/.test(mk) ? 'Sí' : 'No';
        muestras.push(m);
        comps.forEach((c, j) => detecciones.push({id: id + '-' + (j + 1), muestra_id: id, pesticida: c, valor_mg_kg: vals[j] ?? null}));
      }
      return {formato: 'Trazabilidad (formato anterior), hoja ' + nombre, muestras, detecciones, limites: []};
    }
    throw new Error('No se encontró la hoja «Muestras» ni una hoja con las columnas Fecha de Envío, Análisis y Estado.');
  }

  /* wb: libro abierto con SheetJS (cellDates desactivado) */
  function leerExcel(XLSX, wb) {
    const libro = {};
    wb.SheetNames.forEach((n) => { libro[n] = XLSX.utils.sheet_to_json(wb.Sheets[n], {header: 1, raw: true, defval: null, blankrows: true}); });
    const r = Object.keys(libro).some((n) => norm(n) === 'muestras') ? leerMatriz(libro) : leerAnterior(libro);
    if (!r.muestras.length) throw new Error('No se encontraron análisis en el archivo.');
    return r;
  }

  /* ══ 2. TEXTO DEL PDF (extracción de Reynaldo) ══════════════ */
  const WIN = {128: '€', 130: '‚', 131: 'ƒ', 132: '„', 133: '…', 134: '†', 135: '‡', 136: 'ˆ', 137: '‰', 138: 'Š', 139: '‹', 140: 'Œ', 142: 'Ž', 145: '‘', 146: '’', 147: '“', 148: '”', 149: '•', 150: '–', 151: '—', 152: '˜', 153: '™', 154: 'š', 155: '›', 156: 'œ', 158: 'ž', 159: 'Ÿ'};
  const latin = (bytes) => { let s = ''; for (const b of bytes) s += b >= 128 && b < 160 ? (WIN[b] || '') : String.fromCharCode(b); return s; };
  const raw = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray ? bytes.subarray(i, i + 8192) : bytes.slice(i, i + 8192)); return s; };
  async function inflate(bytes) {
    for (const fmt of ['deflate', 'deflate-raw']) {
      try {
        const ds = new DecompressionStream(fmt); const w = ds.writable.getWriter(); w.write(bytes).catch(() => {}); w.close().catch(() => {});
        const chunks = []; const r = ds.readable.getReader(); let tot = 0;
        while (true) { let res; try { res = await r.read(); } catch (e) { break; } if (res.done) break; chunks.push(res.value); tot += res.value.length; }
        if (tot) { const out = new Uint8Array(tot); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; } return out; }
      } catch (e) { /* siguiente formato */ }
    }
    return new Uint8Array(0);
  }
  function objetos(buf) {
    const b = new Uint8Array(buf); const s = raw(b); const objs = {};
    const re = /(\d+)\s+(\d+)\s+obj\b/g; let m;
    while ((m = re.exec(s))) {
      const ini = m.index + m[0].length; let fin = s.indexOf('endobj', ini); if (fin < 0) fin = s.length;
      let dict = s.slice(ini, fin); let stream = null;
      const si = dict.search(/stream\r?\n/);
      if (si >= 0) {
        const off = ini + si + (dict[si + 6] === '\r' ? 8 : 7);
        const lm = dict.slice(0, si).match(/\/Length\s+(\d+)(\s+\d+\s+R)?/);
        let len = lm && !lm[2] ? +lm[1] : s.indexOf('endstream', off) - off;
        if (off + len > b.length || s.slice(off + len, off + len + 20).indexOf('endstream') < 0) len = s.indexOf('endstream', off) - off;
        stream = b.subarray(off, off + len); dict = dict.slice(0, si);
      }
      objs[m[1]] = {dict, stream, num: +m[1], gen: +m[2]};
    }
    objs.__texto = s;
    return objs;
  }
  const ref = (txt, key) => { const m = txt.match(new RegExp('/' + key + '\\s+(\\d+)\\s+\\d+\\s+R')); return m ? m[1] : null; };
  let CIFRADO = null;
  async function datosStream(o) { if (!o || !o.stream) return ''; let d = o.stream; if (CIFRADO && !/\/Type\s*\/XRef/.test(o.dict)) d = await CIFRADO.dec(o.num, o.gen, d); return raw(/FlateDecode/.test(o.dict) ? await inflate(d) : d); }
  function cmapUnicode(txt) {
    const map = {};
    const hex = (h) => { let out = ''; for (let i = 0; i + 4 <= h.length; i += 4) out += String.fromCharCode(parseInt(h.slice(i, i + 4), 16)); return out; };
    txt.replace(/beginbfchar([\s\S]*?)endbfchar/g, (m0, body) => { body.replace(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g, (m, a, u) => { map[parseInt(a, 16)] = hex(u); }); });
    txt.replace(/beginbfrange([\s\S]*?)endbfrange/g, (m0, body) => {
      body.replace(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<([0-9a-fA-F]+)>|\[([^\]]*)\])/g, (m, a, z, x3, u, arr) => {
        const A = parseInt(a, 16), Z = parseInt(z, 16);
        if (u) { const base = parseInt(u, 16); for (let c = A; c <= Z; c++) map[c] = String.fromCharCode(base + c - A); }
        else { const hs = arr.match(/<([0-9a-fA-F]+)>/g) || []; hs.forEach((h, i) => { map[A + i] = hex(h.slice(1, -1)); }); }
      });
    });
    return map;
  }
  async function fuentes(objs, recTxt) {
    let fd = recTxt.match(/\/Font\s*<<([\s\S]*?)>>/); let txt = fd ? fd[1] : null;
    if (!txt) { const r = ref(recTxt, 'Font'); if (r && objs[r]) txt = objs[r].dict; }
    const out = {}; if (!txt) return out;
    for (const m of txt.matchAll(/\/([^\s/<>\[\]]+)\s+(\d+)\s+\d+\s+R/g)) {
      const fo = objs[m[2]]; if (!fo) continue; const f = {cid: /Type0|Identity-H/.test(fo.dict), map: null, first: 0, widths: null};
      const fc = fo.dict.match(/\/FirstChar\s+(\d+)/); if (fc) f.first = +fc[1];
      let wtxt = (fo.dict.match(/\/Widths\s*\[([^\]]*)\]/) || [])[1];
      if (!wtxt) { const wr = ref(fo.dict, 'Widths'); if (wr && objs[wr]) wtxt = (objs[wr].dict.match(/\[([^\]]*)\]/) || [])[1]; }
      if (wtxt) f.widths = wtxt.trim().split(/\s+/).map(Number);
      const tu = ref(fo.dict, 'ToUnicode'); if (tu) f.map = cmapUnicode(await datosStream(objs[tu]));
      out[m[1]] = f;
    }
    return out;
  }
  function lexer(s) {
    const toks = []; let i = 0; const n = s.length;
    while (i < n) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '%') { while (i < n && s[i] !== '\n' && s[i] !== '\r') i++; continue; }
      if (c === '(') {
        let d = 1, j = i + 1, out = [];
        while (j < n && d > 0) {
          const ch = s[j];
          if (ch === '\\') { const e = s[j + 1];
            if (/[0-7]/.test(e)) { let o = e; let k = j + 2; while (k < j + 4 && /[0-7]/.test(s[k])) o += s[k++]; out.push(parseInt(o, 8)); j = k; continue; }
            const mp = {n: 10, r: 13, t: 9, b: 8, f: 12}; if (e === '\r' || e === '\n') { j += 2; continue; }
            out.push(mp[e] !== undefined ? mp[e] : e.charCodeAt(0)); j += 2; continue; }
          if (ch === '(') d++; if (ch === ')') { d--; if (!d) break; }
          out.push(ch.charCodeAt(0)); j++;
        }
        toks.push({t: 'str', v: out}); i = j + 1; continue;
      }
      if (c === '<' && s[i + 1] !== '<') { const j = s.indexOf('>', i); const h = s.slice(i + 1, j).replace(/\s/g, ''); const out = []; for (let k = 0; k < h.length; k += 2) out.push(parseInt((h.slice(k, k + 2) + '0').slice(0, 2), 16)); toks.push({t: 'str', v: out, hex: true}); i = j + 1; continue; }
      if (c === '[' || c === ']') { toks.push({t: c}); i++; continue; }
      if (c === '<' || c === '>') { toks.push({t: 'x'}); i += 2; continue; }
      let j = i; while (j < n && !/[\s()<>\[\]/%]/.test(s[j])) j++; if (j === i) j++;
      const w = s.slice(i, j); toks.push(c === '/' ? {t: 'name', v: s.slice(i + 1, j = (() => { let k = i + 1; while (k < n && !/[\s()<>\[\]/%]/.test(s[k])) k++; return k; })())} : (/^[-+.\d]+$/.test(w) ? {t: 'num', v: +w} : {t: 'op', v: w}));
      i = j;
    }
    return toks;
  }

  // --- Descifrado estándar de PDF (contraseña de usuario vacía): RC4 y AES-128 ---
  function md5(bytes) {
    const K = new Uint32Array(64), S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
    for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296);
    const len = bytes.length, nb = ((len + 8) >> 6) + 1, words = new Uint32Array(nb * 16);
    for (let i = 0; i < len; i++) words[i >> 2] |= bytes[i] << ((i % 4) * 8);
    words[len >> 2] |= 0x80 << ((len % 4) * 8); words[nb * 16 - 2] = (len * 8) >>> 0; words[nb * 16 - 1] = Math.floor(len / 536870912);
    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (let blk = 0; blk < nb; blk++) {
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; } else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; } else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; } else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        const tmp = D; D = C; C = B;
        const x = (A + F + K[i] + words[blk * 16 + g]) >>> 0;
        B = (B + ((x << S[i]) | (x >>> (32 - S[i])))) >>> 0; A = tmp;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    const out = new Uint8Array(16); [a0, b0, c0, d0].forEach((v, i) => { for (let k = 0; k < 4; k++) out[i * 4 + k] = (v >>> (8 * k)) & 255; });
    return out;
  }
  function rc4(key, data) {
    const S = new Uint8Array(256); for (let i = 0; i < 256; i++) S[i] = i;
    for (let i = 0, j = 0; i < 256; i++) { j = (j + S[i] + key[i % key.length]) & 255; [S[i], S[j]] = [S[j], S[i]]; }
    const out = new Uint8Array(data.length);
    for (let k = 0, i = 0, j = 0; k < data.length; k++) { i = (i + 1) & 255; j = (j + S[i]) & 255; [S[i], S[j]] = [S[j], S[i]]; out[k] = data[k] ^ S[(S[i] + S[j]) & 255]; }
    return out;
  }
  async function aes(key, data) {
    data = data.subarray(0, Math.floor(data.length / 16) * 16); if (data.length < 32) return new Uint8Array(0);
    const k = await crypto.subtle.importKey('raw', key, {name: 'AES-CBC'}, false, ['decrypt']);
    try { return new Uint8Array(await crypto.subtle.decrypt({name: 'AES-CBC', iv: data.subarray(0, 16)}, k, data.subarray(16))); } catch (e) { return new Uint8Array(0); }
  }
  const PAD = [0x28, 0xBF, 0x4E, 0x5E, 0x4E, 0x75, 0x8A, 0x41, 0x64, 0x00, 0x4E, 0x56, 0xFF, 0xFA, 0x01, 0x08, 0x2E, 0x2E, 0x00, 0xB6, 0xD0, 0x68, 0x3E, 0x80, 0x2F, 0x0C, 0xA9, 0xFE, 0x64, 0x53, 0x69, 0x7A];
  function cifrado(objs, s) {
    const trs = [...s.matchAll(/\/Encrypt\s+(\d+)\s+\d+\s+R/g)]; if (!trs.length) return null;
    const enc = objs[trs[trs.length - 1][1]]; if (!enc) return null;
    const toks = lexer(enc.dict); const val = (k) => { const i = toks.findIndex((t) => t.t === 'name' && t.v === k); return i >= 0 ? toks[i + 1] : null; };
    const O = val('O'), P = val('P'), R = val('R'), V = val('V'), L = val('Length');
    const idm = s.match(/\/ID\s*\[\s*<([0-9a-fA-F]+)>/); const id = idm ? idm[1].match(/../g).map((h) => parseInt(h, 16)) : [];
    const aesv = /AESV2/.test(enc.dict); const r = R ? R.v : 2; const n = aesv ? 16 : (L && V && V.v > 1 ? L.v / 8 : 5);
    const p = P.v >>> 0; const meta = /EncryptMetadata\s+false/.test(enc.dict);
    let key = md5(Uint8Array.from([...PAD, ...O.v.slice(0, 32), p & 255, (p >> 8) & 255, (p >> 16) & 255, (p >>> 24) & 255, ...id, ...(r >= 4 && meta ? [255, 255, 255, 255] : [])])).slice(0, n);
    if (r >= 3) for (let i = 0; i < 50; i++) key = md5(key).slice(0, n);
    return {aes: aesv, async dec(num, gen, data) {
      const ok = md5(Uint8Array.from([...key, num & 255, (num >> 8) & 255, (num >> 16) & 255, gen & 255, (gen >> 8) & 255, ...(aesv ? [0x73, 0x41, 0x6C, 0x54] : [])])).slice(0, Math.min(n + 5, 16));
      return aesv ? aes(ok, data) : rc4(ok, data);
    }};
  }
  const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
  async function textoPagina(content, fonts, ctx, ctm0, items) {
    const toks = lexer(content); items = items || []; const st = [];
    let ctm = ctm0 || [1, 0, 0, 1, 0, 0], tm = [1, 0, 0, 1, 0, 0], tlm = tm, font = null, size = 10, TL = 0; let ops = [];
    let Tc = 0, Tw = 0;
    const ancho = (code) => { if (font && font.widths) { const w = font.widths[code - font.first]; if (w > 0) return w / 1000; } return 0.5; };
    const decode = (bytes) => {
      let s = '', w = 0;
      if (font && font.cid) { for (let k = 0; k + 1 < bytes.length; k += 2) { const code = bytes[k] * 256 + bytes[k + 1]; s += font.map && font.map[code] !== undefined ? font.map[code] : ''; w += 0.5 * size + Tc; } return {s, w}; }
      for (const by of bytes) { s += font && font.map && font.map[by] !== undefined ? font.map[by] : latin([by]); w += ancho(by) * size + Tc + (by === 32 ? Tw : 0); }
      return {s, w};
    };
    const show = (txt, adv) => {
      const m = mul(tm, ctm); const fs = size * Math.hypot(m[0], m[1]);
      tm = mul([1, 0, 0, 1, adv, 0], tm); const m2 = mul(tm, ctm);
      if (txt) items.push({x: m[4], y: m[5], x2: m2[4], s: txt, fs});
    };
    for (let k = 0; k < toks.length; k++) {
      const t = toks[k];
      if (t.t !== 'op') { ops.push(t); continue; }
      const a = ops; ops = [];
      const nums = a.filter((q) => q.t === 'num').map((q) => q.v);
      switch (t.v) {
        case 'q': st.push(ctm); break; case 'Q': ctm = st.pop() || [1, 0, 0, 1, 0, 0]; break;
        case 'cm': if (nums.length >= 6) ctm = mul(nums.slice(-6), ctm); break;
        case 'BT': tm = tlm = [1, 0, 0, 1, 0, 0]; break;
        case 'Tf': { const nm = a.find((q) => q.t === 'name'); font = nm ? fonts[nm.v] || null : null; size = nums[nums.length - 1] || size; break; }
        case 'TL': TL = nums[0]; break;
        case 'Tm': tm = tlm = nums.slice(-6); break;
        case 'Td': tlm = tm = mul([1, 0, 0, 1, nums[0], nums[1]], tlm); break;
        case 'TD': TL = -nums[1]; tlm = tm = mul([1, 0, 0, 1, nums[0], nums[1]], tlm); break;
        case 'T*': tlm = tm = mul([1, 0, 0, 1, 0, -TL], tlm); break;
        case 'Tc': Tc = nums[0] || 0; break; case 'Tw': Tw = nums[0] || 0; break;
        case 'Tj': { const sTok = a.find((q) => q.t === 'str'); if (sTok) { const d = decode(sTok.v); show(d.s, d.w); } break; }
        case "'": case '"': { tlm = tm = mul([1, 0, 0, 1, 0, -TL], tlm); const sTok = a.find((q) => q.t === 'str'); if (sTok) { const d = decode(sTok.v); show(d.s, d.w); } break; }
        case 'TJ': { let txt = '', adv = 0; for (const q of a) { if (q.t === 'str') { const d = decode(q.v); txt += d.s; adv += d.w; } else if (q.t === 'num') { adv -= q.v / 1000 * size; if (q.v < -180) txt += ' '; } } show(txt, adv); break; }
        case 'Do': {
          const nm = a.find((q) => q.t === 'name'); if (!nm || !ctx || (ctx.depth || 0) > 5) break;
          const xo = ctx.xobj(nm.v); if (!xo || !/\/Subtype\s*\/Form/.test(xo.dict)) break;
          const mm = xo.dict.match(/\/Matrix\s*\[([^\]]*)\]/); const mat = mm ? mm[1].trim().split(/\s+/).map(Number) : [1, 0, 0, 1, 0, 0];
          const sub = await ctx.sub(xo);
          await textoPagina(await datosStream(xo), sub.fonts, sub, mul(mat, ctm), items);
          break;
        }
        default: break;
      }
    }
    return items;
  }
  async function contexto(objs, recTxt, depth) {
    let rec = recTxt; const rr = ref(rec, 'Resources'); if (rr && objs[rr] && !/\/Resources\s*<</.test(rec)) rec = objs[rr].dict;
    const fonts = await fuentes(objs, rec);
    let xtxt = (rec.match(/\/XObject\s*<<([^>]*)>>/) || [])[1];
    if (!xtxt) { const xr = ref(rec, 'XObject'); if (xr && objs[xr]) xtxt = objs[xr].dict; }
    const xmap = {}; if (xtxt) for (const m of xtxt.matchAll(/\/([^\s/<>\[\]]+)\s+(\d+)\s+\d+\s+R/g)) xmap[m[1]] = m[2];
    const ctx = {fonts, depth, xobj: (n) => objs[xmap[n]], sub: async (xo) => { const c = await contexto(objs, xo.dict, depth + 1); if (!Object.keys(c.fonts).length) c.fonts = fonts; return c; }};
    return ctx;
  }
  function lineas(items) {
    const ord = items.filter((i) => i.s.trim()).sort((a, b) => b.y - a.y || a.x - b.x); const ls = [];
    for (const it of ord) { const l = ls.find((q) => Math.abs(q.y - it.y) < Math.max(2, it.fs * 0.35)); if (l) l.items.push(it); else ls.push({y: it.y, items: [it]}); }
    ls.forEach((l) => {
      l.items.sort((a, b) => a.x - b.x);
      const juntos = [];
      for (const it of l.items) {
        const prev = juntos[juntos.length - 1];
        if (prev && it.x - prev.x2 < it.fs * 0.12 && it.x >= prev.x - 0.5) { prev.s += it.s; prev.x2 = Math.max(prev.x2, it.x2); }
        else if (prev && it.x - prev.x2 < it.fs * 0.6 && !/\s$/.test(prev.s) && !/^\s/.test(it.s) && /[A-Za-zÁÉÍÓÚáéíóúñÑ]$/.test(prev.s) && /^[a-záéíóúñ]/.test(it.s) && it.x - prev.x2 < it.fs * 0.2) { prev.s += it.s; prev.x2 = it.x2; }
        else juntos.push({...it});
      }
      juntos.forEach((j) => { j.s = j.s.replace(/\s+/g, ' ').trim(); });
      l.items = juntos.filter((j) => j.s);
      l.texto = l.items.map((i) => i.s).join(' ').trim();
    });
    return ls.sort((a, b) => b.y - a.y);
  }
  async function leerPdf(buf) {
    const objs = objetos(buf); CIFRADO = cifrado(objs, objs.__texto); delete objs.__texto;
    const paginas = Object.entries(objs).filter(([id, o]) => /\/Type\s*\/Page\b(?!s)/.test(o.dict)).map(([id, o]) => ({id, o}));
    const pagesRoot = Object.values(objs).find((o) => /\/Type\s*\/Pages\b/.test(o.dict) && !/\/Parent\b/.test(o.dict));
    let orden = paginas;
    if (pagesRoot) {
      const lista = []; const visitar = (d) => { const kids = (d.match(/\/Kids\s*\[([^\]]*)\]/) || [])[1] || ''; for (const m of kids.matchAll(/(\d+)\s+\d+\s+R/g)) { const o = objs[m[1]]; if (!o) continue; if (/\/Type\s*\/Pages\b/.test(o.dict)) visitar(o.dict); else lista.push({id: m[1], o}); } };
      visitar(pagesRoot.dict); if (lista.length) orden = lista;
    }
    const out = [];
    for (const p of orden.slice(0, 12)) {
      let rec = p.o.dict;
      if (!/\/Resources/.test(rec)) { const par = ref(p.o.dict, 'Parent'); if (par && objs[par]) rec = objs[par].dict; }
      const ctx = await contexto(objs, rec, 0);
      let ids = []; const arr = p.o.dict.match(/\/Contents\s*\[([^\]]*)\]/);
      if (arr) ids = [...arr[1].matchAll(/(\d+)\s+\d+\s+R/g)].map((m) => m[1]); else { const c = ref(p.o.dict, 'Contents'); if (c) ids = [c]; }
      let content = ''; for (const id of ids) content += (await datosStream(objs[id])) + '\n';
      out.push(lineas(await textoPagina(content, ctx.fonts, ctx)));
    }
    return out;
  }

  /* Mismo texto, sacado con pdf.js: segunda opinión cuando la primera lectura queda incompleta */
  async function leerConPdfJs(lib, buf) {
    const pdf = await lib.getDocument({data: new Uint8Array(buf.slice(0)), isEvalSupported: false}).promise, out = [];
    for (let n = 1; n <= Math.min(pdf.numPages, 12); n++) {
      const tc = await (await pdf.getPage(n)).getTextContent();
      out.push(lineas(tc.items.filter((i) => i.str).map((i) => ({x: i.transform[4], y: i.transform[5], x2: i.transform[4] + i.width, s: i.str, fs: Math.hypot(i.transform[2], i.transform[3]) || i.height || 8}))));
    }
    return out;
  }

  /* ══ 3. INTERPRETACIÓN DEL CERTIFICADO ══════════════════════ */
  const num = (v) => { if (v == null) return null; const t = String(v).trim(); if (/^<|N\/L|^-$/i.test(t)) return null; const m = t.replace(/\s/g, '').replace(',', '.').match(/^(\d*\.?\d+)/); return m ? +m[1] : null; };
  const esNum = (t) => /^(<\s*)?\d+([.,]\d+)?$|^N\/L$|^<\s*\d/.test(String(t).trim());
  const UNIDAD = /^mg\s*\/\s*kg(\s*(ps|pf|p\.?s\.?|p\.?f\.?))?$/i;
  const fecha = (t) => { const m = (t || '').match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/); return m ? `${m[3]}-${p2(m[2])}-${p2(m[1])}` : null; };
  const titulo = (t) => t ? t.toLowerCase().replace(/(^|[\s/-])([a-záéíóúñ])/g, (m, p, c) => p + c.toUpperCase()) : null;
  const MERC = {EU: 'eu', UE: 'eu', USA: 'usa', US: 'usa', KOR: 'kor', KR: 'kor', JPN: 'jpn', JP: 'jpn', CHN: 'chn', CN: 'chn', BRA: 'bra', BR: 'bra', CODEX: 'codex', CX: 'codex'};
  const LIMPIO = /no\s+(se\s+)?(han?\s+)?(detect|encontr|hall)\w*|ning[uú]n\s+(residuo|plaguicida|pesticida)|sin\s+(residuos|detecciones)|no\s+residues|none\s+detected|not\s+detected/i;
  const FIN_TABLA = /^(observaci|notas?\b|conclusi|comentari|declaraci|los resultados|este informe|fin del? |firma|autoriza|responsable|leyenda|abreviatur|l[ií]mite de cuantificaci|compuestos? (analizad|investigad)|lista de|alcance)/i;

  /* «0.063 mg/kg» en una sola celda se separa en valor y unidad */
  const celdas = (l) => l.items.flatMap((x) => {
    const m = x.s.trim().match(/^((?:<\s*)?\d+(?:[.,]\d+)?)\s*(mg\s*\/\s*kg.*)$/i);
    return m ? [{...x, s: m[1]}, {...x, s: m[2].trim(), x: x.x + 0.1}] : [x];
  });

  function leerMetal(pags, re) {
    let visto = null;
    for (const pg of pags) {
      const cab = pg.find((l) => l.items.some((x) => /^Resultados?$/i.test(x.s.trim())));
      const xRes = cab ? cab.items.find((x) => /^Resultados?$/i.test(x.s.trim())).x : null;
      for (let n = 0; n < pg.length; n++) {
        const l = pg[n], it = celdas(l), i = it.findIndex((x) => re.test(x.s.trim())); if (i < 0) continue;
        /* el valor puede haber quedado en una línea vecina, a otra altura */
        const cerca = [l, pg[n - 1], pg[n + 1]].filter(Boolean).filter((q) => q === l || Math.abs(q.y - l.y) < 1.4 * (it[i].fs || 8));
        const todo = cerca.flatMap((q) => q === l ? it.slice(i + 1) : celdas(q)).filter((x) => x.x > it[i].x);
        if (!todo.some((x) => UNIDAD.test(x.s.trim()))) continue;
        const nums = todo.filter((x) => esNum(x.s) && !/^N\/L$/i.test(x.s.trim())); if (!nums.length) { visto = visto || {v: null, loq: false, crudo: l.texto}; continue; }
        const e = xRes == null ? nums[0] : nums.reduce((a, b) => Math.abs(b.x - xRes) < Math.abs(a.x - xRes) ? b : a);
        return {v: num(e.s), loq: /^</.test(e.s.trim()), crudo: l.texto};
      }
    }
    return visto;
  }

  /* Cabecera de la tabla de residuos. Según el PDF, varios títulos pueden llegar pegados
     («MRL USA MRL KOR MRL JPN»): se separan y cada uno conserva su posición. */
  const TITULO = () => /(?:MRL|LMR)\s+\(?([A-Z]{2,5})\)?|\b(CODEX|CX)\b/g;
  const esCab = (l) => (l.items.some((x) => /^Resultados?$/i.test(x.s.trim())) && l.items.some((x) => /^(MRL|LMR)\b/i.test(x.s.trim())))
    || (/\bResultados?\b/i.test(l.texto) && (l.texto.toUpperCase().match(TITULO()) || []).length >= 3);
  function columnas(pg, i) {
    const cols = [];
    pg.slice(Math.max(0, i - 1), i + 2).forEach((l) => l.items.forEach((it) => {
      const t = it.s.toUpperCase();
      if (l !== pg[i] && t.replace(TITULO(), '').replace(/[\s|()]/g, '')) return;   // en las líneas vecinas, solo celdas que son títulos
      const re = TITULO(); let m;
      while ((m = re.exec(t))) {
        const x = it.x + ((it.x2 || it.x) - it.x) * (m.index / t.length), k = MERC[m[1] || m[2]] || null;
        if (!cols.some((c) => Math.abs(c.x - x) < 8 || (k && c.k === k))) cols.push({k, x});
      }
    }));
    return cols.sort((p, q) => p.x - q.x);
  }
  function filaResiduo(l, cols) {
    const it = celdas(l), iu = it.findIndex((x) => UNIDAD.test(x.s.trim())); if (iu < 0) return null;
    const iN = it.findIndex((x) => esNum(x.s)), fin = Math.min(iu, iN < 0 ? iu : iN);
    const nombre = it.slice(0, fin).map((x) => x.s).join(' ').replace(/^(LC|GC)[-/]?MS-?MS\s*/i, '').replace(/\s+Q$/, '').trim();
    const vals = it.slice(fin).filter((x) => !UNIDAD.test(x.s.trim()) && esNum(x.s));
    if (!/[A-Za-zÁÉÍÓÚáéíóúñÑ]{3}/.test(nombre) || !vals.length) return null;
    const d = {pesticida: nombre, valor_mg_kg: num(vals[0].s)}, lims = vals.slice(1);
    if (cols.length) lims.forEach((v, q) => {
      const c = lims.length === cols.length ? cols[q] : cols.reduce((a, b) => Math.abs(b.x - v.x) < Math.abs(a.x - v.x) ? b : a, cols[0]);
      if (c && c.k && d['mrl_' + c.k] == null) { const n = num(v.s); if (n != null) d['mrl_' + c.k] = n; }
    });
    return {d, x: it[0].x, fs: it[0].fs || 8, y: l.y};
  }
  const abierto = (n) => /-$/.test(n) || (n.includes('(') && !n.includes(')'));

  function leerResiduos(pags) {
    const dets = []; let cols = null, ult = null, vacias = 0, tabla = false;
    pags.forEach((pg) => {
      vacias = 0; if (ult) ult.y = Infinity;                       // la tabla puede seguir en la página siguiente
      for (let i = 0; i < pg.length; i++) {
        const l = pg[i];
        if (esCab(l)) { cols = columnas(pg, i); tabla = true; ult = null; vacias = 0; continue; }
        if (!cols) continue;
        const f = filaResiduo(l, cols);
        if (f) { if (f.d.valor_mg_kg != null) dets.push(f.d); ult = f; vacias = 0; continue; }
        /* nombre que ocupa dos líneas: «Lambda-cihalotrina (incl. gamma-» + «cihalotrina)» */
        if (ult && abierto(ult.d.pesticida) && ult.y - l.y < 2.6 * ult.fs && l.items[0].x < ult.x + 60 && !l.items.some((x) => esNum(x.s))) {
          ult.d.pesticida += (/-$/.test(ult.d.pesticida) ? '' : ' ') + l.items[0].s.trim(); continue;
        }
        if (!ult) continue;
        if (FIN_TABLA.test(l.texto)) { cols = null; ult = null; continue; }
        if (++vacias > 8) { cols = null; ult = null; }
      }
    });
    return {dets, tabla};
  }
  /* Certificados sin cabecera de límites por país (AGQ): filas «compuesto · valor · mg/kg» con valor cuantificado */
  function leerFilasSueltas(pags) {
    const dets = [], no = /^(loq|lod|l[ií]mite|resultado|incert|cadmio|plomo|mercurio|ars[eé]nico|humedad|peso|par[aá]metro|total)/i;
    pags.flat().forEach((l) => { const f = filaResiduo(l, []); if (f && f.d.valor_mg_kg != null && !no.test(f.d.pesticida) && f.d.pesticida.length < 60) dets.push(f.d); });
    return dets;
  }

  function interpretar(pags, nombre) {
    const todas = pags.flat(), todo = todas.map((l) => l.texto).join('\n');
    if (!todas.length) throw new Error(`No se pudo leer el texto de «${nombre}» (¿es un PDF escaneado?).`);
    if (/Reporte de trazas/i.test(pags[0] ? pags[0].map((l) => l.texto).join(' ') : '')) throw new Error(`«${nombre}» es un reporte de trazas, no el certificado de análisis.`);
    const campo = (re) => {
      for (const l of todas) { const it = l.items; for (let i = 0; i < it.length; i++) {
        const t = it[i].s.trim(), lim = t.replace(/\s*:\s*$/, '');
        if (re.test(lim)) {
          const pegado = t.match(/:\s*(.+)$/); if (pegado && pegado[1].trim() && !re.test(t)) return pegado[1].trim();
          let j = i + 1; if (it[j] && it[j].s.trim() === ':') j++;
          return it[j] ? it[j].s.trim().replace(/^:\s*/, '') : null;
        } } }
      return null;
    };
    const agq = /AGQ/i.test(todo) && /INFORME DE ENSAYO|N[ºo°] de Referencia/i.test(todo);
    const lab = agq ? 'AGQ' : /Normec|Groen/i.test(todo) ? 'GROEN' : 'Sin dato';
    const desc = agq ? campo(/^Descripci[óo]n(\(\^\))?$/i) : null;
    const mues = (todo.match(/MUESTREADOR\s*:\s*([A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑa-záéíóúñ .]+)/) || [])[1];
    let codigo = agq ? campo(/^N[ºo°] de Referencia$/i) : campo(/^C[óo]digo de informe$/i), revision = null;
    if (!codigo) throw new Error(`No se encontró el código de informe en «${nombre}». ¿Es un certificado de Normec Groen o de AGQ?`);
    const rv = codigo.match(/^(\S+)\s+revisi[óo]n\s+de\s+(\S+)/i); if (rv) { codigo = rv[1]; revision = rv[2]; }
    const prod = agq ? (/mango/i.test(desc || '') ? 'Mango' : 'Palta') : campo(/^Producto$/i);
    const zona = desc && desc.includes('/') ? titulo(desc.split('/').pop().trim()) : null;
    const inf = {archivo: nombre, laboratorio: lab, codigo_informe: codigo,
      codigo_muestra: agq ? campo(/^An[áa]lisis$/i) : campo(/^C[óo]digo (de )?muestra$/i),
      cod_traza: campo(/^C[óo]digo de trazabilidad$/i), producto: prod, variedad: campo(/^Variedad$/i),
      fecha_muestreo: fecha(campo(/^Fecha (de )?muestreo\*?$/i)),
      fecha_informe: fecha(agq ? (todo.match(/FECHA EMISI[ÓO]N\s*:\s*(\d{1,2}\/\d{1,2}\/\d{4})/i) || [])[1] : campo(/^Fecha de informe$/i)),
      zona_fundo: zona, muestreador: mues ? titulo(mues.trim()) : null, cadmio: null, detecciones: []};
    if (revision) inf.revision_de = revision;

    const cd = leerMetal(pags, /^Cadmio\b|^Cadmium\b|^Cd$/i);
    const residuos = leerResiduos(pags);
    const metales = !residuos.tabla && (!!cd || /metales\s*pesados|heavy\s*metals|ICP-?MS/i.test(todo));
    if (/suelo|soil/i.test((prod || '') + ' ' + (desc || ''))) inf.tipo = 'Suelos';
    else inf.tipo = metales ? 'Cadmio (MP)' : 'LMR (pesticidas)';
    if (metales) {
      if (cd && cd.v != null) { inf.cadmio = cd.v; inf.lectura = 'valor'; }
      else if (cd && cd.loq) { inf.cadmio_menor_loq = true; inf.lectura = 'loq'; }
      else inf.lectura = 'sin_valor';
      const pb = leerMetal(pags, /^Plomo\b/i); if (pb && pb.v != null) inf.plomo = pb.v;
      const hg = leerMetal(pags, /^Mercurio\b/i); if (hg && hg.v != null) inf.mercurio = hg.v;
      return inf;
    }
    inf.detecciones = residuos.dets;
    if (residuos.dets.length) inf.lectura = 'tabla';
    else {
      const sueltas = leerFilasSueltas(pags);
      if (sueltas.length && sueltas.length <= 40) { inf.detecciones = sueltas; inf.lectura = 'filas'; }
      else inf.lectura = LIMPIO.test(todo) ? 'sin_residuos' : 'sin_tabla';
    }
    return inf;
  }
  const completa = (i) => !!i && /^(valor|loq|tabla|filas|sin_residuos)$/.test(i.lectura || '');
  const texto = (pags) => pags.map((pg, n) => `--- página ${n + 1} ---\n` + pg.map((l) => l.items.map((i) => i.s).join(' | ')).join('\n')).join('\n').slice(0, 24000);

  /* pdfjs: función que devuelve la librería pdf.js (solo se pide si hace falta) */
  async function leerInforme(buf, nombre, pdfjs) {
    let a = null, b = null, tA = '', tB = '', err = null;
    try { const p = await leerPdf(buf.slice(0)); tA = texto(p); a = interpretar(p, nombre); } catch (e) { err = e; }
    if (/reporte de trazas/i.test((err && err.message) || '')) throw err;
    if (!completa(a) && pdfjs) {
      try { const p = await leerConPdfJs(await pdfjs(), buf); tB = texto(p); b = interpretar(p, nombre); } catch (e) { if (!a) err = e; }
    }
    const inf = completa(a) || !b ? a : b;
    if (!inf) throw err || new Error(`No se pudo leer «${nombre}».`);
    return {informe: inf, texto: inf === b ? tB : tA};
  }

  W.TrazaLectores = {leerExcel, leerInforme, interpretar, leerPdf, lineas, completa};
})(typeof window !== 'undefined' ? window : globalThis);
