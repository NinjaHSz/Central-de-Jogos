import { PACKS, type Pack } from '../data/packs'
import { supabase } from './supabase'

export type GroupScore = {
  rounds: number
  crewWins: number
  entrosaWins: number
}

type PackRow = { slug: string; name: string }
type WordRow = { pack_slug: string; word: string }

/**
 * Tenta o baralho do Postgres e cai para o pacote embutido em qualquer erro
 * (sem chaves, rede, tabela vazia). A partida nunca depende do Supabase.
 */
export async function loadPacks(): Promise<Pack[]> {
  if (!supabase) return PACKS
  try {
    const [packsResult, wordsResult] = await Promise.all([
      supabase.from('packs').select('slug, name').order('sort', { ascending: true }),
      supabase.from('words').select('pack_slug, word'),
    ])
    const packRows = packsResult.data as PackRow[] | null
    const wordRows = wordsResult.data as WordRow[] | null
    if (packsResult.error || wordsResult.error || !packRows?.length || !wordRows?.length) return PACKS
    const packs = packRows
      .map((pack) => ({
        slug: pack.slug,
        name: pack.name,
        words: wordRows.filter((row) => row.pack_slug === pack.slug).map((row) => row.word),
      }))
      .filter((pack) => pack.words.length > 0)
    return packs.length > 0 ? packs : PACKS
  } catch {
    return PACKS
  }
}

/**
 * Slug legível tirado do título ("Praia com os primos" -> praia-com-os-primos),
 * no mesmo formato dos pacotes oficiais. A migração 0004 aceita [a-z0-9-] até
 * 40 caracteres; se o slug já existe, ganha um número no fim.
 */
export function newPackSlug(title: string, taken: readonly string[] = []): string {
  const base = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, 40)
    .replace(/-+$/, '')
  const root = base.length >= 2 ? base : `tema-${Date.now().toString(36).slice(-4)}`
  const used = new Set(taken)
  if (!used.has(root)) return root
  for (let index = 2; index < 1000; index += 1) {
    const slug = `${root}-${index}`
    if (!used.has(slug)) return slug
  }
  return `${root}-${Date.now().toString(36).slice(-5)}`
}

export type SavePackResult = { ok: true } | { ok: false; reason: string }

/**
 * Grava o pacote gerado no baralho do Supabase. Sem chaves (ou se a função
 * recusar o pacote) o pacote vale só para esta partida, e quem chamou recebe o
 * motivo real da falha para mostrar ao jogador.
 */
export async function saveGeneratedPack(pack: Pack): Promise<SavePackResult> {
  if (!supabase) {
    return {
      ok: false,
      reason: 'Supabase não está configurado neste build (faltam VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY).',
    }
  }
  try {
    const { error } = await supabase.rpc('create_generated_pack', {
      p_slug: pack.slug,
      p_name: pack.name,
      p_words: pack.words,
    })
    if (!error) return { ok: true }
    const code = error.code ? ` (${error.code})` : ''
    return { ok: false, reason: `${error.message || 'o Supabase recusou o pacote'}${code}` }
  } catch (problem) {
    return {
      ok: false,
      reason:
        problem instanceof Error ? `falha de rede: ${problem.message}` : 'falha de rede ao salvar.',
    }
  }
}

export type RoundRecord = {
  group: string
  pack: string
  players: number
  entrosas: number
  caught: boolean
  guessCorrect: boolean
}

/** Grava a rodada sem bloquear a partida: falha de rede é silenciosa. */
export async function recordRound(record: RoundRecord): Promise<void> {
  if (!supabase) return
  try {
    await supabase.rpc('record_round', {
      p_group: record.group,
      p_pack: record.pack,
      p_players: record.players,
      p_entrosas: record.entrosas,
      p_caught: record.caught,
      p_guess_correct: record.guessCorrect,
    })
  } catch {
    // Placar remoto é um extra; o placar local já está correto.
  }
}

export async function groupScore(group: string): Promise<GroupScore | null> {
  if (!supabase || group.trim().length < 2) return null
  try {
    const { data, error } = await supabase.rpc('group_rounds', { p_group: group.trim() })
    if (error) return null
    const row = (Array.isArray(data) ? data[0] : data) as
      | { rounds?: number; crew_wins?: number; entrosa_wins?: number }
      | undefined
    if (!row) return null
    return {
      rounds: Number(row.rounds ?? 0),
      crewWins: Number(row.crew_wins ?? 0),
      entrosaWins: Number(row.entrosa_wins ?? 0),
    }
  } catch {
    return null
  }
}
