// Presets de turma: o grupo salva os nomes no próprio celular e recarrega depois.

const KEY = 'entrosa:presets'

export type Preset = {
  id: string
  name: string
  names: string[]
}

function newId(): string {
  return `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
}

function read(): Preset[] {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((item) => {
      const preset = item as Partial<Preset>
      if (typeof preset?.name !== 'string' || !Array.isArray(preset.names)) return []
      const names = preset.names.filter((name): name is string => typeof name === 'string')
      if (names.length === 0) return []
      return [
        {
          id: typeof preset.id === 'string' ? preset.id : newId(),
          name: preset.name,
          names,
        },
      ]
    })
  } catch {
    return []
  }
}

function write(list: Preset[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    // Navegação privada ou armazenamento cheio: a partida segue sem preset.
  }
}

export function loadPresets(): Preset[] {
  return read()
}

/** Salva a turma (ou substitui a de mesmo nome) e devolve a lista atualizada. */
export function savePreset(name: string, names: string[]): Preset[] {
  const clean = names.map((item) => item.trim()).filter((item) => item.length > 0)
  const current = read()
  const same = current.find((preset) => preset.name.toLowerCase() === name.toLowerCase())
  const preset: Preset = { id: same?.id ?? newId(), name, names: clean }
  const list = [preset, ...current.filter((item) => item.id !== preset.id)]
  write(list)
  return list
}

export function removePreset(id: string): Preset[] {
  const list = read().filter((preset) => preset.id !== id)
  write(list)
  return list
}
