// Fonte única do pedido de pacote por IA: usada pelo proxy do Vite
// (vite.config.ts) e pela função generate-pack do Supabase. Mudou o prompt
// aqui, mudou nos dois. Os limites ficam em limits.ts, porque o navegador
// também precisa deles.

import { DEFAULT_WORD_COUNT, MAX_DESCRIPTION, MAX_TITLE, MAX_WORDS, MIN_WORDS } from './limits.ts'

export const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'
export const DEFAULT_MODEL = 'nvidia/nemotron-3.5-lightning:free'
export const TEMPERATURE = 0.85

export type GameMode = 'entrosa' | 'quem-sou-eu' | 'a-resenha'
export type Brief = { game: GameMode; title: string; description: string; count: number }
export type Message = { role: 'system' | 'user'; content: string }
export type BriefResult = { ok: true; brief: Brief } | { ok: false; error: string }

const COMMON_RULES = [
  'Sem numeração, sem repetição e sem emoji.',
  'Nada de nomes de pessoas reais, política, crime real ou discurso de ódio.',
  'Sem comentário, sem texto fora do JSON.',
  '',
  'Responda apenas com JSON: {"words": ["item", "item"]}',
].join('\n')

function buildPrompt(game: GameMode, title: string, description: string, count: number): string {
  const header = [`Título do pacote: ${title || 'tema livre'}`, `Tema: ${description}`]

  if (game === 'a-resenha') {
    return [
      'Você escreve acusações para A Resenha, um jogo de tribunal entre amigos: uma pessoa é acusada de uma situação absurda e precisa se defender.',
      '',
      ...header,
      `Quantidade: exatamente ${count} acusações.`,
      '',
      'Regras:',
      '- Cada item é uma frase curta em português do Brasil, no passado, descrevendo a situação engraçada (ex.: "Chamou a sogra de amor no café da manhã").',
      '- Humor adulto (+18): vergonha alheia, flerte, traição, ressaca, família e situações constrangedoras.',
      '- Insinuação sexual pode; descrição explícita de sexo, violência ou crime não.',
      '- Até 140 caracteres por acusação, sem aspas em volta e sem ponto de exclamação no final.',
      COMMON_RULES,
    ].join('\n')
  }

  if (game === 'quem-sou-eu') {
    return [
      'Você monta baralhos para Quem sou eu?, um jogo de festa: o grupo vê a carta e a pessoa faz perguntas para adivinhar o que está escrito.',
      '',
      ...header,
      `Quantidade: exatamente ${count} cartas.`,
      '',
      'Regras:',
      '- Cada item é algo concreto e reconhecível: objeto, comida, lugar, profissão, animal, programa, situação ou personagem genérico.',
      '- De uma a três palavras por item, em português do Brasil, sem numeração e sem repetição.',
      '- Pode ter humor adulto leve e vergonha alheia, mas sem conteúdo sexual explícito.',
      '- Fácil de responder com sim ou não, sem citar o próprio nome.',
      COMMON_RULES,
    ].join('\n')
  }

  return [
    'Você monta baralhos para o Entrosa, um jogo de festa: todo mundo vê a mesma palavra e uma pessoa vê a palavra secreta "Entrosa".',
    '',
    ...header,
    `Quantidade: exatamente ${count} palavras.`,
    '',
    'Regras:',
    '- Cada item é uma coisa concreta e reconhecível: objeto, comida, lugar, pessoa, animal, situação, programa, música.',
    '- De uma a três palavras por item, em minúsculas, sem numeração e sem repetição.',
    '- Nada de categorias vagas, nomes de pessoas reais, política ou conteúdo adulto.',
    '- Palavras fáceis de dar dicas sem citar o nome, e com graça suficiente para render discussão.',
    COMMON_RULES,
  ].join('\n')
}

/** Normaliza e valida o corpo do pedido: o mesmo recorte nos dois servidores. */
export function readBrief(input: {
  game?: unknown
  title?: unknown
  description?: unknown
  count?: unknown
}): BriefResult {
  const game: GameMode =
    input.game === 'quem-sou-eu' || input.game === 'a-resenha' ? input.game : 'entrosa'
  const title = typeof input.title === 'string' ? input.title.trim().slice(0, MAX_TITLE) : ''
  const description =
    typeof input.description === 'string' ? input.description.trim().slice(0, MAX_DESCRIPTION) : ''
  if (description.length < 5) return { ok: false, error: 'Descreva o tema do pacote.' }
  const count = Math.max(
    MIN_WORDS,
    Math.min(MAX_WORDS, Math.round(Number(input.count) || DEFAULT_WORD_COUNT)),
  )
  return { ok: true, brief: { game, title, description, count } }
}

export function buildMessages(game: GameMode, title: string, description: string, count: number): Message[] {
  return [
    { role: 'system', content: buildPrompt(game, title, description, count) },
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
