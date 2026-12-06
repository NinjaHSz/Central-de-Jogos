// Temas dos jogos novos no Supabase: mesmas ideias do Entrosa, mas separados
// por jogo (tabelas game_packs/game_words) para as acusações não caírem no
// baralho de palavras. Sem rede ou sem migração, vale o pacote embutido.
import type { Pack } from '../entrosa/data/packs'
import { supabase } from '../entrosa/lib/supabase'
import { newPackSlug, type SavePackResult } from '../entrosa/lib/store'

export type GameId = 'quem-sou-eu' | 'a-resenha'

/** Tamanho máximo de um item em cada jogo: palavra curta ou frase de acusação. */
export const MAX_ITEM_CHARS: Record<GameId, number> = {
  'quem-sou-eu': 40,
  'a-resenha': 140,
}

const NAME_MAX = 30
const ITEMS_MAX = 60

type PackRow = { slug: string; name: string; sort: number }
type WordRow = { pack_slug: string; word: string }

export function cleanName(name: string): string {
  return name.trim().slice(0, NAME_MAX)
}

/** Tira espaços, corta no limite do jogo, descarta vazias e repetidas. */
export function cleanItems(items: readonly string[], maxChars = MAX_ITEM_CHARS['a-resenha']): string[] {
  const seen = new Set<string>()
  const list: string[] = []
  for (const value of items) {
    const item = value.trim().slice(0, maxChars)
    const key = item.toLowerCase()
    if (item.length === 0 || seen.has(key)) continue
    seen.add(key)
    list.push(item)
    if (list.length >= ITEMS_MAX) break
  }
  return list
}

/** Monta o tema novo; null quando o nome ou os itens não servem. */
export function makeTheme(
  game: GameId,
  current: readonly Pack[],
  name: string,
  items: readonly string[],
): Pack | null {
  const title = cleanName(name)
  const list = cleanItems(items, MAX_ITEM_CHARS[game])
  if (title.length < 2 || list.length === 0) return null
  return {
    slug: newPackSlug(title, current.map((pack) => pack.slug)),
    name: title,
    words: list,
  }
}

const bySlug = (packs: readonly Pack[]) => new Map(packs.map((pack) => [pack.slug, pack]))

/**
 * Junta os temas do jogo com o baralho embutido. Tema do banco com o mesmo slug
 * substitui o oficial; os criados no app entram no fim.
 */
export async function loadThemes(game: GameId, fallback: readonly Pack[]): Promise<Pack[]> {
  if (!supabase) return fallback.slice()
  try {
    const [packsResult, wordsResult] = await Promise.all([
      supabase.from('game_packs').select('slug, name, sort').eq('game', game).order('sort'),
      supabase.from('game_words').select('pack_slug, word').eq('game', game),
    ])
    const packRows = packsResult.data as PackRow[] | null
    const wordRows = wordsResult.data as WordRow[] | null
    if (packsResult.error || wordsResult.error || !packRows?.length) return fallback.slice()

    const official = bySlug(fallback)
    const extras: Pack[] = []
    for (const row of packRows) {
      const words = (wordRows ?? [])
        .filter((word) => word.pack_slug === row.slug)
        .map((word) => word.word)
      if (words.length === 0) continue
      const pack: Pack = { slug: row.slug, name: row.name, words }
      if (official.has(pack.slug)) official.set(pack.slug, pack)
      else extras.push(pack)
    }
    return [...fallback.map((pack) => official.get(pack.slug) ?? pack), ...extras]
  } catch {
    return fallback.slice()
  }
}

async function call(name: 'save_game_pack' | 'delete_game_pack', args: Record<string, unknown>) {
  if (!supabase) {
    return {
      ok: false as const,
      reason: 'Supabase não está configurado neste build (faltam VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY).',
    }
  }
  try {
    const { error } = await supabase.rpc(name, args)
    if (!error) return { ok: true as const }
    const code = error.code ? ` (${error.code})` : ''
    return { ok: false as const, reason: `${error.message || 'o Supabase recusou o tema'}${code}` }
  } catch (problem) {
    return {
      ok: false as const,
      reason:
        problem instanceof Error ? `falha de rede: ${problem.message}` : 'falha de rede ao salvar.',
    }
  }
}

/** Cria/edita o tema do jogo (nome + itens) no banco. */
export function saveTheme(game: GameId, pack: Pack): Promise<SavePackResult> {
  return call('save_game_pack', {
    p_game: game,
    p_slug: pack.slug,
    p_name: pack.name,
    p_items: cleanItems(pack.words, MAX_ITEM_CHARS[game]),
  })
}

/** Apaga um tema criado no app; oficial do embutido não existe no banco. */
export async function removeTheme(game: GameId, slug: string): Promise<SavePackResult> {
  const result = await call('delete_game_pack', { p_game: game, p_slug: slug })
  if (result.ok) return result
  if (result.reason.includes('oficial')) {
    return { ok: false, reason: 'Tema oficial não pode ser apagado. Editar o conteúdo vale para todos.' }
  }
  return result
}
