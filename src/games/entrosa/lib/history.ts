// Histórico de palavras sorteadas: fica só neste aparelho, sem Supabase.

const KEY = 'entrosa:history'
const LIMIT = 80

export type WordEntry = {
  word: string
  pack: string
  at: number
}

function write(list: WordEntry[]): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list.slice(0, LIMIT)))
  } catch {
    // Navegação privada: o histórico é um extra, a partida segue.
  }
}

export function loadWords(): WordEntry[] {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((item) => {
      const entry = item as Partial<WordEntry>
      if (typeof entry?.word !== 'string' || entry.word.length === 0) return []
      return [
        {
          word: entry.word,
          pack: typeof entry.pack === 'string' ? entry.pack : '',
          at: typeof entry.at === 'number' ? entry.at : Date.now(),
        },
      ]
    })
  } catch {
    return []
  }
}

/** Guarda a palavra no topo da lista; a mesma palavra seguida não repete. */
export function pushWord(word: string, pack: string): void {
  const clean = word.trim()
  if (clean.length === 0) return
  const list = loadWords()
  if (list[0]?.word === clean) return
  write([{ word: clean, pack: pack.trim(), at: Date.now() }, ...list])
}

/** Remove uma entrada da lista e devolve o que sobrou, para a tela redesenhar. */
export function removeWord(index: number): WordEntry[] {
  const list = loadWords()
  if (index < 0 || index >= list.length) return list
  list.splice(index, 1)
  write(list)
  return list
}
