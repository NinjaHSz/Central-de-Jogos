// Fonte única do pedido de pacote por IA: usada pelo proxy do Vite
// (vite.config.ts) e pela função generate-pack do Supabase. Mudou o prompt
// aqui, mudou nos dois. Os limites ficam em limits.ts, porque o navegador
// também precisa deles.

import { DEFAULT_WORD_COUNT, MAX_DESCRIPTION, MAX_TITLE, MAX_WORDS, MIN_WORDS } from './limits.ts'

export const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'
export const DEFAULT_MODEL = 'nvidia/nemotron-3.5-lightning:free'
export const TEMPERATURE = 0.85

export type Brief = { title: string; description: string; count: number }
export type Message = { role: 'system' | 'user'; content: string }
export type BriefResult = { ok: true; brief: Brief } | { ok: false; error: string }

function buildPrompt(title: string, description: string, count: number): string {
  return [
    'Você monta baralhos para o Entrosa, um jogo de festa: todo mundo vê a mesma palavra e uma pessoa vê a palavra secreta "Entrosa".',
    '',
    `Título do pacote: ${title || 'tema livre'}`,
    `Tema: ${description}`,
    `Quantidade: exatamente ${count} palavras.`,
    '',
    'Regras:',
    '- Cada item é uma coisa concreta e reconhecível: objeto, comida, lugar, pessoa, animal, situação, programa, música.',
    '- De uma a três palavras por item, em minúsculas, sem numeração e sem repetição.',
    '- Nada de categorias vagas, nomes de pessoas reais, política ou conteúdo adulto.',
    '- Palavras fáceis de dar dicas sem citar o nome, e com graça suficiente para render discussão.',
    '- Sem emoji, sem comentário, sem texto fora do JSON.',
    '',
    'Responda apenas com JSON: {"words": ["palavra", "palavra"]}',
  ].join('\n')
}

/** Normaliza e valida o corpo do pedido: o mesmo recorte nos dois servidores. */
export function readBrief(input: {
  title?: unknown
  description?: unknown
  count?: unknown
}): BriefResult {
  const title = typeof input.title === 'string' ? input.title.trim().slice(0, MAX_TITLE) : ''
  const description =
    typeof input.description === 'string' ? input.description.trim().slice(0, MAX_DESCRIPTION) : ''
  if (description.length < 5) return { ok: false, error: 'Descreva o tema do pacote.' }
  const count = Math.max(
    MIN_WORDS,
    Math.min(MAX_WORDS, Math.round(Number(input.count) || DEFAULT_WORD_COUNT)),
  )
  return { ok: true, brief: { title, description, count } }
}

export function buildMessages(title: string, description: string, count: number): Message[] {
  return [
    { role: 'system', content: buildPrompt(title, description, count) },
    { role: 'user', content: `Monte o pacote "${title || 'tema livre'}".` },
  ]
}

/**
 * Teto de tokens do pedido. Precisa caber o raciocínio dos modelos de reasoning
 * (o nemotron gasta ~1000 tokens pensando antes de escrever o JSON) mais a
 * lista pedida: com o teto curto ele devolve resposta vazia.
 */
export function maxTokens(count: number): number {
  return Math.min(8000, 4000 + count * 40)
}
