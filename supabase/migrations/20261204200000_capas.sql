-- Capa dos cursos.
-- A imagem fica no bucket público "capas", para aparecer também na página
-- inicial, que é aberta a qualquer visitante. Só o servidor (service_role)
-- envia e apaga arquivos nele.

alter table public.courses add column if not exists cover_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('capas', 'capas', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
