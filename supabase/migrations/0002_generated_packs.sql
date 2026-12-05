-- Pacotes gerados por IA entram nas mesmas tabelas do baralho embutido, com
-- slug ai-xxxx e sort 100 (depois dos pacotes oficiais). A gravação passa por
-- esta função para o anon não poder escrever nas tabelas diretamente.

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
  total int := coalesce(array_length(p_words, 1), 0);
  item text;
begin
  if p_slug is null or p_slug !~ '^ai-[a-z0-9]{4,16}$' then
    raise exception 'slug invalido';
  end if;
  if p_name is null or length(btrim(p_name)) < 2 or length(p_name) > 30 then
    raise exception 'titulo invalido';
  end if;
  if total < 5 or total > 40 then
    raise exception 'lista de palavras invalida';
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

grant execute on function public.create_generated_pack(text, text, text[]) to anon, authenticated;
