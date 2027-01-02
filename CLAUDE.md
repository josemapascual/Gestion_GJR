# Plataforma de gestión · Grupo Juan Ruiz (GJR) y Tropical Báez (TB)

Web estática (HTML, CSS y JavaScript, sin compilación) con los datos en Supabase.
Lo que llega a `main` queda publicado en uno o dos minutos en https://josemapascual.github.io/Gestion_GJR/
Todo en español: pantallas, comentarios, mensajes de commit y respuestas.

## Reglas

1. **Este repositorio es público.** No subas nunca nombres del personal, correos, cuentas bancarias, importes, exportaciones, Excel o PDF con datos reales, ni claves (la única que puede estar es la `sb_publishable_…`, que ya está). Los datos van en Supabase. Una rama o una propuesta (pull request) es igual de pública que `main`: tampoco ahí. El archivo de «Exportar XML completo» del programa de costeo, menos que ninguno: trae todos los datos.
2. **Trabajan varias personas a la vez.** `git fetch` y `git rebase origin/main` al empezar y otra vez justo antes de publicar. Nunca `push --force`.
3. **Un cambio por commit**, con mensaje «Módulo: qué cambia para quien lo usa». Así se puede deshacer con `git revert` sin arrastrar lo demás.
4. **No quites lo que ya funciona.** Cambia solo lo pedido; si algo sobra, dilo antes de borrarlo. No cambies el formato de un dato guardado sin convertir lo que ya hay.
5. **Visto bueno de Gerencia antes de publicar** si el cambio toca:
   - acceso y permisos: `acceso.js`, `index.html`;
   - facturación, pagos, compras, fiscal y bancos de Tropical Báez: `facturacion_*.html`, `gestion.html`, `facturas.html`, `compras.html`, `fiscal.html`, `tb_fiscal_engine.js`, `cuentas_venta.html`;
   - la estructura de la base de datos (ver «Base de datos»);
   - quitar un módulo o borrar datos.
   Si quien te lo pide no es Gerencia, pregúntale si lo tiene antes de publicar.

## Publicar

Prueba el cambio, haz commit, `rebase` y `push` a `main`. Pasados uno o dos minutos, abre la página publicada y comprueba que funciona. Si algo falla, deshazlo primero (`git revert` y `push`) y arréglalo después.

Las piezas comunes se cargan con versión (`nav.js?v=9`). **Si cambias una, sube el número en todas las páginas que la usan** o seguirán viendo la anterior.

## Módulos de GJR

| Módulo | Archivo | Permiso | Dónde guarda |
|---|---|---|---|
| **Abastecimiento y Campo** | `abastecimiento_campo.html` | el de cualquiera de sus dos submódulos | nada: módulo creado el 02/01/27, a petición de GJR; agrupa con mosaicos los dos siguientes |
| › Materia Prima (hasta el 02/01/27, «Análisis de Materia Prima», en Costeo operativo) | `costeo_operativo.html`: `#reportes`, `#carga` y `#agricultores` | `costeo` | donde Costeo operativo: es parte de ese programa |
| › Metas de abastecimiento | `metas.html` | `metas`; para modificar, además `metas_editar` | tablas `gjr_metas_config` y `gjr_metas_proyeccion` (solo crecen: vale la última fila); lee Costeo operativo con la función `gjr_metas_ingresos`, que no devuelve costos |
| **Producción** | `produccion.html` | el de su submódulo | nada: módulo creado el 01/01/27, a petición de GJR; lleva dentro, con su mosaico, Packing |
| › Packing (hasta el 02/01/27, el submódulo Producción de Costeo operativo) | `costeo_operativo.html`: `#produccion` y sus apartados | `costeo` | donde Costeo operativo: es parte de ese programa |
| **Aseguramiento de la Calidad** | `aseguramiento_calidad.html` | el de cualquiera de sus tres submódulos | nada: desde el 01/01/27, a petición de GJR, agrupa con mosaicos los tres siguientes, que siguen cada uno en su página. (`calidad.html` es la de Tropical Báez) |
| › Resultados de Laboratorio (hasta el 01/01/27, «Trazabilidad»; la de los reclamos es un apartado de Producción › Packing) | `sistema_trazabilidad_grupo_juan_ruiz.html`, `traza_lectores.js`, `traza_motor.js` | `traza` | tablas `gjr_lab_informe`, `gjr_lab_carga` y los PDF en Storage |
| › Reclamos - Arribos (hasta el 01/01/27, «Defectos críticos») | `dashboard_defectos_criticos.html` | `defectos` | `gjr_kv`: `gjr_defectos_dataset`, `gjr_defectos_calificacion`; al cargar lee Costeo operativo, sin costos |
| › Evaluación de Proveedores (hasta el 01/01/27, «Evaluación de productores») | `evaluacion_productores.html` | `evaluacion` | tablas `gjr_eval_lote`, `gjr_eval_informe`; lee Liquidaciones, Reclamos - Arribos y, de Costeo operativo, el proveedor de cada lote (quien no entra a Costeo, con la función `gjr_eval_proveedores`, que no devuelve costos) |
| Costeo operativo | `costeo_operativo.html` | `costeo`; por submódulo, ver «Accesos por submódulo» | tablas `gjr_costeo_lote`, `gjr_costeo_guia` y `gjr_costeo_config` (producción, operaciones, clientes, precios, tarifas, materiales y costeo: claves `completo_…`; base de agricultores: clave `agricultores`; facturas de venta y sus notas: clave `facturas_venta`); `gjr_kv`: `gjr_reporte_planta` |
| CRM | `crm.html` | `crm` | `gjr_kv`: `jr_crm_v1` |
| Divisas | `control_divisas.html` | `divisas` | `gjr_kv`: `jr_divisas_ops`, `gjr_tc_mercado_hist` |
| Liquidaciones | `liquidaciones_app_v6.html`, `lector_planta.js` | `liqui_gjr` | `gjr_kv`: `jr_liq_v5`, `jr_precios_v1`, `jr_analytics_v1`, `jr_cotizaciones_v1`, `jr_clientes_gjr_v1`; lee `gjr_reporte_planta`, que escribe Packing |
| Viáticos | `viaticos.html` | `viaticos` | tabla `viaticos` |

El módulo Descarte se retiró el 01/01/27, a petición de GJR: lo reemplaza «Venta Nacional», en Producción › Packing, y `descarte.html` solo lleva allí. Lo que tenía guardado sigue en `gjr_kv` (`gjr_descarte_dataset` y `descarte_provider_names_v1`), sin uso.

En los menús y en la portada, los módulos van por grupos: Liquidaciones y Viáticos, en Administración (Liquidaciones, desde el 02/01/27, a petición de GJR).

`gjr.html` es la portada de GJR; `index.html`, el acceso y el índice. Las pantallas de Tropical Báez usan las tablas `erp_*`.

**Piezas comunes:** `acceso.js` (sesión y permisos, el primero del `<head>`), `compat.js` (navegadores antiguos), `estilo-gjr.css` y `carga.css` (después del `<style>` propio), `sync.js` (refuerzo del guardado en `gjr_kv`), `lector_planta.js` (lee el Excel de cada planta; lo usan Liquidaciones y Costeo), `nav.js` y `marco.js` (menús, al final del `<body>`), `mosaicos.js` (el inicio de un módulo que agrupa a otros, después de los menús). Cada una explica su uso en la cabecera.

## Enlazar módulos

Cada dato tiene **un módulo dueño, que lo escribe; los demás solo lo leen**. No copies datos de un módulo a otro: léelos en el momento.

```js
// Datos de gjr_kv, desde cualquier pantalla con acceso.js
const liquidaciones = await GJRAcceso.leerNube('jr_liq_v5');          // null si no hay nada
// Tablas propias: Supabase ya identificado con el usuario (entrega de 1.000 en 1.000: pagina con .range)
const sb = await GJRAcceso.listo;
const { data, error } = await sb.from('gjr_costeo_lote').select('clave,datos').range(0, 999);
// Secciones del costeo: una fila por sección, con {campos: […], filas: [[…]]}
const r = await sb.from('gjr_costeo_config').select('datos').eq('clave', 'completo_operaciones').maybeSingle();
```

La base aplica los permisos de quien ha entrado: quien no tiene un módulo recibe la lista vacía o un error. Contémplalo y dilo en pantalla; no lo dejes en blanco. `evaluacion_productores.html` ya cruza tres módulos y sirve de ejemplo.

| Datos | Campos para enlazar | Otros campos |
|---|---|---|
| `jr_liq_v5` [ ] | `fuc`, `guia`, `productor`, `semana`, `fecha` | `estado`, `kgIngresados`, `kgExportableCat1`, `kgExportableCat2`, `kgDescarte`, `kgMercadoNacional`, `totalKgPagar`, `totalLiq`, `adelanto`, `descuento`, `porPagar`, `filasCat1[]`, `filasCat2[]` |
| `gjr_costeo_lote.datos` | `fuc`, `guia`, `productor`, `proveedor`, `packing`, `fecha`, `clp` | `kg_ingreso`, `kg_exportable`, `kg_descarte`, `kg_sobrepeso`, `kg_contramuestra`, `kg_deshidratado`, `kg_merma`, `jabas` (estos cuatro, solo si el reporte del packing los trae y en lo cargado desde el 31/12/26), `mp`, `mo`, `flete`, `valor_descarte` (venta del descarte en S/: precio × kg), `mp_docs`, `mo_docs`, `flete_docs` |
| `gjr_costeo_guia.datos` | `guia`, `productor`, `clp`, `fecha`, `zonal` | `kg`, `jabas`, `destinatario`, `producto`, `variedad` |
| `completo_produccion` | `fuc`, `guia`, `pallet`, `operacion`, `contenedor`, `fecha_proceso` | `calibre`, `categoria`, `presentacion_kg`, `cajas`, `kg_producto_terminado`, `packing`, `situacion`, `dias_camara` |
| `completo_operaciones` | `operacion`, `contenedor`, `booking`, `dam`, `cliente`, `etd` | `season`, `semana`, `producto`, `packing`, `pallets`, `kg_exportable`, `puerto_descarga` |
| `completo_costeo_operaciones` | `operacion`, `contenedor`, `cliente` | `venta_usd`, `nota_credito_usd`, `costo_…_usd`, `costo_total_usd`, `resultado_explotacion_usd`, `utilidad_antes_ir_usd` |
| `agricultores` (en `gjr_costeo_config`), `filas` [ ] | `clp` (`000-00000-00`, el mismo de las guías), `doc` (DNI o RUC), `nombre`, `certificado` | `lugar`, `distrito`, `provincia`, `departamento`, `cultivos[]` {`cultivo`, `variedad`, `area`, `cert`, `vol`}, `cert` (ha), `vol` (t), `emision`, `vence`, `telefono`, `direccion` |
| `facturas_venta` (en `gjr_costeo_config`), `filas` [ ] | `op`, `t` (`F` factura, `NC` o `ND`), `n` (`E001-1`), `ref` (la factura que modifica la nota), `cont[]`, `gr[]` | `f`, `v` (USD), `cli`, `bl`, `kg`, `cj` (cajas), `tipo`, `mot` |
| `gjr_reporte_planta` (se lee con `LectorPlanta.lotesDe`) | `planta`, `fuc`, `guia`, `productor`, `semana`, `fecha`, `fechaProceso` | `jabas`, `kgIngresados`, `kgExportableCat1`, `kgExportableCat2`, `kgMercadoNacional` (descarte), `sobrepeso`, `cat1` y `cat2` (kg por calibre) |
| `gjr_defectos_dataset` [ ], una fila por lote de cada pallet | `fuc`, `guia`, `razon_social`, `proveedor`, `contenedor`, `operacion`, `pallet` | `kg_neto` (los del lote en ese pallet), `cliente`, `defecto_critico`, `fucs[]` y `fuc_details[]` (todos los lotes del pallet). Sin lote encontrado, `fuc` es «N/D» |
| `gjr_eval_lote` | `lote`, `guia`, `productor`, `semana`, `campana`, `planta` | `kg_ingresados`, `kg_cat1`, `kg_cat2`, `kg_descarte`, `sobrepeso`, `calibres` |
| `gjr_lab_informe.datos` | `cod_traza`, `codigo_informe`, `codigo_muestra`, `fecha_muestreo`, `origen` | `producto`, `laboratorio`, `cadmio`, `detecciones` |

**Cuidado al cruzar lotes:**

- La **guía de remisión** es la clave más fiable: está en Costeo, Liquidaciones y Evaluación. Compárala por serie y número (`EG07-00001407`); en algunos registros viene con «N°» delante o sin ceros.
- El **FUC lo numera cada planta a su manera** (`6735`, `PHJ-000086`, `SF-0012`, `26TT-6735`). No enlaces por el número suelto: `SF-0086` y `PHJ-000086` son lotes distintos. Usa planta y número, o la guía. Safresco numera aparte cada variedad y vuelve a empezar cada campaña: `PHJ-000001` (Hass) y `PZJ-000001` (Zutano) no son el mismo. En Costeo, sus lotes llevan desde dic. de 2026 el código entero con el año delante (`26PZJ-000001`); los anteriores, solo el número (`SF-0001`).
- Productor y proveedor: compara sin tildes, mayúsculas ni forma societaria. Si hay duda, enséñala; no los unas por tu cuenta.
- Muestra siempre cuántos registros quedaron sin enlazar.

## Base de datos

Si tu sesión no tiene el conector de Supabase, trabaja con lo descrito arriba; no pidas claves. Para datos nuevos hay dos caminos.

- **Sin cambiar la base:** una clave nueva en `gjr_kv` (`{id, datos: {value, by, at}}`), con el mismo bloque «GJR CLOUD SYNC» que usa `dashboard_defectos_criticos.html` y `sync.js` después. La leen todos los usuarios de la plataforma y se guarda entera cada vez: sirve para listas pequeñas y nada confidencial. Safari (iPhone, iPad y Mac) no deja sustituir `localStorage.setItem`, y ese bloque no se entera de lo que se guarda: llama después a `gjrKvPush(clave)`. Está pendiente en CRM y Divisas. En Costeo, `db.doc('config/<nombre>')` guarda en `gjr_costeo_config`, solo para sus usuarios.
- **Con tabla propia** (listas grandes, varias personas a la vez o acceso restringido): deja el SQL en `sql/AAAA-MM-DD_nombre.sql` y pide a Gerencia que lo aplique **antes** de publicar la página que lo usa. Siempre con RLS activado, permisos solo para `authenticated`, política por función (`gjr_costeo_puede()` es el modelo) y autor y fecha en cada fila. No borres ni renombres columnas en uso.

## Pantalla nueva

1. Parte de un módulo parecido. `<head>`: `acceso.js`, `compat.js`, librerías, estilo propio, `estilo-gjr.css`, `carga.css`. Final del `<body>`: `nav.js`, `marco.js`.
2. Añádela a `nav.js`, `marco.js` (menú y `PROPIAS`), la tarjeta de `gjr.html` y el índice de `index.html`.
   Si es un submódulo no va suelta: su mosaico se añade en la página de su módulo (`Mosaicos.poner`); su archivo, en la lista que lleva detrás ese módulo en `nav.js` y `marco.js`, para que siga marcado al abrirla, y su permiso, entre los de ese módulo en `index.html` y en `MODULO_CARD` de `gjr.html`. Solo salen los mosaicos que puede abrir el usuario y, si es uno, entra directo.
3. Su permiso va en `MODULO` (y `ROL_MODULO` si es restringida) de `acceso.js`: necesita visto bueno. Ocultar un botón no protege un dato; lo protege la política de la base.

## Aspecto

Verde `#1B5E20`, ámbar `#F9A825`, fondo `#EFF2ED`; DM Serif Display en títulos y DM Sans en el resto. Cabecera verde con el logotipo, tarjetas blancas, botones sobrios y sin emojis. En GJR, miles con coma y decimales con punto (`1,234.50`). Tiene que verse bien en móvil y funcionar en un iPad antiguo (iOS 12: evita `?.`, `??` y `replaceAll`).

Costeo operativo lleva además, a petición de GJR, el diseño de su hoja «Producción Diaria»: el verde del logotipo, `#007852`, sobre crema, `#FFFCF5` (bloques `hoja` y `papel`). Solo dentro de su contenido: las pestañas, los menús y los mosaicos del inicio siguen con lo de arriba. No enseña la cabecera verde de los demás módulos, a petición de GJR: sigue en el HTML, oculta, porque `marco.js` toma de ella el logotipo del menú lateral y el nombre del pie. Cómo va lo guardado y el aviso de datos o versión nuevos están a la derecha de los apartados (`#avisa`) y, en los mosaicos, encima de ellos; en pantallas estrechas, el botón del menú lateral está al principio de la barra de módulos.

## Reclamos - Arribos

**Basta subir el reporte de clientes** (`handleFileUpload`): la hoja que tiene las columnas CONTENEDOR, DAÑOS SEVEROS y REPORTE, se llame como se llame. El lote, el productor, el proveedor y los kg de cada pallet salen de Packing (`deCosteo`: la producción despachada y los nombres de sus lotes). Lo que allí no esté, o si quien sube el archivo no entra a Costeo operativo, se busca en las hojas PRODUCCIÓN e INGRESO MP del mismo archivo, como antes.

- Un pallet se busca dentro de su contenedor, por el código entero o por el número del final («643» es `P-GJR-000643`). Si hay dos con ese número no se elige: se pide el código.
- Qué daño trae cada pallet sale del texto del reporte (`palletsDe`): cuenta lo que DAÑOS SEVEROS da por severo y está en el renglón de ese pallet. Antes de guardar, la ventana enseña lo que se entendió y, en «Por revisar», lo que no.
- Cada contenedor del archivo reemplaza a lo que había de él y los demás se quedan, así que el archivo de una campaña no borra la anterior; con más de una sale el filtro «Season». Para quitar los daños de un contenedor se sube con «-» en DAÑOS SEVEROS.
- Se guarda directamente en `gjr_kv` (`guardarNube`), sobre lo último que haya y solo si nadie ha guardado entretanto: no depende de sustituir `localStorage.setItem`, y vale en Safari.
- Lo que se cargó con un Excel hasta el 01/01/27 no decía el lote ni los kg de cada fila: `abrir` lo pasa a una fila por lote, y «Completar con Packing» le pone los kilos. El mismo aviso sale con los pallets que quedaron sin lote.

## Evaluación de Proveedores

**Agrupa solo por proveedor**, a petición de GJR (01/01/27); antes lo hacía por productor. Ni la liquidación ni el reporte de planta dicen el proveedor: sale de Materia Prima, por la guía del lote y, si no, por su FUC en esa campaña (`proveedorDe`).

- De Costeo se leen el lote, la guía, la fecha, el packing, el productor y el proveedor, nunca los costos (`leerProveedores`). Quien no entra a Costeo los recibe de `gjr_eval_proveedores` (`sql/2027-01-01_evaluacion_proveedores.sql`); mientras esa función no esté en la base, ve la evaluación por productor y un aviso lo dice (`Q` lleva el nombre de a quién se evalúa).
- El lote sin proveedor va a la última fila, «Sin proveedor», y «Datos y carga» dice cuáles son. No se deduce del productor: uno puede entregar a través de varios proveedores.
- Un reclamo va al proveedor de su lote (`loteDe`: por la guía y, si no, por el código en la campaña de la operación, porque Safresco vuelve a numerar cada año). Cuenta aunque falten sus kilos.
- `gjr_eval_informe.productor` guarda desde entonces el nombre del proveedor. En los informes anteriores es el de un productor: al leerlos pasan al proveedor de sus lotes (`proveedorInforme`).

## Liquidaciones

**El reporte de planta se sube una sola vez, en Producción › Packing.** Allí se lee con la misma pieza que aquí, `lector_planta.js`, y sus lotes quedan en `gjr_reporte_planta`: llegan con la sincronización, salen ya cargados y un aviso dice que no hace falta subirlo (`reportesSubidos`). La liquidación es la misma que subiendo el archivo. Subirlo aquí sigue sirviendo: manda sobre lo que llega y dice qué lotes no están en Packing. Si cambias el lector, sube su versión en las dos páginas.

`leerReportePlanta` reconoce el Excel de cada planta por sus hojas y columnas, no por el nombre del archivo, y deja todos los lotes con la misma estructura:

| Planta | Hojas | Lote | Semana de precio |
|---|---|---|---|
| TyT | REPORTE DE PRODUCCION (una fila por lote) y CAJAS EMPACADAS | OPR | la de la fecha de ingreso |
| Safresco, desde dic. de 2026 | Balance (una fila por FUC) y Producción CJ (una por pallet, calibre y FUC) | FUC | la de la fecha de proceso |
| Safresco, antes | BD Reporte, con las cajas por calibre en columnas fijas | FUC | la que trae escrita |

- La semana es la del calendario, de lunes a domingo, y es la misma para las dos plantas y para la Plantilla de Operaciones. La que Safresco escribe a mano en Balance no se usa: la del 28/12/26 vino como «1» y es la 53.
- Los kilos del lote y los de sus calibres salen de hojas distintas: si no coinciden, o si los ingresados no son la suma de exportable, sobrepeso, descarte, contramuestra y deshidratado, el lote sale con «REVISAR» y la liquidación lo explica (`revisarLote`).
- **Precio** (`obtenerPrecio`): la excepción del lote, la de su productor (vale para todos sus lotes de esa semana) y, si no hay, el base. Las columnas se buscan por su título («Cal 35 S/»). El descarte se paga al de la columna DESCARTE y, si está vacía, sale a cero sin avisar, a petición de GJR; un calibre sin precio sí avisa.
- **Cálculo** (`repartirPesos` y `recalcularTotales`, para todo lo que cambie kilos o precios): al céntimo en cada línea, para que dé lo mismo hecha a mano. `totalKgPagar` es siempre ingreso − descarte, también cuando el descarte se paga.
- **Una liquidación no se borra: se anula.** Cada equipo sube solo las que ha guardado o cambiado y las suma a las de la nube (bloque «Liquidaciones» de «GJR CLOUD SYNC»). No escribas `jr_liq_v5` entero desde otro sitio: usa `guardarHistorial`.
- La semana se repite cada campaña: para filtrar o comparar, con su año (`semanaDe`), y para saber si es el mismo lote, `mismoLote`.
- `evaluacion_productores.html` tiene su propia copia de los lectores de TyT y del BD Reporte. Todavía no lee Balance + Producción CJ: cuando toque, que use `lector_planta.js`.

## Costeo operativo

El programa nació en Claude y está integrado por bloques dentro de `costeo_operativo.html`:

| Bloque | Qué hace |
|---|---|
| `nube` | Conecta el programa con la base y guarda los lotes y las guías |
| `core` y `ui` | El programa: lectura y cálculo, y pantalla, con los cambios que hace la plataforma |
| `ajustes` | Corrige dos fallos y descuenta de la cámara las cajas repetidas (`Traz.sinRepetir`): las que salieron en un pallet conformado, armado con saldos de varios, y que el reporte del packing deja en su pallet de origen. También lee el booking de MSC, que se suma al de CMA CGM del programa: para otra naviera, otro lector igual en `Emb.parse`, con un PDF de ejemplo que no se sube aquí |
| `puente` | Arma los documentos del programa con las secciones `completo_…` y devuelve a ellas lo que se carga o corrige en «Cargar información» |
| `agricultores` | «BD - Agricultores», el tercer apartado de Materia Prima: lee el Certificado de Lugar de Producción del SENASA (PDF) y guarda una fila por certificado; la tabla enseña el más reciente de cada lugar y cultivo. «Observaciones» lista los CLP de guías, lotes y «Cajas empacadas» sin certificado, desde `revDesde` (01/12/26) o todos; las cajas que vinieron en el XML de diciembre no traen su CLP, solo las cargadas en la web |
| `clientes` | El reporte por cliente de Clientes › Reportes, con la forma del tablero que GJR tenía en Power BI: # FCL, kg por semana, rentabilidad, presentación, calibres y precio frente a costo. No guarda nada: usa el costeo de cada contenedor (`cstAll`, el del Dashboard). Todo precio o costo por kg es el monto entre los kg; en el Power BI, «Precios \| Calibres» y «Precio vs Costo \| Unit Calibre» promediaban las filas del packing sin mirar los kg, y GJR prefirió por kg |
| `facturas` | «Facturas, notas de crédito y notas de débito», lo primero de Dashboard › Cargar información: lee los PDF de SUNAT emitidos por GJR y une la factura a su operación por el contenedor (o por la guía de remisión, si no lo dice) y la nota a la factura que modifica. Las notas pasan a NC y ND de la operación, los mismos campos que se escriben a mano, y lo que ya estaba escrito y difiere no se reemplaza sin marcarlo; la factura se compara con la venta del costeo y su diferencia va a «Ajuste de venta» solo si se marca. Guarda los datos, no el PDF, en la misma operación que el costeo (`puente.guardarCon`). Si luego el costeo no lleva lo que dicen las notas, la tarjeta lo avisa y las vuelve a pasar |
| `trazabilidad` | «Trazabilidad», el tercer apartado de Packing (`#produccion/trazabilidad`), para los reclamos en destino: del contenedor, el pallet o el código de la caja al proveedor, y de ahí a los demás contenedores con los mismos lotes y a lo que sigue en cámara. Es el tablero que GJR tenía en Power BI: al tocar un mosaico, una fila o una barra se filtra todo lo demás (`cruce`), y si algo de lo ya elegido deja de existir se suelta (`acomodar`). Abre en la season actual con todas sus semanas, no en el mes: el reclamo llega cuando el contenedor ya arribó. Usa las filas de Packing (`PS.rows`) y de Operaciones (`opRows`), sin leer ni guardar nada aparte y sin enseñar precios ni costos. La fecha de cosecha del Power BI es la de ingreso del lote, y la semana, la del ETD |
| `diaria` | «Producción Diaria», el cuarto apartado de Packing (`#produccion/diaria`): la hoja de un día, un lote o un periodo, con el diseño que GJR ya usaba, modelo de las demás hojas, y su PDF, siempre de una página: `curva`, `tarjetas`, `columnas` y `renglon` dan lo mismo a la pantalla y al PDF. Abre en el último día empacado del mes actual, y su calendario solo deja elegir los días con cajas. Cuenta las cajas por fecha de empaque; los kg de ingreso, descarte, exportable y sobrepeso son los del lote, y el que se empacó en varios días reparte los suyos. «Kg liquidación» es ingreso − descarte, como «Total KG a Pagar» en Liquidaciones |
| `nacional` | «Venta Nacional», el quinto apartado de Packing (`#produccion/nacional`): la venta del descarte y la compra de su fruta, con los cuadros del módulo Descarte, a petición de GJR. No guarda nada: lee los lotes de Materia Prima. «Venta del descarte» lleva los que tienen `valor_descarte` y los que esperan su precio; «Guías de ingreso», los que tienen peso de guía. El precio de compra es lo pagado entre los kg de guía: la fruta (MP), y con MO y flete. En el módulo Descarte, «Campo+Flete» traía el C.U. por kg exportable, así que esas cifras no coinciden. Las semanas salen abiertas si caben (`caben`). En los gráficos, los precios van en su propia franja, encima de las barras, para no llevar dos ejes. Es el único apartado de Packing que enseña precios, de venta y de compra: tenlo en cuenta al dar `costeo_produccion` |
| `lotes` | «Lotes y precio del descarte», en Packing › Cargar información: una fila por lote con las columnas que pidió GJR (sus datos, jabas y kg por jaba, kg de guía y de ingreso, y en qué se repartió ese ingreso: exportable, C/M, descarte, sobrepeso, merma y deshidratación, en kg y en %). Es el único sitio donde se pone el precio de venta del descarte: antes iba en el Paso 3 de Materia Prima. Se escribe el precio por kg y se guarda el valor en `valor_descarte`, que se resta del costo del lote. En pasado faja el descarte no se vende: si un lote así tiene venta, sale con un aviso y no se borra solo; únicamente al pasarlo a pasado faja en el Paso 3 se le quita, y se dice. Las jabas son las de la guía y, si no están, las del packing; la merma, la del reporte y, si no la trae, lo que falta para llegar al ingreso. Desde 1366 px entra entera a lo ancho y se desliza por dentro, con títulos y totales a la vista (`alto`); en pantallas menores se quedan fijos el lote y el precio |
| `hoja` | El diseño de «Producción Diaria» en los demás reportes: envuelve cada uno en la cabecera verde con el logotipo, donde va lo que se está viendo (sale de los filtros) y los botones de exportar, y en el papel crema con el logotipo de fondo. En `HOJAS` está dónde empieza cada una y qué indicador va en la tarjeta verde; en `TONO`, los que llevan rojo (lo que se pierde) o ámbar (lo que hay que vigilar). Las tarjetas de los indicadores van en una sola fila baja, a petición de GJR, también en «Producción Diaria»; Operaciones y Precios de Venta no llevan. Mueve las piezas del programa sin cambiar sus `id` ni sus cifras. Los colores son las variables de la primera regla de `estilosPlataforma`, y lo demás está en «El diseño de la hoja», al final de esos estilos. «Cargar información» y «BD - Agricultores» llevan el mismo papel, tarjetas y tablas, sin la cabecera verde |
| `papel` | Las piezas de los PDF con ese diseño: cabecera, tarjetas, cuadros, tablas, curva de calibres, logotipo de fondo y pie. Las usan Materia Prima (`exportPdf`), el Dashboard (`exportDashPdf`, siempre de una página: si hay más proveedores de los que caben, los últimos van sumados) y «Producción Diaria». Llevan dentro DM Sans y DM Serif Display recortadas a los signos que usan (`LETRAS`) |
| `planta` | Al guardar el reporte del packing, pasa sus lotes a Liquidaciones por `gjr_reporte_planta`, sin costos ni precios. Solo si los lee igual que el programa: el formato de un packing que Liquidaciones no conoce no se le pasa. Los lotes que trae el archivo reemplazan a los suyos y los demás se quedan seis meses (`LectorPlanta.juntar`) |
| `mosaicos` | El inicio (`#inicio`, lo que se abre sin dirección): un mosaico por submódulo, con su ícono, que lleva a sus Reportes. Las medidas se calculan (`medir`) para que entren sin deslizar en cualquier pantalla. «Costeo operativo», en los menús, regresa a él sin volver a leer los datos. También decide qué ve cada usuario (`CosteoNube.accesos`) y qué submódulos se abren desde otro módulo (`CASA`): `situar` les dice a los menús cuál marcar (`window.GJRModulo` y el aviso «gjr:modulo», que entienden `nav.js` y `marco.js`) y pone su nombre en la pestaña del navegador y en el pie |
| `calendario` | El calendario que se abre en todo campo de fecha; un campo nuevo lo tiene con solo crearlo con `dateField`. Si el campo lleva `dias`, solo se pueden elegir esos |
| `extras` | Lo que la plataforma añade a los reportes: la ficha de cada contenedor (al tocar una operación), el aviso de los lotes que descuadran los promedios y la letra con la que cada tabla entra en su tarjeta |

**Los que se abren desde otro módulo**, a petición de GJR (02/01/27): Materia Prima, desde Abastecimiento y Campo, y Packing, desde Producción. Su mosaico está en la página de ese módulo, pero siguen en este programa, con las direcciones de siempre, porque comparten los datos y los cálculos con los demás: no los saques a otro archivo. Salir de esta página pregunta antes si hay algo sin guardar (`dejaria`).

Cada submódulo tiene «Cargar información» y «Reportes», con su propia dirección (`#clientes`, `#clientes/carga`…; en Packing, `#produccion`; en Materia Prima, `#reportes`, `#carga` y `#agricultores`). Un apartado de un único submódulo, como «BD - Agricultores», «Trazabilidad» o «Producción Diaria», se añade en `VIEWS` y en `SOLO`; si lo ve también quien no carga, en `LEE`. Dentro de uno solo salen su nombre y sus apartados (`renderView`), a petición de GJR: ni los demás submódulos ni un botón para elegirlos; para ir a otro se vuelve a los mosaicos. Los reportes son los del programa: los que la plataforma tenía aparte, en «Más reportes», se quitaron el 28/12/26 y siguen en el historial por si hicieran falta.

**Accesos por submódulo.** Se dan en la lista de módulos del usuario (`erp_usuario.modulos`), igual que `metas` y `metas_editar`:

- Con `costeo`, o sin lista, se ven los ocho y se carga en todos.
- Si la lista trae además claves de submódulo, solo valen esas: `costeo_produccion`, la de Packing, ve sus Reportes, Trazabilidad, Producción Diaria y Venta Nacional; `costeo_produccion_editar` además carga y corrige. Lo mismo con `materia_prima`, `clientes`, `operaciones`, `precios`, `tarifas`, `materiales` y `dashboard`. Con uno solo de los de Costeo operativo se entra directo a él.
- Materia Prima y Packing, aunque se abran desde otro módulo, piden también `costeo`: es lo único que miran las páginas de esos módulos, el índice y la portada. Al asignar claves de submódulo tendrán que mirar también las suyas.
- **Todavía no asignes claves de submódulo.** Hoy solo cambian lo que se enseña: la base sigue entregando todo el costeo a quien tiene `costeo`. Antes tiene que aplicar la misma regla al leer y al guardar, y `ROL_MODULO.costeo` abrirse a los demás roles, las dos cosas con visto bueno de Gerencia. Cuidado al hacerlo: `gjr_costeo_lote.datos` lleva los costos junto a los kg, y Clientes y Dashboard calculan en pantalla con las demás secciones.

**El reporte del packing se sube una sola vez, en Packing › Cargar información** (ventana `PU`), a petición de GJR: de ahí salen sus cajas, los lotes de Materia Prima (kg de ingreso, exportable, descarte y sobrepeso) y lo que recibe Liquidaciones (bloque `planta`). Materia Prima ya no lo pide: sus pasos son guías, liquidaciones y facturas, y completar a mano.

- Las hojas y las columnas se reconocen por su título (`PF` para los lotes, `FIELDS` para las cajas): REPORTE DE PRODUCCION y CAJAS EMPACADAS de TyT; Balance y Producción CJ de Safresco, donde el lote es «FUCS» y «LOTE» es el del campo, y los kg por caja salen de «CAJA 4 KG». Si otro packing titula distinto, se añade su título a la lista.
- Un archivo puede traer solo los kg de los lotes, sin cajas (también en CSV), o al revés: se guarda lo que traiga y la ventana dice lo que falta. Si una columna no se reconoce, se indica a mano y ese formato queda recordado (`recordar`, en `config/packings`).
- De cada lote se guardan también las jabas, la contramuestra, la deshidratación y la merma, si el reporte las trae (`MAS`, en `Pk`): Safresco no separa contramuestra ni deshidratación. A un lote cargado antes le faltan hasta que se vuelve a subir su reporte.
- El FUC conserva el código del packing si trae letras (`cod` en la regla) y, si no, es su número con el prefijo de siempre (`26TT-6735`). El año es el de la guía.
- El packing sale de sus lotes, de sus guías, de cómo numera los pallets o de lo que dice el propio archivo (`packingDe`). Si no se sabe, se pide: de él salen la tarifa y los materiales.
- Los kg de los lotes y los de sus cajas vienen de hojas distintas: la ventana dice si no coinciden (`Prod.cruce`).
- Un lote cuya guía aún no se ha cargado queda en `espera` (`gjr_costeo_config`) y entra solo al cargarla en el Paso 1 de Materia Prima (`entrarEspera`), que dice cuáles faltan. Sus cajas ya están guardadas.
- El packing list de la planta se carga solo en Operaciones › Cargar información, a petición de GJR; los pallets que figuran en él pasan a «Despachado» en Packing.
- Un pallet se busca por su código entero, también si es de solo números (`26-45-00001`). Hay packing list que traen nada más el número, y cada planta numera desde el 1: son del packing que tiene más de ellos en cámara, y si dos empatan se avisa (`deNumeros`).

**Un packing list que ya está cargado se reconoce**, a petición de GJR (02/01/27), y no se duplica (`plYa`): por el contenedor de ese mismo viaje, que vuelve a salir meses después; si no, por el número de operación o porque otra lista ya tiene casi todos sus pallets.

- Se completa lo que le falta, y lo que es distinto solo se reemplaza si se marca (`plDif`, `plCompleta`). En las operaciones anteriores a `revDesde` no se miran ni los pallets ni la hoja de trazabilidad: sus cajas se quedan como estaban.
- Se suben uno o varios a la vez, igual que los documentos del embarque. Los termógrafos vienen en el packing list y la DAM, en la guía de exportación; «Falta», en «Operaciones registradas», dice cuál le falta a cada una.
- El pallet que una versión nueva del packing list ya no trae queda en `salen` de su lista, porque la fila guardada dice su operación y mandaría (`salidas`). El que entra sale de la otra (`plListas`).

**Los datos se cargan en la web**, en «Cargar información» de cada submódulo. Todo lo que había en el programa de costeo entró con su XML completo en diciembre de 2026; desde el 30/12/26 ya no se sube ni se exporta, a petición de GJR. Quien lo necesite tiene ese código en el historial (bloque `copia` y `exportXml`).

**Las secciones `completo_…`:**

- Las cifras de cada contenedor son las guardadas: nacieron de aquel XML. Al corregir algo en la web, el programa calcula antes y después, y solo se aplica la diferencia.
- Las columnas conservan su orden y las nuevas van al final: `gjr_metas_ingresos` lee `completo_produccion` por posición (el orden está en `ORDEN`, en `puente`).
- Lo que aquel XML no traía va en una columna más, `programa`, o en `completo_embarque_web` (documentos de embarque cargados en la web y packing list sin número de operación).
- En `completo_produccion` esas cajas repetidas pueden estar dos veces, como «Despachado» y como «Sin despachar»: los reportes las descuentan al leer y lo guardado se limpia al cargar el siguiente reporte del packing. Se reconocen porque el lote suma más que su exportable, y se miran desde `revDesde` (01/12/26): lo de enero a septiembre se queda como estaba, a petición de GJR. «Cargar información» las lista, con el pallet de origen y el de salida.
- `completo`, a secas, dice en `editado` qué secciones se cambiaron y cuándo. Antes de guardar se comprueba que nadie la haya cambiado mientras tanto.

**Para traer una versión nueva del programa:** sustituye `core`, `ui`, sus estilos y el HTML de `.app` por los nuevos, y conserva los demás bloques, la tira de apartados y los menús. Después vuelve a poner los cambios de la plataforma, que se ven comparando con la versión anterior:

- lo marcado con `plataforma:` (entre otras cosas, `unirProd` y `Traz.sinRepetir` en `prodDerive`, por las cajas repetidas) y las llamadas a `CosteoNube` (el enlace con `puente` y `extras` está al final de `ui`);
- lo del reporte del packing que se explica arriba: sin el paso ni la ventana que el programa trae para él en Materia Prima; los títulos y los datos nuevos en `PF` y `FIELDS` (con `MAS`), `cod`, `unir`, `cruce`, `lotFor` y `link` (nunca unen por el número solo si las guías son distintas), `hojaLotes`, `packingDe`, `detalleLotes`, la ventana `PU` entera, `espera` y `deNumeros`;
- en el Paso 3 (el 4 del programa), sin el precio del descarte, que se pone en Packing (bloque `lotes`), y guardar ahí otro dato de un lote no toca su venta;
- en el Paso 2 (el 3 del programa), los recibos y facturas que unen sus guías con guiones, «EG07-0001-0002» (`LISTA_GUION`); el reparto guía por guía, con los kg enteros si así el precio por kg sale exacto y sin esperar a la guía que aún no tiene lote (`splitMulti`); la tabla que enseña esa cuenta (`dmRep`), y el aviso cuando la MO por kg no es la de los dos meses anteriores (`avisaMo`);
- en Operaciones, lo del packing list que ya está cargado: `leerPL` y `readPL` (varios archivos), `plYa`, `plDif`, `plCompleta`, `plListas`, `drawYa`, lo suyo en `drawPL` y `doSavePL`, `salen` en `salidas`, la columna «Falta» y, en los documentos del embarque, el resumen cuando son muchos y las guías de la serie T;
- los submódulos que se abren desde otro módulo (`CASA` y `situar`) y su nombre, también en los textos, el PDF y el Excel: «Materia Prima» es «Análisis de Materia Prima» en el programa, y «Packing», «Producción»;
- en Clientes, la llamada al reporte por cliente (en `renderCli` y en `REPORTE`);
- los filtros: abren en el año y mes actuales, cada uno ofrece lo que existe con los demás, y «Año» en Operaciones y Dashboard es el del embarque (la campaña va aparte);
- el aspecto, que ponen los estilos y los bloques `hoja` y `papel`. En el programa solo cambian: la llamada a `hoja.botones` en `renderStatus`; los colores de las series (`C_ING`, `DB_GREENS` y `dbTono`: cada presentación, siempre con el suyo); la «Curva de calibres», una sola para Packing, Clientes, Dashboard y Trazabilidad (`drawCurva`); la pérdida en rojo en la Rentabilidad del Dashboard, y los dos PDF. Las tablas entran sin barra horizontal desde 1366 px, menos el listado de Operaciones y el Paso 3, porque `encajar` (en `extras`) busca la letra que cabe; para sumar otra, su id va en `LETRA` y en la regla de `--letra` de `estilosPlataforma`;
- en Packing, sin la tarjeta del packing list (`renderPDesp` pinta solo la de Operaciones), el filtro «Fuc/Lote» en lugar del buscador, y la «Curva de Calibres» en la misma fila que las dos tablas de cámara (se dibuja después de ellas y toma su alto);
- el inicio con mosaicos y los accesos: `inicio` en `RUTAS`, `desvio`, `S.canEdit` (que depende del submódulo abierto) y lo suyo en `renderStatus`, `renderView` y `setMod`;
- en Materiales, el precio por packing (`Mte.para`: el del packing si lo tiene, si no el de «Todos») y, en `Cst.calc`, las cajas y los sobres contados por packing. Se guarda en la columna `packing`, que el programa original no trae;
- las fechas del packing list con `dateField`, como las de Tarifas y Materiales, para que salga el calendario;
- sin las tarjetas de Operaciones y de Precios de Venta;
- sin exportar a XML: de sus definiciones quedan solo las de las secciones que se guardan (`SECCIONES` y `datosSecciones`);
- las direcciones de cada submódulo (`RUTAS`, `SOLO` y `LEE`), la llamada a los apartados de Packing en `renderProd` y los botones de Excel de Trazabilidad y Venta Nacional en `renderStatus0`, las fechas en dd/mm/aa también en las ventanas y los avisos de error con su motivo, sin perder lo escrito;
- en Materia Prima, lo que ya había: el ingreso por mes, el % de descarte, el ingreso por zonal en el Excel y el PDF, y la revisión de datos de los lotes anteriores.

Los nombres e importes reales que traiga el programa (zonales, packing, proveedores, clientes, parámetros, ejemplos) no pueden estar en este repositorio: `const ZONALES = CosteoNube.zonales;` y lo demás, de los datos cargados. Si trae datos nuevos, haz que `puente` los lea y los guarde. Comprueba que las cifras de Reportes no cambian salvo que sea lo buscado.

**Cada vez que publiques un cambio en `costeo_operativo.html`, cambia su `<meta name="version">`** (`AAAA-MM-DD.n`): con ella, quien tenga guardada la página anterior pasa solo a la nueva. El pie, «Versión actualizada a la dd/mm/aa», sale de esa etiqueta.

## Antes de publicar, comprueba

- La página abre sin errores en la consola, en ordenador y a 390 px de ancho.
- Lo guardado sigue ahí al recargar, y otro usuario lo ve.
- Sin conexión avisa y no pierde lo escrito.
- Los totales cuadran con los de antes del cambio.
