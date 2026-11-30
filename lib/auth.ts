// lib/auth.ts - SECURITY GUARD for PhoneHub (Supabase Version)
// Signup, Login (Password + OTP), Logout, Get Current Shop
// No other file should touch auth directly - always use this file.

import { supabase } from './supabase';
import type { Shop, Profile } from './types';

// SIGNUP STEP 1: Create Auth user only. Shop + Profile are created AFTER OTP verify.
export async function signup(data: { shop_name: string; email: string; password: string }) {
  const { data: authData, error } = await supabase.auth.signUp({
    email: data.email.trim(),
    password: data.password,
    options: { data: { shop_name: data.shop_name.trim() } },
  });
  if (error) throw error;
  if (!authData.user) throw new Error('Signup failed - no user returned');
  return authData.user;
}

// SIGNUP STEP 2: Verify OTP, then create Shop + Profile.
export async function verifySignupOtpAndCreateShop(data: { shop_name: string; email: string; otp: string }) {
  const { data: verified, error } = await supabase.auth.verifyOtp({
    email: data.email.trim(),
    token: data.otp.trim(),
    type: 'signup',
  });
  if (error) throw error;
  if (!verified.user) throw new Error('OTP verify failed - no user returned');

  const { data: shop, error: shopError } = await supabase
    .from('shops')
    .insert({ shop_name: data.shop_name.trim(), plan: 'FREE' })
    .select('id, shop_name, plan, created_at')
    .single();
  if (shopError) throw shopError;

  const { error: profileError } = await supabase.from('profiles').insert({
    id: verified.user.id,
    shop_id: shop.id,
    email: data.email.trim(),
    full_name: null,
    role: 'vendor',
  });
  if (profileError) throw profileError;

  return shop as Shop;
}

// LOGIN: Password
export async function login(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
  return data.user;
}

// LOGIN: OTP — Step 1
export async function loginSendOtp(email: string) {
  const { error } = await supabase.auth.signInWithOtp({ email: email.trim() });
  if (error) throw error;
}

// LOGIN: OTP — Step 2
export async function loginVerifyOtp(email: string, otp: string) {
  const { data, error } = await supabase.auth.verifyOtp({ email: email.trim(), token: otp.trim(), type: 'email' });
  if (error) throw error;
  return data.user;
}

// LOGOUT
export async function logout() {
  await supabase.auth.signOut();
}

// FIXED: Fast + never throws. Uses getSession (local, instant) not getUser (network).
// Uses maybeSingle (returns null, not error) so dashboard doesn't crash on RLS.
export async function getCurrentProfile(): Promise<Profile | null> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, shop_id, email, full_name, role')
    .eq('id', session.user.id)
    .maybeSingle();
  if (error) {
    console.error('getCurrentProfile error:', error.message);
    return null;
  }
  return data as Profile | null;
}

// FIXED: Same — maybeSingle, no throw
export async function getCurrentShop(): Promise<Shop | null> {
  const profile = await getCurrentProfile();
  if (!profile?.shop_id) return null;
  const { data, error } = await supabase
    .from('shops')
    .select('id, shop_name, plan, created_at')
    .eq('id', profile.shop_id)
    .maybeSingle();
  if (error) {
    console.error('getCurrentShop error:', error.message);
    return null;
  }
  return data as Shop | null;
}