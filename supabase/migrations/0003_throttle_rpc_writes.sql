-- Freio nas duas funções que o anon pode chamar por RPC. Sem login não existe
-- dono da requisição: o limite é por turma, por minuto e por volume total, o
-- suficiente para impedir que alguém com a URL encha as tabelas.
--
-- packs.created_at entra aqui só para contar quantos pacotes gerados nasceram
-- na última janela.

alter table public.packs
  add column if not exists created_at timestamptz not null default now();

create or replace function public.record_round(
  p_group text,
  p_pack text,
  p_players int,
  p_entrosas int,
  p_caught boolean,
  p_guess_correct boolean
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  janela constant interval := interval '1 minute';
  teto_turma constant int := 20;
  teto_geral constant int := 200;
begin
  if p_group is null or length(btrim(p_group)) < 2 or length(p_group) > 40 then
    raise exception 'nome da turma invalido';
  end if;
  if p_players < 3 or p_players > 12 then
    raise exception 'numero de jogadores invalido';
  end if;
  if p_entrosas < 1 or p_entrosas > 2 then
    raise exception 'numero de entrosas invalido';
  end if;
  if p_pack is null or length(p_pack) < 1 or length(p_pack) > 40 then
    raise exception 'pacote invalido';
  end if;

  if (
    select count(*) from public.rounds r
    where r.group_code = btrim(p_group)
      and r.created_at > now() - janela
  ) >= teto_turma then
    raise exception 'muitas rodadas para esta turma em pouco tempo';
  end if;

  if (
    select count(*) from public.rounds r
    where r.created_at > now() - janela
  ) >= teto_geral then
    raise exception 'muitas rodadas no servidor agora, tente em instantes';
  end if;

  insert into public.rounds (group_code, pack_slug, players, entrosas, caught, guess_correct)
  values (btrim(p_group), p_pack, p_players, p_entrosas, coalesce(p_caught, false), coalesce(p_guess_correct, false));
end;
$$;

revoke all on function public.record_round(text, text, int, int, boolean, boolean) from public;
grant execute on function public.record_round(text, text, int, int, boolean, boolean) to anon, authenticated;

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
  if p_slug is null or p_slug !~ '^ai-[a-z0-9]{4,16}$' then
    raise exception 'slug invalido';
  end if;
  if p_name is null or length(btrim(p_name)) < 2 or length(p_name) > 30 then
    raise exception 'titulo invalido';
  end if;
  if total < 5 or total > 40 then
    raise exception 'lista de palavras invalida';
  end if;

  -- Slug já existente é reenvio do mesmo pacote: deixa passar, só não conta.
  if not exists (select 1 from public.packs p where p.slug = p_slug) then
    if (
      select count(*) from public.packs p
      where left(p.slug, 3) = 'ai-'
        and p.created_at > now() - janela
    ) >= teto_janela then
      raise exception 'muitos pacotes criados agora, tente em alguns minutos';
    end if;

    if (
      select count(*) from public.packs p
      where left(p.slug, 3) = 'ai-'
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
