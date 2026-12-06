-- Temas de Quem sou eu? e A Resenha no Supabase.
--
-- Ficam em tabelas próprias, separadas do baralho do Entrosa: as acusações são
-- frases longas e não podem cair no meio das palavras. O app junta os temas do
-- banco com os pacotes embutidos; tema salvo com o mesmo slug do embutido
-- substitui o conteúdo oficial, apagar volta para o embutido.
--
-- Rode este arquivo inteiro no SQL Editor do Supabase.

create table if not exists public.game_packs (
  game text not null check (game ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  slug text not null,
  name text not null,
  sort int not null default 100,
  primary key (game, slug)
);

create table if not exists public.game_words (
  id bigint generated always as identity primary key,
  game text not null,
  pack_slug text not null,
  word text not null,
  unique (game, pack_slug, word),
  foreign key (game, pack_slug) references public.game_packs (game, slug) on delete cascade
);

create index if not exists game_words_pack_idx on public.game_words (game, pack_slug);

alter table public.game_packs enable row level security;
alter table public.game_words enable row level security;

drop policy if exists "game packs are public" on public.game_packs;
create policy "game packs are public" on public.game_packs for select using (true);

drop policy if exists "game words are public" on public.game_words;
create policy "game words are public" on public.game_words for select using (true);

create or replace function public.save_game_pack(
  p_game text,
  p_slug text,
  p_name text,
  p_items text[]
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  total int := coalesce(array_length(p_items, 1), 0);
  item text;
begin
  if p_game is null
    or length(p_game) < 2
    or length(p_game) > 40
    or p_game !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'jogo invalido';
  end if;
  if p_slug is null
    or length(p_slug) < 2
    or length(p_slug) > 40
    or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'slug invalido';
  end if;
  if p_name is null or length(btrim(p_name)) < 2 or length(p_name) > 30 then
    raise exception 'titulo invalido';
  end if;
  if total < 1 or total > 60 then
    raise exception 'lista de itens invalida';
  end if;

  insert into public.game_packs (game, slug, name, sort)
  values (p_game, p_slug, btrim(p_name), 100)
  on conflict (game, slug) do update set name = excluded.name;

  delete from public.game_words w
  where w.game = p_game
    and w.pack_slug = p_slug
    and w.word not in (select btrim(value) from unnest(p_items) as value);

  foreach item in array p_items loop
    item := btrim(item);
    if length(item) between 1 and 160 then
      insert into public.game_words (game, pack_slug, word)
      values (p_game, p_slug, item)
      on conflict (game, pack_slug, word) do nothing;
    end if;
  end loop;

  if not exists (
    select 1 from public.game_words w
    where w.game = p_game and w.pack_slug = p_slug
  ) then
    raise exception 'lista de itens invalida';
  end if;
end;
$$;

create or replace function public.delete_game_pack(p_game text, p_slug text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_game is null or length(p_game) < 2 or p_slug is null or length(p_slug) < 2 then
    raise exception 'tema invalido';
  end if;

  delete from public.game_words where game = p_game and pack_slug = p_slug;
  delete from public.game_packs where game = p_game and slug = p_slug;
end;
$$;

revoke all on function public.save_game_pack(text, text, text, text[]) from public;
revoke all on function public.delete_game_pack(text, text) from public;
grant execute on function public.save_game_pack(text, text, text, text[]) to anon, authenticated;
grant execute on function public.delete_game_pack(text, text) to anon, authenticated;
