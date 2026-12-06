import react from '@vitejs/plugin-react'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import {
  buildMessages,
  DEFAULT_MODEL,
  maxTokens,
  OPENROUTER_URL,
  readBrief,
  TEMPERATURE,
} from './supabase/functions/_shared/openrouter.ts'

// Proxy da OpenRouter no servidor de desenvolvimento. A chave fica no
// .env.local (sem prefixo VITE_) e nunca chega ao bundle do navegador.

const MAX_BODY = 6000

type Body = { game?: unknown; title?: unknown; description?: unknown; count?: unknown }

function send(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(payload))
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.setEncoding('utf8')
    req.on('data', (chunk: string) => {
      raw += chunk
      if (raw.length > MAX_BODY) {
        reject(new Error('Corpo grande demais.'))
        req.destroy()
      }
    })
    req.on('end', () => resolve(raw))
    req.on('error', reject)
  })
}

function createHandler(env: () => Record<string, string>) {
  return async (req: IncomingMessage, res: ServerResponse) => {
    if (req.method !== 'POST') {
      send(res, 405, { error: 'Use POST.' })
      return
    }

    const key = env().OPENROUTER_API_KEY?.trim()
    if (!key) {
      send(res, 500, { error: 'Falta OPENROUTER_API_KEY no .env.local.' })
      return
    }
    const model = env().OPENROUTER_MODEL?.trim() || DEFAULT_MODEL

    let body: Body
    try {
      body = JSON.parse(await readBody(req)) as Body
    } catch {
      send(res, 400, { error: 'Pedido inválido.' })
      return
    }

    const brief = readBrief(body)
    if (!brief.ok) {
      send(res, 400, { error: brief.error })
      return
    }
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
      if (!response.ok) {
        send(res, 502, { error: data?.error?.message ?? 'A IA recusou o pedido.' })
        return
      }
      const text = data?.choices?.[0]?.message?.content
      if (typeof text !== 'string' || text.trim().length === 0) {
        send(res, 502, { error: 'A IA respondeu vazio. Tente de novo.' })
        return
      }
      send(res, 200, { text })
    } catch (problem) {
      const timeout = problem instanceof Error && problem.name === 'TimeoutError'
      send(res, 504, {
        error: timeout ? 'A IA demorou demais. Tente de novo.' : 'Não consegui falar com a OpenRouter.',
      })
    }
  }
}

function aiProxy(): Plugin {
  let env: Record<string, string> = {}
  const handler = createHandler(() => env)
  return {
    name: 'entrosa-ai',
    configResolved(config) {
      env = loadEnv(config.mode, process.cwd(), '')
    },
    configureServer(server) {
      server.middlewares.use('/api/generate', handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/generate', handler)
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    aiProxy(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Game Central',
        short_name: 'Game Central',
        description: 'Jogos de festa para jogar com os amigos, um celular na roda.',
        lang: 'pt-BR',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#150f17',
        theme_color: '#150f17',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
      },
    }),
  ],
})
