/* ══════════════════════════════════════════════════════════════
   lector_planta.js · El Excel que envía cada planta (GJR)
   Lo usan Liquidaciones, que paga con él, y Costeo operativo:
       <script src="lector_planta.js?v=1"></script>

   1. leerReportePlanta(libro) dice de qué planta es y da sus lotes,
      con los kilos por calibre. No guarda nada.
   2. El archivo se sube una sola vez, en Costeo operativo. Allí se lee
      con esta misma pieza y sus lotes quedan en gjr_kv, en la clave
      «gjr_reporte_planta». Liquidaciones los toma de ahí: son los mismos,
      con los mismos kilos, que si se le subiera el archivo.
   ══════════════════════════════════════════════════════════════ */
(function (W) {
  'use strict';

  /* ══ 1. LECTURA ═════════════════════════════════════════════ */
  const fmtKg = n => Number(n||0).toLocaleString('es-PE', {minimumFractionDigits:2, maximumFractionDigits:2});

  // Cada planta manda su Excel con su formato. Se reconoce por las hojas y columnas que trae,
  // no por el nombre del archivo, y los tres acaban en la misma lista de lotes:
  //   TyT                 REPORTE DE PRODUCCION + CAJAS EMPACADAS   lote = OPR
  //   Safresco            Balance + Producción CJ                   lote = FUC (desde dic. de 2026)
  //   Safresco, anterior  BD Reporte, con las cajas por calibre en columnas fijas
  // «evaluacion_productores.html» lleva una copia de los lectores de TyT y del BD Reporte.
  function leerReportePlanta(wb) {
    window.__sinColumnaDescarte = false;
    const nombres = wb.SheetNames.map(cabNorm);
    const esTyT = nombres.some(n => n.includes('cajasempacadas') || n.includes('reportedeproduccion'));
    const listo = (planta, lotes, sueltos) => ({ planta: planta, lotes: lotes.map(revisarLote), sueltos: sueltos || [], sinDescarte: window.__sinColumnaDescarte });

    let lotes = esTyT ? parsearReportePlantaNueva(wb) : [];
    if (lotes.length) return listo('TyT', lotes);

    const hojas = wb.SheetNames.map(n => XLSX.utils.sheet_to_json(wb.Sheets[n], {header:1, defval:''}));
    const bd = nombres.findIndex(n => n.includes('bdreporte'));
    if (bd >= 0 && (lotes = parsearBDReporte(hojas[bd])).length) return listo('Safresco', lotes);

    const saf = parsearSafresco(hojas);
    if (saf.lotes.length) return listo('Safresco', saf.lotes, saf.sueltos);

    if (!saf.balance) {
      // BD Reporte con otro nombre de hoja: la que diga «reporte» o «bd» y, si no, la que tenga más filas
      const otra = nombres.findIndex(n => n.includes('reporte') || n.includes('bd'));
      lotes = parsearBDReporte(otra >= 0 ? hojas[otra] : hojas.reduce((a, h) => h.length > a.length ? h : a, hojas[0]));
      if (lotes.length) return listo('Safresco', lotes);
      // TyT con las hojas renombradas
      window.__sinColumnaDescarte = false;
      if (!esTyT && (lotes = parsearReportePlantaNueva(wb)).length) return listo('TyT', lotes);
    }
    return { planta: '', lotes: [], sueltos: [], falta: saf.falta || (esTyT
      ? 'Es el reporte de TyT, pero no se leyó ningún lote: REPORTE DE PRODUCCION tiene que traer las columnas OPR y Productor, y CAJAS EMPACADAS, Calibre y Peso.'
      : 'No reconozco este Excel. El de Safresco trae las hojas Balance y Producción CJ; el de TyT, REPORTE DE PRODUCCION y CAJAS EMPACADAS.') };
  }

  // Cabecera sin tildes, espacios ni signos. El «%» se conserva: «% SOBREPESO» no es «SOBREPESO KG»
  function cabNorm(v) {
    return String(v == null ? '' : v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9%]/g,'');
  }
  // Un número puede llegar como texto: con coma decimal, con separador de miles o con «S/» delante
  function numeroDeCelda(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    let t = String(v == null ? '' : v).replace(/S\/\.?/gi, '').replace(/[^0-9.,-]/g, '');
    if (t.indexOf(',') >= 0) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
    const n = parseFloat(t);
    return isFinite(n) ? n : 0;
  }
  function fechaDeCelda(v) {
    if (v === '' || v == null) return null;
    if (typeof v === 'number') return new Date(Math.round((v - 25569) * 86400) * 1000);
    const p = String(v).trim().split(/[ T]/)[0].split(/[\/\-.]/).map(Number);
    if (p.length !== 3 || p.some(isNaN)) return null;
    if (p[0] > 999) return new Date(Date.UTC(p[0], p[1]-1, p[2]));
    return new Date(Date.UTC(p[2] < 100 ? 2000 + p[2] : p[2], p[1]-1, p[0]));
  }
  function fechaTexto(d) {
    return d ? String(d.getUTCDate()).padStart(2,'0') + '/' + String(d.getUTCMonth()+1).padStart(2,'0') + '/' + d.getUTCFullYear() : '';
  }
  // Semana del calendario (de lunes a domingo): la misma numeración para las dos plantas
  function semanaCalendario(d) {
    if (!d) return '';
    const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
    return String(Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7));
  }
  const sumaKg = o => Object.keys(o || {}).reduce((s, k) => s + (o[k] || 0), 0);

  // Los totales del lote y sus calibres salen de hojas distintas. Si no coinciden, o si lo que entró no es la suma
  // de sus partes, se pagarían kilos de más o de menos sin que nadie lo note: el lote queda marcado para revisarlo.
  function revisarLote(l) {
    const cal = sumaKg(l.cat1) + sumaKg(l.cat2), exp = (l.kgExportableCat1 || 0) + (l.kgExportableCat2 || 0);
    l.avisos = [];
    if (Math.abs(cal - exp) > 1) l.avisos.push(cal
      ? 'Los calibres suman ' + fmtKg(cal) + ' kg y el exportable del reporte es ' + fmtKg(exp) + ' kg.'
      : 'El reporte da ' + fmtKg(exp) + ' kg exportables, pero no trae sus cajas por calibre.');
    const reparto = ['sobrepeso', 'kgMercadoNacional', 'contramuestra', 'deshidratado', 'merma'].reduce((s, k) => s + (l[k] || 0), exp);
    if (Math.abs(l.kgIngresados - reparto) > 1) l.avisos.push('Ingresaron ' + fmtKg(l.kgIngresados) + ' kg, y exportable, sobrepeso y descarte suman ' + fmtKg(reparto) + ' kg.');
    return l;
  }

  // ─── LECTOR DE SAFRESCO (Balance: una fila por FUC · Producción CJ: una fila por pallet, calibre y FUC) ───
  function parsearSafresco(hojas) {
    const pos = (cab, re) => cab.findIndex(c => re.test(c));
    const FUC = /^fucs?$/, INGRESO = /^(kg|peso)(de)?ingres(o|ados?)$/, CAT1 = /^total(exp|exportable)?(kg)?cat1/, TOTAL = /^total(exp|exportable)(kg)?$/, CALIBRE = /^calibres?$/;
    const buscar = es => {
      for (const filas of hojas) for (let i = 0; i < Math.min(25, filas.length); i++) {
        const cab = filas[i].map(cabNorm);
        if (pos(cab, FUC) >= 0 && es(cab)) return { cab: cab, filas: filas.slice(i + 1) };
      }
      return null;
    };
    // En Balance los totales van justo detrás de los kilos ingresados; en el BD Reporte, treinta columnas más allá
    const B = buscar(cab => { const k = pos(cab, INGRESO), t = Math.max(pos(cab, CAT1), pos(cab, TOTAL)); return k >= 0 && t > k && t - k < 10 && pos(cab, /^productor$/) >= 0; });
    const C = buscar(cab => pos(cab, CALIBRE) >= 0);
    if (!B || !C) return { lotes: [], sueltos: [], balance: !!B, falta: B
      ? 'Es el reporte de Safresco, pero le falta la hoja de cajas por calibre (Producción CJ, con FUCS, CALIBRE y KG. EXPORTADOS).'
      : C ? 'Parece el reporte de Safresco, pero le falta la hoja con los kilos de cada FUC (Balance, con FUC, PRODUCTOR y KG INGRESADOS).' : '' };

    // En kilos, «5,572» son cinco mil quinientos setenta y dos
    const num = v => numeroDeCelda(typeof v === 'string' ? v.replace(/,(?=\d{3}(\D|$))/g, '') : v);
    const lee = (T, campos) => {   // cada fila, como objeto con los campos pedidos
      const ix = {}; Object.keys(campos).forEach(k => { ix[k] = pos(T.cab, campos[k]); });
      return T.filas.map(f => { const o = {}; Object.keys(ix).forEach(k => { o[k] = ix[k] >= 0 ? f[ix[k]] : ''; }); return o; });
    };

    const kg = {};
    lee(C, { fuc:FUC, cal:CALIBRE, cat:/^categoria$/, cajas:/^(n|nro)?cajas$/, tipo:/^(tipode(caja|envase)|presentacion)/, kg:/^(kg|peso)(exportad[oa]s?|exportables?|neto|pt)$/ }).forEach(f => {
      const fuc = String(f.fuc).trim();
      let cal = String(f.cal).trim().toUpperCase();
      if (cal === 'S') cal = '32';   // como en el BD Reporte
      const deCaja = String(f.tipo).match(/(\d+(?:[.,]\d+)?)\s*KG/i);
      const k = num(f.kg) || num(f.cajas) * (deCaja ? num(deCaja[1]) : 0);
      if (!fuc || !cal || !k) return;
      const l = kg[fuc] = kg[fuc] || { cat1:{}, cat2:{} }, cat = /2|II/i.test(String(f.cat)) ? 'cat2' : 'cat1';
      l[cat][cal] = (l[cat][cal] || 0) + k;
    });

    const lotes = [], vistos = {};
    if (pos(B.cab, /^(kg)?(ml|mermalibre|descarte|mercadonacional)(kg)?$/) < 0) window.__sinColumnaDescarte = true;
    lee(B, { fuc:FUC, productor:/^productor$/, ingreso:INGRESO, semana:/^semana/, fIng:/^fecha(de)?ingreso$/, fPro:/^fecha(de)?proceso$/,
             guia:/^(n|nro)?guia/, lote:/^lote/, jabas:/^(n|nro)?jabas/, c1:CAT1, c2:/^total(exp|exportable)?(kg)?cat2/, exp:TOTAL,
             ml:/^(kg)?(ml|mermalibre|descarte|mercadonacional)(kg)?$/, sobre:/^(kg)?sobrepeso(kg)?$/ }).forEach(f => {
      const fuc = String(f.fuc).trim(), productor = String(f.productor).trim();
      if (!fuc || !productor || vistos[fuc]) return;
      vistos[fuc] = 1;
      const c = kg[fuc] || { cat1:{}, cat2:{} }, fIng = fechaDeCelda(f.fIng), fPro = fechaDeCelda(f.fPro);
      const c2 = num(f.c2), c1 = num(f.c1) || Math.max(0, num(f.exp) - c2), dePlanta = String(f.semana).trim();
      lotes.push({
        // La planta escribe la semana a mano (la del 28/12/2026 vino como «1»): vale la del calendario, por fecha de proceso
        semana:            semanaCalendario(fPro || fIng) || dePlanta,
        semanaPlanta:      dePlanta,
        fuc:               fuc,
        fecha:             fechaTexto(fIng),
        guia:              String(f.guia).trim(),
        productor:         productor,
        lote:              String(f.lote).trim(),
        jabas:             num(f.jabas),
        kgIngresados:      num(f.ingreso),
        fechaProceso:      fechaTexto(fPro),
        sobrepeso:         num(f.sobre),
        kgExportableCat1:  c1,
        kgExportableCat2:  c2,
        kgExportableTotal: c1 + c2,
        kgMercadoNacional: num(f.ml),
        contramuestra:     0,   // Safresco no la separa
        deshidratado:      0,
        cat1:              c.cat1,
        cat2:              c.cat2,
      });
    });
    return { lotes: lotes, balance: true, sueltos: Object.keys(kg).filter(k => !vistos[k]) };
  }

  // ─── LECTOR DE TyT (lote = OPR, kilos directos) ───
  // Devuelve exactamente la misma estructura que parsearBDReporte, para que
  // el resto del módulo funcione sin distinguir de qué planta viene el archivo.
  function parsearReportePlantaNueva(wb) {
    const _n = s => String(s||'').toLowerCase().normalize('NFD')
                    .replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');

    /* Primero por nombre. Si no aparece, se busca la hoja que tenga las
       columnas propias de cada reporte: así funciona aunque renombren la hoja. */
    const tieneCols = (hoja, obligatorias) => {
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[hoja], {header:1, defval:''});
      for (let i = 0; i < Math.min(25, rows.length); i++){
        const cab = rows[i].map(c => _n(c));
        if (obligatorias.every(k => cab.some(c => c === _n(k) || c.includes(_n(k))))) return true;
      }
      return false;
    };
    const hojaProd  = wb.SheetNames.find(n => _n(n).includes('reportedeproduccion'))
                   || wb.SheetNames.find(n => tieneCols(n, ['OPR', 'Productor']));
    const hojaCajas = wb.SheetNames.find(n => _n(n).includes('cajasempacadas'))
                   || wb.SheetNames.find(n => n !== hojaProd && tieneCols(n, ['Calibre', 'Peso']));
    if (!hojaProd || !hojaCajas) return [];

    // Localiza la fila de cabecera buscando columnas obligatorias
    const leer = (hoja, obligatorias) => {
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[hoja], {header:1, defval:''});
      for (let i = 0; i < Math.min(25, rows.length); i++) {
        const cab = rows[i].map(c => _n(c));
        if (obligatorias.every(k => cab.some(c => c === _n(k)))) {
          return {cab: rows[i].map(c => String(c||'').trim()), filas: rows.slice(i+1)};
        }
      }
      return {cab: [], filas: []};
    };

    const col = (cab, ...nombres) => {
      for (const n of nombres) {
        const i = cab.findIndex(c => _n(c) === _n(n));
        if (i >= 0) return i;
      }
      for (const n of nombres) {
        const i = cab.findIndex(c => _n(c).includes(_n(n)));
        if (i >= 0) return i;
      }
      return -1;
    };

    const aFecha = v => {
      if (v === '' || v == null) return null;
      if (typeof v === 'number') return new Date(Math.round((v - 25569) * 86400 * 1000));
      if (v instanceof Date) return new Date(Date.UTC(v.getFullYear(), v.getMonth(), v.getDate()));
      const p = String(v).trim().split(/[\/\-]/);
      if (p.length === 3) {
        if (p[0].length === 4) return new Date(Date.UTC(+p[0], +p[1]-1, +p[2]));
        const y = p[2].length === 2 ? '20'+p[2] : p[2];
        return new Date(Date.UTC(+y, +p[1]-1, +p[0]));
      }
      const d = new Date(String(v));
      return isNaN(d.getTime()) ? null : d;
    };
    const fmtF = d => d ? String(d.getUTCDate()).padStart(2,'0') + '/' +
          String(d.getUTCMonth()+1).padStart(2,'0') + '/' + d.getUTCFullYear() : '';
    const semanaISO = d => {
      if (!d) return '';
      const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
      t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
      const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
      return String(Math.ceil((((t - y0) / 86400000) + 1) / 7));
    };

    // Kilos por lote y calibre desde CAJAS EMPACADAS
    const C = leer(hojaCajas, ['Calibre']);
    const cLote = col(C.cab, 'Lote/Opr', 'Lote', 'Opr');
    const cCal  = col(C.cab, 'Calibre');
    const cPeso = col(C.cab, 'Peso PT', 'Peso Neto', 'Peso');
    const cCat  = col(C.cab, 'Categoria', 'Categoría');
    const kgPorLote = {};
    if (cLote >= 0 && cCal >= 0 && cPeso >= 0) {
      C.filas.forEach(f => {
        const lote = String(f[cLote]||'').trim();
        const cal  = String(f[cCal]||'').trim();
        const kg   = Number(f[cPeso]) || 0;
        if (!lote || !cal || !kg) return;
        const cat = cCat >= 0 ? _n(f[cCat]) : 'cat1';
        const destino = cat.includes('cat2') || cat.includes('categoria2') ? 'cat2' : 'cat1';
        kgPorLote[lote] = kgPorLote[lote] || {cat1:{}, cat2:{}};
        kgPorLote[lote][destino][cal] = (kgPorLote[lote][destino][cal] || 0) + kg;
      });
    }

    // Cabecera de cada lote desde REPORTE DE PRODUCCION
    const P = leer(hojaProd, ['OPR', 'Productor']);
    if (!P.cab.length) return [];
    const iOpr   = col(P.cab, 'OPR');
    const iProd  = col(P.cab, 'Productor');
    const iFecha = col(P.cab, 'Fecha Ingreso');
    const iFecPr = col(P.cab, 'Fecha Proceso');
    const iGuia  = col(P.cab, 'Guía', 'Guia');
    const iLote  = col(P.cab, 'Lote de Campo', 'Lote Campo');
    const iJabas = col(P.cab, 'Jabas Ingreso', 'Jabas');
    const iKgIng = col(P.cab, 'Peso Ingreso');
    const iCat1  = col(P.cab, 'CAT 1', 'CAT1');
    const iCat2  = col(P.cab, 'CAT 2', 'CAT2');
    const iSobre = col(P.cab, 'Sobre Peso', 'Sobrepeso');
    // El descarte llega con nombres distintos según quién arme el reporte:
    // Mercado Nacional, Descarte, Merma... Si solo se busca uno y ese día
    // la cabecera viene con otro, la columna no se encuentra y el descarte
    // desaparece de la liquidación sin avisar. Por eso se aceptan varios.
    const iMN    = col(P.cab, 'Mercado Nacional', 'Mercado Nac', 'Descarte',
                              'Merma Libre', 'Merma', 'Nacional', 'MN');
    if (iMN < 0) window.__sinColumnaDescarte = true;
    const iCM    = col(P.cab, 'Contra Muestra', 'Contramuestra');
    const iDH    = col(P.cab, 'Peso Deshidrt', 'Deshidratado', 'Deshidrt');
    const iMer   = col(P.cab, 'Destrios Merma', 'Destrios');   // solo para comprobar que el lote cuadra

    const lotes = [];
    P.filas.forEach(f => {
      const opr = String(f[iOpr]||'').trim();
      const productor = String(f[iProd]||'').trim();
      if (!opr || !productor) return;

      const fIng = aFecha(f[iFecha]);
      const fPro = iFecPr >= 0 ? aFecha(f[iFecPr]) : null;
      const kg = kgPorLote[opr] || {cat1:{}, cat2:{}};
      const sumar = o => Object.keys(o).reduce((s,k) => s + o[k], 0);
      const cat1 = kg.cat1, cat2 = kg.cat2;
      const kgC1 = iCat1 >= 0 ? (Number(f[iCat1]) || 0) : sumar(cat1);
      const kgC2 = iCat2 >= 0 ? (Number(f[iCat2]) || 0) : sumar(cat2);

      lotes.push({
        semana:            semanaISO(fIng),
        fuc:               opr,
        fecha:             fmtF(fIng),
        guia:              iGuia >= 0 ? String(f[iGuia]||'').trim() : '',
        productor:         productor,
        lote:              iLote >= 0 ? String(f[iLote]||'').trim() : '',
        jabas:             iJabas >= 0 ? (Number(f[iJabas]) || 0) : 0,
        kgIngresados:      iKgIng >= 0 ? (Number(f[iKgIng]) || 0) : 0,
        fechaProceso:      fmtF(fPro),
        sobrepeso:         iSobre >= 0 ? (Number(f[iSobre]) || 0) : 0,
        kgExportableCat1:  kgC1,
        kgExportableCat2:  kgC2,
        kgExportableTotal: kgC1 + kgC2,
        kgMercadoNacional: iMN >= 0 ? (Number(f[iMN]) || 0) : 0,
        contramuestra:     iCM >= 0 ? (Number(f[iCM]) || 0) : 0,
        deshidratado:      iDH >= 0 ? (Number(f[iDH]) || 0) : 0,
        merma:             iMer >= 0 && iMer !== iMN ? (Number(f[iMer]) || 0) : 0,
        cat1:              cat1,
        cat2:              cat2,
      });
    });

    return lotes;
  }

  // ─── PARSEAR BD REPORTE ───
  function parsearBDReporte(rows) {
    if (rows.length < 4) return [];

    // Encontrar fila de encabezado buscando "FUC" en cualquier columna de las primeras 15 filas
    let headerRow = -1;
    for (let i = 0; i < Math.min(15, rows.length); i++) {
      const rowStr = rows[i].map(c => String(c||'').toUpperCase().trim());
      if (rowStr.includes('FUC')) {
        headerRow = i;
        break;
      }
    }
    if (headerRow === -1) return [];

    // Verificar que FUC esté en columna C (idx 2) — si no, ajustar offset
    const headerRowData = rows[headerRow].map(c => String(c||'').toUpperCase().trim());
    const fucColIdx = headerRowData.indexOf('FUC');
    // Si FUC no está en col 2, hay un offset que ajustar
    const colOffset = fucColIdx - 2; // normalmente 0

    // MAPA DE COLUMNAS EXACTO (por letra de columna Excel)
    // B=1  C=2  D=3  E=4  F=5  G=6  H=7  I=8  J=9
    // K=10 (kilaje sec1=4)
    // CAT1 sec1 (cajas × 4kg):  L=11(10) M=12(12) N=13(14) O=14(16) P=15(18) Q=16(20) R=17(22) S=18(24)
    // T=19 (total cajas sec1)
    // U=20 (kilaje sec2=10)
    // CAT1 sec2 (cajas × 10kg): V=21(12) W=22(14) X=23(16) Y=24(18) Z=25(20) AA=26(22) AB=27(24) AC=28(26) AD=29(28) AE=30(30) AF=31(35) AG=32(84) AH=33(S=32)
    // AI=34 (total cajas sec2)
    // AJ=35 (kilaje CAT2=10)
    // AK=36 (SC cajas CAT2)   AL=37 (total cajas CAT2)
    // AM=38 TOTAL EXP CAT1   AN=39 TOTAL EXP CAT2   AO=40 TOTAL EXP
    // AP=41 ML KG   AQ=42 SOBREPESO KG

    const o = colOffset; // offset por si hay columna A extra
    const C_SEMANA   = 1 + o;
    const C_FUC      = 2 + o;
    const C_FECHA    = 3 + o;
    const C_GUIA     = 4 + o;
    const C_PROD     = 5 + o;
    const C_LOTE     = 6 + o;
    const C_JABAS    = 7 + o;
    const C_KGING    = 8 + o;
    const C_FECPRO   = 9 + o;
    const C_KIL1     = 10 + o; // kilaje sección 1 (normalmente 4)
    const C_KIL2     = 20 + o; // kilaje sección 2 (normalmente 10)
    const C_KIL_C2   = 35 + o; // kilaje CAT2 (normalmente 10)
    const C_TOT_C1   = 38 + o; // TOTAL EXP CAT1 en kg
    const C_TOT_C2   = 39 + o; // TOTAL EXP CAT2 en kg
    const C_TOT_EXP  = 40 + o; // TOTAL EXP en kg
    const C_ML       = 41 + o; // Merma libre kg
    const C_SOBRE    = 42 + o; // SOBREPESO KG ← columna AQ

    // CAT1 sec1: calibres 10,12,14,16,18,20,22,24 en cols 11-18
    const CAT1_SEC1 = [
      {cal:'10', idx:11+o}, {cal:'12', idx:12+o}, {cal:'14', idx:13+o}, {cal:'16', idx:14+o},
      {cal:'18', idx:15+o}, {cal:'20', idx:16+o}, {cal:'22', idx:17+o}, {cal:'24', idx:18+o},
    ];

    // CAT1 sec2: calibres 12,14,16,18,20,22,24,26,28,30,35,84,32(=S) en cols 21-33
    const CAT1_SEC2 = [
      {cal:'12', idx:21+o}, {cal:'14', idx:22+o}, {cal:'16', idx:23+o}, {cal:'18', idx:24+o},
      {cal:'20', idx:25+o}, {cal:'22', idx:26+o}, {cal:'24', idx:27+o}, {cal:'26', idx:28+o},
      {cal:'28', idx:29+o}, {cal:'30', idx:30+o}, {cal:'35', idx:31+o}, {cal:'84', idx:32+o},
      {cal:'32', idx:33+o}, // columna AH = S en BD Reporte = calibre 32
    ];

    // CAT2: solo SC en col 36
    const CAT2_COLS = [{cal:'SC', idx:36+o}];

    const fmtFecha = v => {
      if (!v && v !== 0) return '';
      if (typeof v === 'number') {
        const d = new Date(Math.round((v - 25569) * 86400 * 1000));
        // Normalize to DD/MM/YYYY — use UTC to avoid timezone shift
        const dd = String(d.getUTCDate()).padStart(2,'0');
        const mm = String(d.getUTCMonth()+1).padStart(2,'0');
        const yyyy = d.getUTCFullYear();
        return `${dd}/${mm}/${yyyy}`;
      }
      // Normalize string dates too
      const s = String(v).trim();
      // Try to parse d/m/yy or d/m/yyyy
      const parts = s.split('/');
      if (parts.length === 3) {
        const dd = parts[0].padStart(2,'0');
        const mm = parts[1].padStart(2,'0');
        const yyyy = parts[2].length === 2 ? '20'+parts[2] : parts[2];
        return `${dd}/${mm}/${yyyy}`;
      }
      return s;
    };

    const fucs = [];

    for (let r = headerRow + 1; r < rows.length; r++) {
      const row = rows[r];
      const fucVal = String(row[C_FUC]||'').trim();
      if (!fucVal || fucVal === '') continue;

      const kilaje1 = Number(row[C_KIL1]) || 4;
      const kilaje2 = Number(row[C_KIL2]) || 10;
      const kilajeC2 = Number(row[C_KIL_C2]) || 10;

      // Calcular kg por calibre CAT1: cajas × kilaje
      const cat1 = {};
      CAT1_SEC1.forEach(({cal, idx}) => {
        const cajas = Number(row[idx]) || 0;
        if (cajas > 0) cat1[cal] = (cat1[cal]||0) + (cajas * kilaje1);
      });
      CAT1_SEC2.forEach(({cal, idx}) => {
        const cajas = Number(row[idx]) || 0;
        if (cajas > 0) cat1[cal] = (cat1[cal]||0) + (cajas * kilaje2);
      });

      // CAT2
      const cat2 = {};
      CAT2_COLS.forEach(({cal, idx}) => {
        const cajas = Number(row[idx]) || 0;
        if (cajas > 0) cat2[cal] = cajas * kilajeC2;
      });

      fucs.push({
        semana:            String(row[C_SEMANA]||'').trim(),
        fuc:               fucVal,
        fecha:             fmtFecha(row[C_FECHA]),
        guia:              String(row[C_GUIA]||'').trim(),
        productor:         String(row[C_PROD]||'').trim(),
        lote:              String(row[C_LOTE]||'').trim(),
        jabas:             Number(row[C_JABAS]) || 0,
        kgIngresados:      Number(row[C_KGING]) || 0,
        fechaProceso:      fmtFecha(row[C_FECPRO]),
        sobrepeso:         Number(row[C_SOBRE]) || 0,  // columna AQ
        contramuestra:     0,   // no viene en este reporte
        deshidratado:      0,   // no viene en este reporte
        kgExportableCat1:  Number(row[C_TOT_C1]) || 0,
        kgExportableCat2:  Number(row[C_TOT_C2]) || 0,
        kgExportableTotal: Number(row[C_TOT_EXP]) || 0,
        kgMercadoNacional: Number(row[C_ML]) || 0,
        cat1,
        cat2,
      });
    }

    return fucs;
  }

  /* ══ 2. LO YA SUBIDO ════════════════════════════════════════
     { reportes: {Safresco: {archivo, packing, por, en}}, campos: […], lotes: [[…]] }
     Cada fila es un lote, con los campos de arriba, su planta y si al archivo le faltaba la columna de descarte.
     Sin costos ni precios: la leen todos los usuarios de la plataforma.                                        */
  const CLAVE = 'gjr_reporte_planta', DIAS = 180;
  const suClave = l => l.planta + '|' + String(l.fuc).trim().toUpperCase();
  const suDia = l => fechaDeCelda(l.fechaProceso || l.fecha) || 0;
  function lotesDe(valor) {
    const campos = (valor && valor.campos) || [];
    return ((valor && valor.lotes) || []).map(f => { const o = {}; campos.forEach((c, i) => { if (f[i] != null) o[c] = typeof f[i] === 'string' ? f[i].replace(/[<>]/g, '') : f[i]; }); return o; });
  }
  // Los lotes que trae el archivo reemplazan a los suyos y los demás se quedan, hasta seis meses: la planta puede mandar
  // un archivo por variedad, y al año siguiente vuelve a empezar la numeración
  function juntar(antes, r, de) {
    const nuevos = r.lotes.map(l => Object.assign({ planta: r.planta, sinDescarte: !!r.sinDescarte }, l)), van = {};
    nuevos.forEach(l => { van[suClave(l)] = 1; });
    const otros = lotesDe(antes).filter(l => !van[suClave(l)]), ultimo = Math.max.apply(null, nuevos.concat(otros).map(l => +suDia(l)));
    const lotes = nuevos.concat(otros.filter(l => ultimo - suDia(l) <= DIAS * 86400000)), campos = [], reportes = {};
    lotes.forEach(l => Object.keys(l).forEach(k => { if (campos.indexOf(k) < 0) campos.push(k); }));
    const ya = Object.assign({}, antes && antes.reportes); ya[r.planta] = de;
    Object.keys(ya).forEach(p => { if (lotes.some(l => l.planta === p)) reportes[p] = ya[p]; });
    return { reportes: reportes, campos: campos, lotes: lotes.map(l => campos.map(k => l[k] === undefined ? null : l[k])) };
  }

  W.LectorPlanta = { leer: leerReportePlanta, CLAVE: CLAVE, juntar: juntar, lotesDe: lotesDe };
  // Liquidaciones usa estas por su nombre
  W.leerReportePlanta = leerReportePlanta; W.cabNorm = cabNorm; W.numeroDeCelda = numeroDeCelda; W.fechaDeCelda = fechaDeCelda; W.fechaTexto = fechaTexto;
})(window);
