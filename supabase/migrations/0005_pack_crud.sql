-- CRUD de temas pelo app ("Ver temas"). A escrita continua só por função
-- security definer: o anon não toca nas tabelas direto.
--
-- save_pack serve para criar, renomear e trocar a lista de palavras: o pacote
-- vira upsert e as palavras que não vieram no array são apagadas.
-- delete_pack apaga só pacote criado no app (sort 100). Tema oficial (sort < 100)
-- é recusado: some o baralho seed para todo mundo e não tem como desfazer.

create or replace function public.save_pack(
  p_slug text,
  p_name text,
  p_words text[]
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  total int := coalesce(array_length(p_words, 1), 0);
  item text;
begin
  if p_slug is null
    or length(p_slug) < 2
    or length(p_slug) > 40
    or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'slug invalido';
  end if;
  if p_name is null or length(btrim(p_name)) < 2 or length(p_name) > 30 then
    raise exception 'titulo invalido';
  end if;
  if total < 1 or total > 40 then
    raise exception 'lista de palavras invalida';
  end if;

  insert into public.packs (slug, name, sort)
  values (p_slug, btrim(p_name), 100)
  on conflict (slug) do update set name = excluded.name;

  delete from public.words w
  where w.pack_slug = p_slug
    and w.word not in (select btrim(value) from unnest(p_words) as value);

  foreach item in array p_words loop
    item := btrim(item);
    if length(item) between 1 and 40 then
      insert into public.words (pack_slug, word)
      values (p_slug, item)
      on conflict (pack_slug, word) do nothing;
    end if;
  end loop;

  if not exists (select 1 from public.words w where w.pack_slug = p_slug) then
    raise exception 'lista de palavras invalida';
  end if;
end;
$$;

create or replace function public.delete_pack(p_slug text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_slug is null or length(p_slug) < 2 then
    raise exception 'slug invalido';
  end if;
  if exists (select 1 from public.packs p where p.slug = p_slug and p.sort < 100) then
    raise exception 'tema oficial nao pode ser apagado';
  end if;

  delete from public.words where pack_slug = p_slug;
  delete from public.packs where slug = p_slug;
end;
$$;

revoke all on function public.save_pack(text, text, text[]) from public;
revoke all on function public.delete_pack(text) from public;
grant execute on function public.save_pack(text, text, text[]) to anon, authenticated;
grant execute on function public.delete_pack(text) to anon, authenticated;
