-- ══════════════════════════════════════════════════════════════
-- Evaluación de Proveedores (evaluacion_productores.html)
-- El proveedor de cada lote está en Costeo operativo. Esta función se
-- lo da a quien tiene Evaluación y no tiene Costeo: el lote, la guía,
-- la fecha, el packing, el productor y el proveedor, sin costos ni
-- precios. No crea ni cambia ninguna tabla.
-- La pantalla funciona también sin ella: quien entra a Costeo ya la ve
-- por proveedor, y quien no, por productor, como era hasta ahora.
-- Aplicar con el visto bueno de Gerencia.
-- ══════════════════════════════════════════════════════════════
begin;

create or replace function public.gjr_eval_proveedores() returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not exists (select 1 from erp_usuario u
    where u.id = erp_usuario_actual() and u.activo and u.rol in ('GERENCIA', 'OPERACIONES')
      and (u.modulos is null or 'evaluacion' = any(u.modulos))) then
    raise exception 'Tu usuario no tiene permiso para ver Evaluación de Proveedores' using errcode = '42501';
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'fuc', datos->>'fuc', 'guia', datos->>'guia', 'fecha', datos->>'fecha', 'packing', datos->>'packing',
      'productor', datos->>'productor', 'proveedor', datos->>'proveedor') order by clave)
    from gjr_costeo_lote), '[]'::jsonb);
end $$;

revoke all on function public.gjr_eval_proveedores() from public, anon;
grant execute on function public.gjr_eval_proveedores() to authenticated;

commit;
