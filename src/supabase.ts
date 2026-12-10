import { createClient } from '@supabase/supabase-js'

// Publishable key: safe in the browser. Row Level Security only allows
// reading the model and inserting a sentence.
const url =
  import.meta.env.VITE_SUPABASE_URL ?? 'https://knswzixicqzocjpguedf.supabase.co'
const key =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  'sb_publishable_W_0R3C12rNUcK5BCQpr9RA_SZRGhfyK'

export const supabase = createClient(url, key)

export type Row = { ord: number; ctx: string; nxt: string; n: number }
export type Spoken = { pos: number; word: string; bits: number; rows_read: number }

export async function speak(maxWords = 16): Promise<Spoken[]> {
  const { data, error } = await supabase.rpc('speak', { max_words: maxWords })
  if (error) throw error
  return (data ?? []) as Spoken[]
}
