// Limites do pacote por IA, num lugar só: usados pelo navegador
// (src/games/entrosa/lib/ai.ts) e pelos dois servidores que falam com a
// OpenRouter (vite.config.ts e generate-pack). Só constantes: nada de prompt
// aqui, senão o texto iria para o bundle do navegador.

export const MAX_TITLE = 30
export const MAX_DESCRIPTION = 400
export const MIN_WORDS = 6
export const MAX_WORDS = 40
export const DEFAULT_WORD_COUNT = 20
