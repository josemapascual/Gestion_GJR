# Plataforma de gestión · Grupo Juan Ruiz (GJR) y Tropical Báez (TB)

Web estática (HTML, CSS y JavaScript, sin compilación) con los datos en Supabase.
Lo que llega a `main` queda publicado en uno o dos minutos en https://josemapascual.github.io/Gestion_GJR/
Todo en español: pantallas, comentarios, mensajes de commit y respuestas.

## Reglas

1. **Este repositorio es público.** No subas nunca nombres del personal, correos, cuentas bancarias, importes, exportaciones, Excel o PDF con datos reales, ni claves (la única que puede estar es la `sb_publishable_…`, que ya está). Los datos van en Supabase. Una rama o una propuesta (pull request) es igual de pública que `main`: tampoco ahí. El archivo de «Exportar a XML» del costeo se sube en el propio módulo, nunca a GitHub.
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
| Trazabilidad y laboratorio | `sistema_trazabilidad_grupo_juan_ruiz.html`, `traza_lectores.js`, `traza_motor.js` | `traza` | tablas `gjr_lab_informe`, `gjr_lab_carga` y los PDF en Storage |
| Defectos críticos | `dashboard_defectos_criticos.html` | `defectos` | `gjr_kv`: `gjr_defectos_dataset`, `gjr_defectos_calificacion` |
| Descarte | `descarte.html` | `descarte` | `gjr_kv`: `gjr_descarte_dataset` |
| Evaluación de productores | `evaluacion_productores.html` | `evaluacion` | tablas `gjr_eval_lote`, `gjr_eval_informe`; lee Liquidaciones y Defectos |
| Liquidaciones | `liquidaciones_app_v6.html` | `liqui_gjr` | `gjr_kv`: `jr_liq_v5`, `jr_precios_v1`, `jr_analytics_v1`, `jr_cotizaciones_v1`, `jr_clientes_gjr_v1` |
| Costeo operativo | `costeo_operativo.html` | `costeo` | tablas `gjr_costeo_lote`, `gjr_costeo_guia` y `gjr_costeo_config` (producción, operaciones, clientes, precios y tarifas: claves `completo_…`) |
| Metas de abastecimiento | `metas.html` | `metas`; para modificar, además `metas_editar` | tablas `gjr_metas_config` y `gjr_metas_proyeccion` (solo crecen: vale la última fila); lee Costeo operativo con la función `gjr_metas_ingresos`, que no devuelve costos |
| CRM | `crm.html` | `crm` | `gjr_kv`: `jr_crm_v1` |
| Divisas | `control_divisas.html` | `divisas` | `gjr_kv`: `jr_divisas_ops`, `gjr_tc_mercado_hist` |
| Viáticos | `viaticos.html` | `viaticos` | tabla `viaticos` |

`gjr.html` es la portada de GJR; `index.html`, el acceso y el índice. Las pantallas de Tropical Báez usan las tablas `erp_*`.

**Piezas comunes:** `acceso.js` (sesión y permisos, el primero del `<head>`), `compat.js` (navegadores antiguos), `estilo-gjr.css` y `carga.css` (después del `<style>` propio), `sync.js` (refuerzo del guardado en `gjr_kv`), `nav.js` y `marco.js` (menús, al final del `<body>`). Cada una explica su uso en la cabecera.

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
| `gjr_costeo_lote.datos` | `fuc`, `guia`, `productor`, `proveedor`, `packing`, `fecha`, `clp` | `kg_ingreso`, `kg_exportable`, `kg_descarte`, `kg_sobrepeso`, `mp`, `mo`, `flete`, `valor_descarte`, `mp_docs`, `mo_docs`, `flete_docs` |
| `gjr_costeo_guia.datos` | `guia`, `productor`, `clp`, `fecha`, `zonal` | `kg`, `jabas`, `destinatario`, `producto`, `variedad` |
| `completo_produccion` | `fuc`, `guia`, `pallet`, `operacion`, `contenedor`, `fecha_proceso` | `calibre`, `categoria`, `presentacion_kg`, `cajas`, `kg_producto_terminado`, `packing`, `situacion`, `dias_camara` |
| `completo_operaciones` | `operacion`, `contenedor`, `booking`, `dam`, `cliente`, `etd` | `season`, `semana`, `producto`, `packing`, `pallets`, `kg_exportable`, `puerto_descarga` |
| `completo_costeo_operaciones` | `operacion`, `contenedor`, `cliente` | `venta_usd`, `nota_credito_usd`, `costo_…_usd`, `costo_total_usd`, `resultado_explotacion_usd`, `utilidad_antes_ir_usd` |
| `gjr_descarte_dataset.raw` [ ] | `opr`, `guia`, `proveedor`, `semana`, `fecha` | `kg_ingresados`, `kg_descarte`, `pct_descarte`, `precio`, `total_soles`, `comprador`, `responsable` |
| `gjr_descarte_dataset.ingresos` [ ] | `opr`, `guia`, `proveedor`, `semana`, `fecha` | `kg_guia`, `kg_planta`, `diferencia_kg`, `precio_campo`, `total_campo`, `precio_flete`, `total_flete` |
| `gjr_defectos_dataset` [ ] | `fucs[]`, `fuc_details[]` {`fuc`, `razon_social`, `proveedor`}, `contenedor` | `cliente`, `operacion`, `pallet`, `kg_neto`, `defecto_critico` |
| `gjr_eval_lote` | `lote`, `guia`, `productor`, `semana`, `campana`, `planta` | `kg_ingresados`, `kg_cat1`, `kg_cat2`, `kg_descarte`, `sobrepeso`, `calibres` |
| `gjr_lab_informe.datos` | `cod_traza`, `codigo_informe`, `codigo_muestra`, `fecha_muestreo`, `origen` | `producto`, `laboratorio`, `cadmio`, `detecciones` |

**Cuidado al cruzar lotes:**

- La **guía de remisión** es la clave más fiable: está en Costeo, Liquidaciones, Descarte y Evaluación. Compárala por serie y número (`EG07-00001407`); en algunos registros viene con «N°» delante o sin ceros.
- El **FUC lo numera cada planta a su manera** (`6735`, `PHJ-000086`, `SF-0012`, `26TT-6735`). No enlaces por el número suelto: `SF-0086` y `PHJ-000086` son lotes distintos. Usa planta y número, o la guía.
- Productor y proveedor: compara sin tildes, mayúsculas ni forma societaria. Si hay duda, enséñala; no los unas por tu cuenta.
- Muestra siempre cuántos registros quedaron sin enlazar.

## Base de datos

Si tu sesión no tiene el conector de Supabase, trabaja con lo descrito arriba; no pidas claves. Para datos nuevos hay dos caminos.

- **Sin cambiar la base:** una clave nueva en `gjr_kv` (`{id, datos: {value, by, at}}`), con el mismo bloque «GJR CLOUD SYNC» que usa `descarte.html` y `sync.js` después. La leen todos los usuarios de la plataforma y se guarda entera cada vez: sirve para listas pequeñas y nada confidencial. En Costeo, `db.doc('config/<nombre>')` guarda en `gjr_costeo_config`, solo para sus usuarios.
- **Con tabla propia** (listas grandes, varias personas a la vez o acceso restringido): deja el SQL en `sql/AAAA-MM-DD_nombre.sql` y pide a Gerencia que lo aplique **antes** de publicar la página que lo usa. Siempre con RLS activado, permisos solo para `authenticated`, política por función (`gjr_costeo_puede()` es el modelo) y autor y fecha en cada fila. No borres ni renombres columnas en uso.

## Pantalla nueva

1. Parte de un módulo parecido. `<head>`: `acceso.js`, `compat.js`, librerías, estilo propio, `estilo-gjr.css`, `carga.css`. Final del `<body>`: `nav.js`, `marco.js`.
2. Añádela a `nav.js`, `marco.js` (menú y `PROPIAS`), la tarjeta de `gjr.html` y el índice de `index.html`.
3. Su permiso va en `MODULO` (y `ROL_MODULO` si es restringida) de `acceso.js`: necesita visto bueno. Ocultar un botón no protege un dato; lo protege la política de la base.

## Aspecto

Verde `#1B5E20`, ámbar `#F9A825`, fondo `#EFF2ED`; DM Serif Display en títulos y DM Sans en el resto. Cabecera verde con el logotipo, tarjetas blancas, botones sobrios y sin emojis. En GJR, miles con coma y decimales con punto (`1,234.50`). Tiene que verse bien en móvil y funcionar en un iPad antiguo (iOS 12: evita `?.`, `??` y `replaceAll`).

## Costeo operativo

El programa nació en Claude y está integrado por bloques dentro de `costeo_operativo.html`: `core` (lectura y cálculo) y `ui` (pantalla) son el programa; `nube` lo conecta con la base, `copia` carga el archivo de «Exportar XML completo» (raíz `costeo_gjr`; también acepta el de solo materia prima, `costeo_materia_prima`), `ajustes` corrige dos fallos y `completo` enseña Producción, Clientes, Operaciones, Precios de Venta, Tarifas, Materiales de empaque y Dashboard con lo que trae ese archivo, solo para consulta: son las pestañas del programa, en su mismo orden. **Actualizar los datos no necesita tocar el código:** se sube el archivo con «Subir XML completo», el botón general de la cabecera de Costeo operativo. Los lotes y guías se suman a lo que hay; las demás secciones se sustituyen enteras.

Para traer una versión nueva del programa: sustituye `core`, `ui`, sus estilos y el HTML del cuerpo por los nuevos; conserva `nube`, `copia`, `ajustes`, la cabecera y los menús; quita de `completo` las pantallas que el programa ya traiga; y deja `const ZONALES = CosteoNube.zonales;`, porque los nombres no pueden estar en este repositorio. Comprueba que las cifras de Reportes no cambian salvo que sea lo buscado.

**Cada vez que publiques un cambio en `costeo_operativo.html`, cambia su `<meta name="version">`** (`AAAA-MM-DD.n`): con ella, quien tenga guardada la página anterior pasa solo a la nueva.

## Antes de publicar, comprueba

- La página abre sin errores en la consola, en ordenador y a 390 px de ancho.
- Lo guardado sigue ahí al recargar, y otro usuario lo ve.
- Sin conexión avisa y no pierde lo escrito.
- Los totales cuadran con los de antes del cambio.
