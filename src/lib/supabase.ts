import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const IS_SUPABASE_CONFIGURED = Boolean(supabaseUrl && supabaseAnonKey);

let client: SupabaseClient | null = null;

if (IS_SUPABASE_CONFIGURED) {
  client = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'boardsprint-cbse-auth',
    },
  });
}

export function getSupabase(): SupabaseClient {
  if (!client) {
    throw new Error(
      'Supabase is not configured yet. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables.'
    );
  }
  return client;
}

export function friendlyAuthError(raw: string): string {
  const msg = (raw || '').toLowerCase();
  if (msg.includes('invalid login credentials') || msg.includes('invalid email or password')) {
    return 'Incorrect email or password — please try again.';
  }
  if (msg.includes('user already registered') || msg.includes('already exists')) {
    return 'An account with this email already exists — try logging in!';
  }
  if (msg.includes('email not confirmed')) {
    return 'Please verify your email first (check your inbox or spam folder).';
  }
  if (msg.includes('password should be at least')) {
    return 'Please choose a password of at least 6 characters.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Too many attempts — wait a minute and try again.';
  }
  if (msg.includes('provider is not enabled')) {
    return 'Google Sign-In is not turned on yet in Supabase. Use email & password for now!';
  }
  return raw || 'Something went wrong — please try again.';
}
