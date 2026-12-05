import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/**
 * null quando o projeto ainda não foi configurado. O jogo inteiro funciona
 * sem ele: baralho embutido e placar apenas da sessão.
 */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null

export const hasSupabase = supabase !== null
