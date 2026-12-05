// Gera o arquivo único que vai para o deploy da função generate-pack.
//
// O deploy de Edge Function aceita só um arquivo, e `index.ts` importa
// `../_shared/openrouter.ts` (que importa `./limits.ts`): daí este bundle.
// A fonte canônica continua nos três arquivos separados; este script só
// concatena o que o bundler resolve, com a minificação ligada para o
// conteúdo não estourar o limite de upload.
//
//   bun run build:function
//   supabase functions deploy generate-pack --project-ref <ref>
//
// O resultado (supabase/functions/generate-pack/dist/index.js) é gerado, não
// versionado. Sai como .js porque o bundle já não tem tipo nenhum: conferir
// tipo aqui só produziria ruído — o `deno check` de verdade roda na fonte.

import { mkdir, rm, writeFile } from 'node:fs/promises'

const entry = 'supabase/functions/generate-pack/index.ts'
const outdir = 'supabase/functions/generate-pack/dist'

await rm(outdir, { recursive: true, force: true })

const result = await Bun.build({
  entrypoints: [entry],
  target: 'browser',
  format: 'esm',
  minify: true,
})

if (!result.success) {
  for (const log of result.logs) console.error(log)
  console.error('Falhou o bundle da generate-pack.')
  process.exit(1)
}

const code = await result.outputs[0]!.text()
const banner =
  '// Gerado por scripts/build-function.ts a partir de generate-pack/index.ts e\n' +
  '// _shared/*.ts. Não edite à mão: rode `bun run build:function`.\n'

await mkdir(outdir, { recursive: true })
await writeFile(`${outdir}/index.js`, banner + code)

console.log(`${outdir}/index.js  ${(banner.length + code.length) / 1024} KB`)
