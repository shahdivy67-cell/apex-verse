import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseEnabled = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseEnabled
  ? createClient(supabaseUrl, supabaseAnonKey, {
      realtime: {
        params: { eventsPerSecond: 20 }
      }
    })
  : null;

export async function uploadAsset(folder, file) {
  if (!supabase) throw new Error('Supabase not configured');
  const ext = file.name.split('.').pop() || 'bin';
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from('alivgames-assets').upload(path, file, { upsert: true });
  if (error) throw error;
  const { data } = supabase.storage.from('alivgames-assets').getPublicUrl(path);
  return data.publicUrl;
}
