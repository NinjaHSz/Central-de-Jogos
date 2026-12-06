-- Pacotes gerados por IA passam a usar slug legível tirado do título
-- ("praia-com-os-primos"), igual aos pacotes oficiais, em vez do ai-xxxx.
-- O freio de volume deixa de olhar o prefixo do slug e conta pela coluna sort
-- (100 = pacote gerado). Pacotes oficiais continuam protegidos: um slug que já
-- pertence a eles é recusado, ninguém renomeia "comida" por acidente.

create or replace function public.create_generated_pack(
  p_slug text,
  p_name text,
  p_words text[]
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  janela constant interval := interval '10 minutes';
  teto_janela constant int := 10;
  teto_total constant int := 2000;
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
  if total < 5 or total > 40 then
    raise exception 'lista de palavras invalida';
  end if;

  if exists (select 1 from public.packs p where p.slug = p_slug and p.sort < 100) then
    raise exception 'slug de pacote oficial';
  end if;

  -- Slug gerado já existente é reenvio do mesmo pacote: deixa passar, só não conta.
  if not exists (select 1 from public.packs p where p.slug = p_slug) then
    if (
      select count(*) from public.packs p
      where p.sort = 100
        and p.created_at > now() - janela
    ) >= teto_janela then
      raise exception 'muitos pacotes criados agora, tente em alguns minutos';
    end if;

    if (
      select count(*) from public.packs p
      where p.sort = 100
    ) >= teto_total then
      raise exception 'limite de pacotes gerados atingido';
    end if;
  end if;

  insert into public.packs (slug, name, sort)
  values (p_slug, btrim(p_name), 100)
  on conflict (slug) do update set name = excluded.name;

  foreach item in array p_words loop
    item := btrim(item);
    if length(item) between 1 and 40 then
      insert into public.words (pack_slug, word)
      values (p_slug, item)
      on conflict (pack_slug, word) do nothing;
    end if;
  end loop;
end;
$$;

revoke all on function public.create_generated_pack(text, text, text[]) from public;
grant execute on function public.create_generated_pack(text, text, text[]) to anon, authenticated;
