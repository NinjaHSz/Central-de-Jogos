// Temas gerados por IA para os jogos novos. A conversa com a OpenRouter fica
// no servidor (proxy do Vite em desenvolvimento, generate-pack publicado),
// igual ao Entrosa; aqui só trafega o pedido e a lista pronta.
import { MAX_DESCRIPTION, MAX_TITLE } from '../../../supabase/functions/_shared/limits.ts'
import type { GameId } from './themes'

export { MAX_DESCRIPTION, MAX_TITLE }

export const ITEM_COUNT_OPTIONS = [10, 15, 20, 30] as const

export type GenerateInput = {
  title: string
  description: string
  count: number
}

function endpoint(): { url: string; headers: Record<string, string> } {
  const json = { 'Content-Type': 'application/json' }
  const url = import.meta.env.VITE_SUPABASE_URL
  if (import.meta.env.DEV || !url) return { url: '/api/generate', headers: json }

  const key = import.meta.env.VITE_SUPABASE_ANON_KEY ?? ''
  return {
    url: `${url.replace(/\/+$/, '')}/functions/v1/generate-pack`,
    headers: { ...json, apikey: key, Authorization: `Bearer ${key}` },
  }
}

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

const idOf = (item: string) =>
  item
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/** Limpa a resposta da IA: sem numeração, repetição ou item grande demais. */
export function readItems(raw: string, wanted: number, maxChars: number): string[] {
  const parsed = parseLoose(raw)
  const source = Array.isArray(parsed) ? asList(parsed) : asList((parsed as { words?: unknown })?.words)
  const minChars = maxChars > 60 ? 12 : 2
  const limit = Math.min(Math.max(wanted, 6), 40)
  const seen = new Set<string>()
  const items: string[] = []

  for (const rawItem of source) {
    const item = rawItem
      .replace(/\s+/g, ' ')
      .replace(/^[\s\-–*•\d.)]+/, '')
      .replace(/^["“]|["”]$/g, '')
      .trim()
    if (item.length < minChars || item.length > maxChars) continue
    const id = idOf(item)
    if (seen.has(id)) continue
    seen.add(id)
    items.push(item)
    if (items.length >= limit) break
  }

  if (items.length < 6) {
    throw new Error('A IA devolveu poucos itens. Tente de novo com outra descrição.')
  }
  return items
}

export async function generateItems(
  game: GameId,
  input: GenerateInput,
  maxChars: number,
): Promise<string[]> {
  const target = endpoint()
  let response: Response
  try {
    response = await fetch(target.url, {
      method: 'POST',
      headers: target.headers,
      body: JSON.stringify({
        game,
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
  return readItems(payload?.text ?? '', input.count, maxChars)
}
