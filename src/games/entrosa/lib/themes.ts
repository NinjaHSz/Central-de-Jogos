import type { Pack } from '../data/packs'
import { supabase } from './supabase'
import { newPackSlug, type SavePackResult } from './store'

// Temas no Supabase: o modal "Ver temas" cria, renomeia, troca palavras e apaga
// pelo RPC save_pack/delete_pack (migração 0005). Tema oficial (sort < 100) pode
// ser editado, mas o banco recusa apagar.

const NAME_MAX = 30
const WORD_MAX = 40
const WORDS_MAX = 40

/** Nome do tema no formato que o banco aceita: sem espaços nas pontas, até 30. */
export function cleanName(name: string): string {
  return name.trim().slice(0, NAME_MAX)
}

/** Tira espaços, corta no limite, descarta vazias e repetidas. */
export function cleanWords(words: readonly string[]): string[] {
  const seen = new Set<string>()
  const list: string[] = []
  for (const value of words) {
    const word = value.trim().slice(0, WORD_MAX)
    const key = word.toLowerCase()
    if (word.length === 0 || seen.has(key)) continue
    seen.add(key)
    list.push(word)
    if (list.length >= WORDS_MAX) break
  }
  return list
}

/** Monta o pacote de um tema novo; null quando o nome ou as palavras não servem. */
export function makeTheme(
  current: readonly Pack[],
  name: string,
  words: readonly string[],
): Pack | null {
  const title = cleanName(name)
  const list = cleanWords(words)
  if (title.length < 2 || list.length === 0) return null
  return {
    slug: newPackSlug(title, current.map((pack) => pack.slug)),
    name: title,
    words: list,
  }
}

async function call(
  name: 'save_pack' | 'delete_pack',
  args: Record<string, unknown>,
): Promise<SavePackResult> {
  if (!supabase) {
    return {
      ok: false,
      reason: 'Supabase não está configurado neste build (faltam VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY).',
    }
  }
  try {
    const { error } = await supabase.rpc(name, args)
    if (!error) return { ok: true }
    const code = error.code ? ` (${error.code})` : ''
    return { ok: false, reason: `${error.message || 'o Supabase recusou a mudança'}${code}` }
  } catch (problem) {
    return {
      ok: false,
      reason:
        problem instanceof Error ? `falha de rede: ${problem.message}` : 'falha de rede ao salvar.',
    }
  }
}

/** Cria ou atualiza o tema (nome + lista de palavras) no banco. */
export function saveTheme(pack: Pack): Promise<SavePackResult> {
  return call('save_pack', {
    p_slug: pack.slug,
    p_name: pack.name,
    p_words: cleanWords(pack.words),
  })
}

/** Apaga o tema; o banco recusa tema oficial. */
export async function removeTheme(slug: string): Promise<SavePackResult> {
  const result = await call('delete_pack', { p_slug: slug })
  if (result.ok) return result
  if (result.reason.includes('tema oficial')) {
    return {
      ok: false,
      reason: 'Tema oficial não pode ser apagado. Renomear e trocar palavras vale para todo mundo.',
    }
  }
  return result
}
