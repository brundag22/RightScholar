import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { SchemeOverride, SupportTicket } from '../types';
import type { UserSnapshot } from './persistence';

/**
 * Optional Supabase backend.
 *
 * Only the PUBLISHABLE anon key is ever read in the browser. All access is
 * governed by Row Level Security (see supabase/schema.sql). A service-role
 * key must never be placed in a VITE_ variable or any frontend file.
 */
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const bucket = import.meta.env.VITE_SUPABASE_STORAGE_BUCKET || 'scholarship-documents';

export const cloudEnabled = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!cloudEnabled) return null;
  if (!client) {
    client = createClient(url!, anonKey!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    });
  }
  return client;
}

export interface CloudUser {
  id: string;
  email: string;
  role: 'student' | 'admin';
  name: string;
}

export async function cloudSession(): Promise<CloudUser | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const authUser = data.session?.user;
  if (!authUser) return null;
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, full_name')
    .eq('id', authUser.id)
    .maybeSingle();
  return {
    id: authUser.id,
    email: authUser.email ?? '',
    role: profile?.role === 'admin' ? 'admin' : 'student',
    name: profile?.full_name ?? authUser.email?.split('@')[0] ?? 'Student',
  };
}

export async function cloudSignIn(email: string, password: string): Promise<CloudUser> {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Cloud sign-in is not configured for this deployment.');
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  const user = await cloudSession();
  if (!user) throw new Error('Could not load the signed-in profile.');
  return user;
}

export async function cloudSignUp(email: string, password: string, name: string): Promise<CloudUser> {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Cloud sign-up is not configured for this deployment.');
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: name, role: 'student' } },
  });
  if (error) throw error;
  const user = await cloudSession();
  if (!user) throw new Error('Account created. Please sign in to continue.');
  return user;
}

export async function cloudSignOut(): Promise<void> {
  await getSupabase()?.auth.signOut();
}

export async function cloudPullSnapshot(userId: string): Promise<Partial<UserSnapshot> | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.from('user_data').select('data').eq('user_id', userId).maybeSingle();
  if (error || !data) return null;
  return (data.data as Partial<UserSnapshot>) ?? null;
}

export async function cloudPushSnapshot(userId: string, snapshot: UserSnapshot): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  const { error } = await supabase.from('user_data').upsert({
    user_id: userId,
    data: snapshot,
    updated_at: snapshot.updatedAt,
  });
  if (error) throw error;
}

export async function cloudPullOverrides(): Promise<SchemeOverride[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase.from('schemes').select('data').eq('archived', false);
  if (error) return [];
  return (data ?? []).map((row) => row.data as SchemeOverride);
}

export async function cloudPushOverride(override: SchemeOverride): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  const { error } = await supabase.from('schemes').upsert({
    id: override.id,
    data: override,
    archived: override.archived,
    verified: override.verified,
    source_url: override.scheme.official_url,
    last_verified_at: override.scheme.last_verified_at,
    updated_at: override.updatedAt,
  });
  if (error) throw error;
}

export async function cloudPullTickets(userId: string, isAdmin: boolean): Promise<SupportTicket[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  let query = supabase.from('support_tickets').select('*');
  if (!isAdmin) query = query.eq('user_id', userId);
  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) return [];
  return (data ?? []) as SupportTicket[];
}

export async function cloudPushTicket(ticket: SupportTicket): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  const { error } = await supabase.from('support_tickets').upsert(ticket);
  if (error) throw error;
}

export async function cloudUploadDocument(userId: string, docId: string, file: File): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
  const path = `${userId}/${docId}-${Date.now()}-${safeName}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: false });
  if (error) return null;
  return path;
}

export async function cloudRemoveDocument(path: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  await supabase.storage.from(bucket).remove([path]);
}
