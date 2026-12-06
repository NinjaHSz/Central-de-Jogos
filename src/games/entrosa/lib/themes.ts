import type { Pack } from '../data/packs'
import { loadPacks, newPackSlug } from './store'

// Edições locais dos temas. O baralho do Supabase (ou o embutido) continua
// sendo a base e estas operações entram por cima, então dá para criar, renomear,
// apagar e mexer nas palavras sem abrir o painel do Supabase. Vale só neste
// aparelho: nada é escrito no banco.

const KEY = 'entrosa:themes'
const NAME_MAX = 30
const WORD_MAX = 40
const WORDS_MAX = 40

type Ops = {
  deleted: string[]
  renamed: Record<string, string>
  words: Record<string, string[]>
  added: Pack[]
}

function emptyOps(): Ops {
  return { deleted: [], renamed: {}, words: {}, added: [] }
}

function isPack(value: unknown): value is Pack {
  const pack = value as Partial<Pack> | null
  return (
    typeof pack?.slug === 'string' &&
    typeof pack.name === 'string' &&
    Array.isArray(pack.words) &&
    pack.words.every((word) => typeof word === 'string')
  )
}

function readOps(): Ops {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return emptyOps()
    const parsed = JSON.parse(raw) as Partial<Ops> | null
    return {
      deleted: Array.isArray(parsed?.deleted)
        ? parsed.deleted.filter((slug): slug is string => typeof slug === 'string')
        : [],
      renamed:
        parsed?.renamed && typeof parsed.renamed === 'object'
          ? (parsed.renamed as Record<string, string>)
          : {},
      words:
        parsed?.words && typeof parsed.words === 'object'
          ? (parsed.words as Record<string, string[]>)
          : {},
      added: Array.isArray(parsed?.added) ? parsed.added.filter(isPack) : [],
    }
  } catch {
    return emptyOps()
  }
}

function writeOps(ops: Ops): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(ops))
  } catch {
    // Navegação privada: a edição vale para a sessão, o baralho base segue.
  }
}

function resolve(pack: Pack, ops: Ops): Pack {
  return {
    slug: pack.slug,
    name: ops.renamed[pack.slug] ?? pack.name,
    words: ops.words[pack.slug] ?? pack.words,
  }
}

/** Baralho base com as edições locais por cima. */
export async function loadThemes(): Promise<Pack[]> {
  const base = await loadPacks()
  const ops = readOps()
  const list = base
    .filter((pack) => !ops.deleted.includes(pack.slug))
    .map((pack) => resolve(pack, ops))
  for (const pack of ops.added) {
    if (!ops.deleted.includes(pack.slug)) list.push(resolve(pack, ops))
  }
  return list.filter((pack) => pack.words.length > 0)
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

export function addTheme(
  current: readonly Pack[],
  name: string,
  words: readonly string[],
): Pack[] {
  const title = name.trim().slice(0, NAME_MAX)
  const list = cleanWords(words)
  if (title.length < 2 || list.length === 0) return current.slice()
  const ops = readOps()
  const pack: Pack = {
    slug: newPackSlug(title, current.map((item) => item.slug)),
    name: title,
    words: list,
  }
  ops.added.push(pack)
  ops.deleted = ops.deleted.filter((slug) => slug !== pack.slug)
  writeOps(ops)
  return [...current, pack]
}

export function renameTheme(
  current: readonly Pack[],
  slug: string,
  name: string,
): Pack[] {
  const title = name.trim().slice(0, NAME_MAX)
  if (title.length < 2 || !current.some((pack) => pack.slug === slug)) return current.slice()
  const ops = readOps()
  ops.renamed[slug] = title
  writeOps(ops)
  return current.map((pack) => (pack.slug === slug ? { ...pack, name: title } : pack))
}

export function setThemeWords(
  current: readonly Pack[],
  slug: string,
  words: readonly string[],
): Pack[] {
  const list = cleanWords(words)
  if (list.length === 0) return current.slice()
  const ops = readOps()
  ops.words[slug] = list
  writeOps(ops)
  return current.map((pack) => (pack.slug === slug ? { ...pack, words: list } : pack))
}

export function deleteTheme(current: readonly Pack[], slug: string): Pack[] {
  const ops = readOps()
  ops.added = ops.added.filter((pack) => pack.slug !== slug)
  if (!ops.deleted.includes(slug)) ops.deleted.push(slug)
  delete ops.renamed[slug]
  delete ops.words[slug]
  writeOps(ops)
  return current.filter((pack) => pack.slug !== slug)
}
