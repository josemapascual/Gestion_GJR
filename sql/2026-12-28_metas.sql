-- ══════════════════════════════════════════════════════════════
-- Metas de abastecimiento (metas.html)
-- Ver: Gerencia y Operaciones con el módulo «metas».
-- Modificar metas y cargar proyecciones: además, «metas_editar».
-- Quien no tiene lista de módulos (modulos vacío) tiene los dos.
-- Las dos tablas solo crecen: cada cambio es una fila nueva con autor
-- y fecha, y vale la última. Así nunca se pierde una versión anterior.
-- Aplicar ANTES de publicar metas.html, con el visto bueno de Gerencia.
-- ══════════════════════════════════════════════════════════════
begin;

create or replace function public.gjr_metas_puede() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from erp_usuario u
    where u.id = erp_usuario_actual() and u.activo and u.rol in ('GERENCIA', 'OPERACIONES')
      and (u.modulos is null or 'metas' = any(u.modulos)))
$$;

create or replace function public.gjr_metas_puede_editar() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from erp_usuario u
    where u.id = erp_usuario_actual() and u.activo and u.rol in ('GERENCIA', 'OPERACIONES')
      and (u.modulos is null or ('metas' = any(u.modulos) and 'metas_editar' = any(u.modulos))))
$$;

create table public.gjr_metas_config (
  id bigint generated always as identity primary key,
  clave text not null check (clave in ('campana', 'plantilla')),
  datos jsonb not null,
  creado_por uuid default erp_usuario_actual(),
  creado_en timestamptz not null default now()
);
comment on table public.gjr_metas_config is 'Metas de la campaña (clave campana) y plantilla de Excel (clave plantilla). Vale la fila de mayor id de cada clave.';

create table public.gjr_metas_proyeccion (
  id bigint generated always as identity primary key,
  ingeniero text not null check (length(ingeniero) between 1 and 80),
  actualizado date not null,
  filas jsonb not null check (jsonb_typeof(filas) = 'array'),
  archivo text,
  creado_por uuid default erp_usuario_actual(),
  creado_en timestamptz not null default now()
);
comment on table public.gjr_metas_proyeccion is 'Proyecciones semanales de cada ingeniero, un registro por Excel cargado. Vale el último; los anteriores sirven para medir el cumplimiento.';
create index gjr_metas_proyeccion_ing on public.gjr_metas_proyeccion (ingeniero, id desc);

alter table public.gjr_metas_config enable row level security;
alter table public.gjr_metas_proyeccion enable row level security;
revoke all on public.gjr_metas_config, public.gjr_metas_proyeccion from anon, authenticated;
grant select, insert on public.gjr_metas_config, public.gjr_metas_proyeccion to authenticated;

create policy p_metas_config_ver on public.gjr_metas_config for select to authenticated using ((select gjr_metas_puede()));
create policy p_metas_config_nueva on public.gjr_metas_config for insert to authenticated
  with check ((select gjr_metas_puede_editar()) and creado_por = erp_usuario_actual());
create policy p_metas_proy_ver on public.gjr_metas_proyeccion for select to authenticated using ((select gjr_metas_puede()));
create policy p_metas_proy_nueva on public.gjr_metas_proyeccion for insert to authenticated
  with check ((select gjr_metas_puede_editar()) and creado_por = erp_usuario_actual());

-- Ingresos reales: se leen de Costeo operativo, sin copiarlos y sin costos ni precios,
-- para que los vea también quien tiene Metas pero no Costeo.
create or replace function public.gjr_metas_ingresos(p_desde date, p_hasta date) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not gjr_metas_puede() then
    raise exception 'Tu usuario no tiene permiso para ver Metas' using errcode = '42501';
  end if;
  return (
    with prod as (
      select f->>2 as fuc, f->>7 as cal, sum((f->>12)::numeric) as kg
      from gjr_costeo_config, jsonb_array_elements(datos->'filas') f
      where clave = 'completo_produccion' and f->>0 >= p_desde::text group by 1, 2),
    cal as (select fuc, jsonb_object_agg(cal, kg) as calibres from prod where cal is not null group by 1),
    lote as (select datos d from gjr_costeo_lote where datos->>'fecha' between p_desde::text and p_hasta::text),
    guia as (select datos d from gjr_costeo_guia where datos->>'fecha' between p_desde::text and p_hasta::text)
    select jsonb_build_object(
      'lotes', coalesce((select jsonb_agg(jsonb_build_object(
          'fuc', l.d->>'fuc', 'guia', l.d->>'guia', 'fecha', l.d->>'fecha', 'ingeniero', g.d->>'zonal',
          'modalidad', l.d->>'modalidad', 'variedad', l.d->>'variedad', 'kg', (l.d->>'kg_ingreso')::numeric,
          'exportable', (l.d->>'kg_exportable')::numeric, 'descarte', (l.d->>'kg_descarte')::numeric, 'calibres', c.calibres)
          order by l.d->>'fecha', l.d->>'fuc')
        from lote l
        left join lateral (select d from guia where guia.d->>'guia' = l.d->>'guia' limit 1) g on true
        left join cal c on c.fuc = l.d->>'fuc'), '[]'::jsonb),
      'guias', coalesce((select jsonb_agg(jsonb_build_object('guia', g.d->>'guia', 'fecha', g.d->>'fecha',
          'ingeniero', g.d->>'zonal', 'kg', (g.d->>'kg')::numeric) order by g.d->>'fecha')
        from guia g where not exists (select 1 from lote l where l.d->>'guia' = g.d->>'guia')), '[]'::jsonb)));
end $$;

revoke all on function public.gjr_metas_puede(), public.gjr_metas_puede_editar(), public.gjr_metas_ingresos(date, date) from public, anon;
grant execute on function public.gjr_metas_puede(), public.gjr_metas_puede_editar(), public.gjr_metas_ingresos(date, date) to authenticated;

commit;
