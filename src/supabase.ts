import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY

// 환경변수가 없으면 null → localStorage 모드로 동작
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null
