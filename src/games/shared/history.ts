// Histórico de usos por jogo, só neste aparelho. Uma letra/caso que apareceu
// na partida entra no topo; a mesma entrada seguida não repete.

export type UseEntry = {
  label: string
  pack: string
  at: number
}

const LIMIT = 80

const keyOf = (game: string) => `game-central:history:${game}`

function write(game: string, list: UseEntry[]): void {
  try {
    window.localStorage.setItem(keyOf(game), JSON.stringify(list.slice(0, LIMIT)))
  } catch {
    // Navegação privada: o histórico é um extra, a partida segue.
  }
}

export function loadUses(game: string): UseEntry[] {
  try {
    const raw = window.localStorage.getItem(keyOf(game))
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((item) => {
      const entry = item as Partial<UseEntry>
      if (typeof entry?.label !== 'string' || entry.label.length === 0) return []
      return [
        {
          label: entry.label,
          pack: typeof entry.pack === 'string' ? entry.pack : '',
          at: typeof entry.at === 'number' ? entry.at : Date.now(),
        },
      ]
    })
  } catch {
    return []
  }
}

export function pushUse(game: string, label: string, pack: string): void {
  const clean = label.trim()
  if (clean.length === 0) return
  const list = loadUses(game)
  if (list[0]?.label === clean) return
  write(game, [{ label: clean, pack: pack.trim(), at: Date.now() }, ...list])
}

export function removeUse(game: string, index: number): UseEntry[] {
  const list = loadUses(game)
  if (index < 0 || index >= list.length) return list
  list.splice(index, 1)
  write(game, list)
  return list
}
