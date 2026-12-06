// Pacote de palavras gerado por IA, com a chave da OpenRouter só no servidor.
// Mesmo contrato do proxy de desenvolvimento em vite.config.ts, e o mesmo
// prompt: os dois importam de _shared/openrouter.ts.
//
// Deploy: a função fica com verificação de JWT ligada e o navegador manda a
// chave anon nos cabeçalhos apikey/Authorization (ver lib/ai.ts).
//   bun run build:function                                 # gera o arquivo único
//   supabase functions deploy generate-pack --project-ref <ref>
//   supabase secrets set OPENROUTER_API_KEY=sk-or-...
//   supabase secrets set OPENROUTER_MODEL=google/gemini-3.5-flash   # opcional

import {
  buildMessages,
  DEFAULT_MODEL,
  maxTokens,
  OPENROUTER_URL,
  readBrief,
  TEMPERATURE,
} from '../_shared/openrouter.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type Body = { game?: unknown; title?: unknown; description?: unknown; count?: unknown }

function reply(status: number, payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' },
  })
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return reply(405, { error: 'Use POST.' })

  const key = Deno.env.get('OPENROUTER_API_KEY')?.trim()
  if (!key) return reply(500, { error: 'Falta o segredo OPENROUTER_API_KEY no projeto.' })
  const model = Deno.env.get('OPENROUTER_MODEL')?.trim() || DEFAULT_MODEL

  let body: Body
  try {
    body = (await req.json()) as Body
  } catch {
    return reply(400, { error: 'Pedido inválido.' })
  }

  const brief = readBrief(body)
  if (!brief.ok) return reply(400, { error: brief.error })
  const { game, title, description, count } = brief.brief

  try {
    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://entrosa.local',
        'X-Title': 'Entrosa',
      },
      body: JSON.stringify({
        model,
        temperature: TEMPERATURE,
        max_tokens: maxTokens(count),
        messages: buildMessages(game, title, description, count),
      }),
      signal: AbortSignal.timeout(45_000),
    })

    const data = (await response.json().catch(() => null)) as
      | { choices?: { message?: { content?: unknown } }[]; error?: { message?: string } }
      | null
    if (!response.ok) return reply(502, { error: data?.error?.message ?? 'A IA recusou o pedido.' })

    const text = data?.choices?.[0]?.message?.content
    if (typeof text !== 'string' || text.trim().length === 0) {
      return reply(502, { error: 'A IA respondeu vazio. Tente de novo.' })
    }
    return reply(200, { text })
  } catch (problem) {
    const timeout = problem instanceof Error && problem.name === 'TimeoutError'
    return reply(504, {
      error: timeout ? 'A IA demorou demais. Tente de novo.' : 'Não consegui falar com a OpenRouter.',
    })
  }
})
