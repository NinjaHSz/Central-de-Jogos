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

/** Slug de um pacote gerado por IA; a migração 0002 só aceita este formato. */
export function newPackSlug(): string {
  return `ai-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

/**
 * Grava o pacote gerado no baralho do Supabase. Sem chaves (ou sem a migração
 * 0002 rodada) o pacote vale só para esta partida e devolve 'local'.
 */
export async function saveGeneratedPack(pack: Pack): Promise<'saved' | 'local'> {
  if (!supabase) return 'local'
  try {
    const { error } = await supabase.rpc('create_generated_pack', {
      p_slug: pack.slug,
      p_name: pack.name,
      p_words: pack.words,
    })
    return error ? 'local' : 'saved'
  } catch {
    return 'local'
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
