import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabaseConfigure = Boolean(url && key)
export const supabase = createClient(url || 'https://non-configure.supabase.co', key || 'non-configure')

export function messageErreur(e: unknown): string {
  if (!e) return 'Erreur inconnue'
  if (typeof e === 'string') return e
  const m = (e as { message?: string }).message
  return m || 'Erreur inconnue'
}
