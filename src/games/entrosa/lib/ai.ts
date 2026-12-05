// Pacotes de palavras gerados por IA.
//
// A chave da OpenRouter nunca vai para o navegador: quem conversa com a API é
// o servidor do Vite em desenvolvimento (/api/generate) e a função
// generate-pack do Supabase quando o app está publicado.

import {
  DEFAULT_WORD_COUNT,
  MAX_DESCRIPTION,
  MAX_TITLE,
  MAX_WORDS,
  MIN_WORDS,
} from '../../../../supabase/functions/_shared/limits.ts'

export { DEFAULT_WORD_COUNT, MAX_DESCRIPTION, MAX_TITLE, MAX_WORDS, MIN_WORDS }

/** Opções do seletor, todas dentro de MIN_WORDS..MAX_WORDS. */
export const WORD_COUNT_OPTIONS = [10, 15, 20, 30] as const

export type GenerateInput = {
  title: string
  description: string
  count: number
}

function endpoint(): { url: string; headers: Record<string, string> } {
  const json = { 'Content-Type': 'application/json' }
  const url = import.meta.env.VITE_SUPABASE_URL
  if (import.meta.env.DEV || !url) return { url: '/api/generate', headers: json }

  // A função é publicada com verificação de JWT: a chave anon vai no apikey
  // e no Authorization, como manda o gateway do Supabase.
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY ?? ''
  return {
    url: `${url.replace(/\/+$/, '')}/functions/v1/generate-pack`,
    headers: { ...json, apikey: key, Authorization: `Bearer ${key}` },
  }
}

/** A IA às vezes embrulha o JSON em ``` ou escreve um texto antes: releva. */
function parseLoose(raw: string): unknown {
  const text = raw.replace(/```[a-z]*/gi, '').trim()
  const first = text.indexOf('{')
  const last = text.lastIndexOf('}')
  if (first >= 0 && last > first) {
    try {
      return JSON.parse(text.slice(first, last + 1))
    } catch {
      // tenta o formato de lista abaixo
    }
  }
  const open = text.indexOf('[')
  const close = text.lastIndexOf(']')
  if (open >= 0 && close > open) {
    try {
      return JSON.parse(text.slice(open, close + 1))
    } catch {
      // cai no texto puro
    }
  }
  return text.split(/[\n,]+/)
}

function asList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string')
  if (typeof value === 'string') return value.split(/[\n,]+/)
  return []
}

function key(word: string): string {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/**
 * Transforma a resposta da IA em palavras jogáveis: sem vazios, sem
 * repetição, sem numeração de lista e respeitando o tamanho pedido.
 */
export function readPack(raw: string, wanted: number): string[] {
  const parsed = parseLoose(raw)
  const source = Array.isArray(parsed) ? asList(parsed) : asList((parsed as { words?: unknown })?.words)
  const limit = Math.min(Math.max(wanted, MIN_WORDS), MAX_WORDS)
  const seen = new Set<string>()
  const words: string[] = []

  for (const item of source) {
    const word = item
      .replace(/\s+/g, ' ')
      .replace(/^[\s\-–*•\d.)]+/, '')
      .trim()
    if (word.length < 2 || word.length > 40) continue
    const id = key(word)
    if (seen.has(id)) continue
    seen.add(id)
    words.push(word)
    if (words.length >= limit) break
  }

  if (words.length < MIN_WORDS) {
    throw new Error('A IA devolveu poucas palavras. Tente de novo com outra descrição.')
  }
  return words
}

export async function generatePack(input: GenerateInput): Promise<string[]> {
  const target = endpoint()
  let response: Response
  try {
    response = await fetch(target.url, {
      method: 'POST',
      headers: target.headers,
      body: JSON.stringify({
        title: input.title.trim().slice(0, MAX_TITLE),
        description: input.description.trim().slice(0, MAX_DESCRIPTION),
        count: input.count,
      }),
    })
  } catch {
    throw new Error('Não consegui falar com a IA. Confira a conexão e tente de novo.')
  }

  const payload = (await response.json().catch(() => null)) as { text?: string; error?: string } | null
  if (!response.ok) {
    throw new Error(payload?.error ?? 'A IA não respondeu. Tente de novo.')
  }
  return readPack(payload?.text ?? '', input.count)
}
