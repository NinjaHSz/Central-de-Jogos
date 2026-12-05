-- Entrosa: baralho de palavras e placar por turma.
-- Seed gerado a partir de src/data/packs.ts (6 pacotes, 132 palavras).
-- Rode este arquivo inteiro no SQL Editor do Supabase.

create table if not exists public.packs (
  slug text primary key,
  name text not null,
  sort int not null default 0
);

create table if not exists public.words (
  id bigint generated always as identity primary key,
  pack_slug text not null references public.packs (slug) on delete cascade,
  word text not null,
  unique (pack_slug, word)
);

create table if not exists public.rounds (
  id bigint generated always as identity primary key,
  group_code text not null,
  pack_slug text not null,
  players int not null,
  entrosas int not null,
  caught boolean not null,
  guess_correct boolean not null,
  created_at timestamptz not null default now()
);

create index if not exists rounds_group_idx on public.rounds (group_code);

alter table public.packs enable row level security;
alter table public.words enable row level security;
alter table public.rounds enable row level security;

drop policy if exists "packs are public" on public.packs;
create policy "packs are public" on public.packs for select using (true);

drop policy if exists "words are public" on public.words;
create policy "words are public" on public.words for select using (true);

-- rounds não tem policy: leitura e escrita só pelas funções abaixo.
revoke all on public.rounds from anon, authenticated;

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

  insert into public.rounds (group_code, pack_slug, players, entrosas, caught, guess_correct)
  values (btrim(p_group), p_pack, p_players, p_entrosas, coalesce(p_caught, false), coalesce(p_guess_correct, false));
end;
$$;

grant execute on function public.record_round(text, text, int, int, boolean, boolean) to anon, authenticated;

create or replace function public.group_rounds(p_group text)
returns table (rounds bigint, crew_wins bigint, entrosa_wins bigint, last_played timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select count(*) as rounds,
         count(*) filter (where caught) as crew_wins,
         count(*) filter (where not caught) as entrosa_wins,
         max(created_at) as last_played
  from public.rounds
  where group_code = btrim(coalesce(p_group, ''));
$$;

grant execute on function public.group_rounds(text) to anon, authenticated;

insert into public.packs (slug, name, sort) values
  ('comida', 'Comida', 0),
  ('lugares', 'Lugares', 1),
  ('filmes', 'Filmes e séries', 2),
  ('objetos', 'Objetos', 3),
  ('profissoes', 'Profissões', 4),
  ('brasil', 'Brasil', 5)
on conflict (slug) do update set name = excluded.name, sort = excluded.sort;

insert into public.words (pack_slug, word) values
  ('comida', 'pastel'),
  ('comida', 'feijoada'),
  ('comida', 'sushi'),
  ('comida', 'brigadeiro'),
  ('comida', 'pizza'),
  ('comida', 'coxinha'),
  ('comida', 'açaí'),
  ('comida', 'churrasco'),
  ('comida', 'pão de queijo'),
  ('comida', 'tapioca'),
  ('comida', 'lasanha'),
  ('comida', 'sorvete'),
  ('comida', 'pipoca'),
  ('comida', 'hambúrguer'),
  ('comida', 'café'),
  ('comida', 'caipirinha'),
  ('comida', 'bolo de cenoura'),
  ('comida', 'moqueca'),
  ('comida', 'hot dog'),
  ('comida', 'acarajé'),
  ('comida', 'chocolate'),
  ('comida', 'limonada'),
  ('comida', 'omelete'),
  ('comida', 'cuscuz'),
  ('lugares', 'praia'),
  ('lugares', 'aeroporto'),
  ('lugares', 'academia'),
  ('lugares', 'supermercado'),
  ('lugares', 'cinema'),
  ('lugares', 'escola'),
  ('lugares', 'hospital'),
  ('lugares', 'farmácia'),
  ('lugares', 'parque'),
  ('lugares', 'praça'),
  ('lugares', 'banheiro'),
  ('lugares', 'elevador'),
  ('lugares', 'metrô'),
  ('lugares', 'rodoviária'),
  ('lugares', 'hotel'),
  ('lugares', 'museu'),
  ('lugares', 'estádio'),
  ('lugares', 'igreja'),
  ('lugares', 'restaurante'),
  ('lugares', 'estacionamento'),
  ('lugares', 'biblioteca'),
  ('lugares', 'zoológico'),
  ('lugares', 'boliche'),
  ('lugares', 'mar'),
  ('filmes', 'Titanic'),
  ('filmes', 'Harry Potter'),
  ('filmes', 'Stranger Things'),
  ('filmes', 'Round 6'),
  ('filmes', 'Pantanal'),
  ('filmes', 'Chaves'),
  ('filmes', 'Toy Story'),
  ('filmes', 'Shrek'),
  ('filmes', 'Vingadores'),
  ('filmes', 'Game of Thrones'),
  ('filmes', 'Breaking Bad'),
  ('filmes', 'O Rei Leão'),
  ('filmes', 'Senhor dos Anéis'),
  ('filmes', 'Homem-Aranha'),
  ('filmes', 'Dragon Ball'),
  ('filmes', 'Black Mirror'),
  ('filmes', 'Velozes e Furiosos'),
  ('filmes', 'Cidade de Deus'),
  ('filmes', 'A Grande Família'),
  ('filmes', 'De Volta para o Futuro'),
  ('objetos', 'guarda-chuva'),
  ('objetos', 'chuveiro'),
  ('objetos', 'escova de dentes'),
  ('objetos', 'controle remoto'),
  ('objetos', 'carregador'),
  ('objetos', 'meia'),
  ('objetos', 'tênis'),
  ('objetos', 'mochila'),
  ('objetos', 'chave'),
  ('objetos', 'carteira'),
  ('objetos', 'óculos'),
  ('objetos', 'fone de ouvido'),
  ('objetos', 'travesseiro'),
  ('objetos', 'espelho'),
  ('objetos', 'panela'),
  ('objetos', 'vassoura'),
  ('objetos', 'tesoura'),
  ('objetos', 'caneta'),
  ('objetos', 'garrafa'),
  ('objetos', 'almofada'),
  ('objetos', 'chave de fenda'),
  ('objetos', 'isqueiro'),
  ('objetos', 'relógio'),
  ('objetos', 'máquina de lavar'),
  ('profissoes', 'professor'),
  ('profissoes', 'bombeiro'),
  ('profissoes', 'dentista'),
  ('profissoes', 'advogado'),
  ('profissoes', 'padeiro'),
  ('profissoes', 'motorista'),
  ('profissoes', 'cozinheiro'),
  ('profissoes', 'policial'),
  ('profissoes', 'astronauta'),
  ('profissoes', 'músico'),
  ('profissoes', 'garçom'),
  ('profissoes', 'cabeleireiro'),
  ('profissoes', 'veterinário'),
  ('profissoes', 'programador'),
  ('profissoes', 'jornalista'),
  ('profissoes', 'ator'),
  ('profissoes', 'eletricista'),
  ('profissoes', 'enfermeiro'),
  ('profissoes', 'piloto'),
  ('profissoes', 'entregador'),
  ('brasil', 'carnaval'),
  ('brasil', 'futebol'),
  ('brasil', 'samba'),
  ('brasil', 'sertanejo'),
  ('brasil', 'funk'),
  ('brasil', 'festa junina'),
  ('brasil', 'mototáxi'),
  ('brasil', 'botequim'),
  ('brasil', 'churrascaria'),
  ('brasil', 'vaquejada'),
  ('brasil', 'capoeira'),
  ('brasil', 'feira livre'),
  ('brasil', 'novela'),
  ('brasil', 'guaraná'),
  ('brasil', 'Cristo Redentor'),
  ('brasil', 'Amazônia'),
  ('brasil', 'cerrado'),
  ('brasil', 'futevôlei'),
  ('brasil', 'farofa'),
  ('brasil', 'carreta')
on conflict (pack_slug, word) do nothing;
