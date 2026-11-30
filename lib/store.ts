// lib/store.ts - WAREHOUSE for PhoneHub (Supabase Version)
// All database reads/writes go through this file.
// RULE: Every function must filter by shop_id from getCurrentProfile().
// RLS in Supabase will also block, but we still filter here for double protection.

import { supabase } from './supabase';
import { getCurrentProfile } from './auth';
import type { Phone, Customer, Accessory, Sale, Swap } from './types';

// Helper: Get current shop_id, or throw if not logged in
async function getShopId(): Promise<string> {
  const profile = await getCurrentProfile();
  if (!profile?.shop_id) throw new Error('Not logged in - no shop found');
  return profile.shop_id;
}

// ---------- PHONES ----------

export async function getPhones(): Promise<Phone[]> {
  const shop_id = await getShopId();
  const { data, error } = await supabase
    .from('phones')
    .select('id, shop_id, brand, model, storage, ram, condition, color, imei, image_url, cost_price, selling_price, qty, status, seller_name, seller_phone, created_at')
    .eq('shop_id', shop_id)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as Phone[];
}

export async function addPhone(phone: Omit<Phone, 'id' | 'shop_id' | 'created_at'>) {
  const shop_id = await getShopId();
  const { data, error } = await supabase
    .from('phones')
    .insert({ ...phone, shop_id })
    .select('id, shop_id, brand, model, storage, ram, condition, color, imei, image_url, cost_price, selling_price, qty, status, seller_name, seller_phone, created_at')
    .single();
  if (error) throw error;
  return data as Phone;
}

// Sell phone: reduce qty by 1 + create sale record
export async function sellPhone(data: { phoneId: string; customerName: string; customerPhone: string; paymentMethod: string }) {
  const shop_id = await getShopId();

  const { data: phone } = await supabase
    .from('phones')
    .select('id, shop_id, brand, model, storage, ram, condition, color, imei, image_url, cost_price, selling_price, qty, status, seller_name, seller_phone, created_at')
    .eq('id', data.phoneId)
    .eq('shop_id', shop_id)
    .single();
  if (!phone || (phone.qty ?? 0) < 1) throw new Error('Out of stock or not your phone');

  const { error: updateError } = await supabase
    .from('phones')
    .update({ qty: (phone.qty ?? 1) - 1, status: (phone.qty ?? 1) - 1 <= 0 ? 'sold' : phone.status })
    .eq('id', data.phoneId)
    .eq('shop_id', shop_id);
  if (updateError) throw updateError;

  const { data: sale, error: saleError } = await supabase
    .from('sales')
    .insert({
      shop_id,
      phone_id: data.phoneId,
      customer_id: null,
      customer_name: data.customerName || null,
      customer_phone: data.customerPhone || null,
      sell_price: phone.selling_price,
      total: phone.selling_price,
      payment_method: data.paymentMethod,
      type: 'SALE',
    })
    .select('id, shop_id, customer_id, customer_name, customer_phone, phone_id, sell_price, total, payment_method, type, created_at')
    .single();
  if (saleError) throw saleError;
  return sale as Sale;
}

// ---------- CUSTOMERS ----------

export async function getCustomers(): Promise<Customer[]> {
  const shop_id = await getShopId();
  const { data, error } = await supabase
    .from('customers')
    .select('id, shop_id, name, phone, email, address, note')
    .eq('shop_id', shop_id)
    .order('name');
  if (error) throw error;
  return data as Customer[];
}

export async function addCustomer(customer: Omit<Customer, 'id' | 'shop_id'>) {
  const shop_id = await getShopId();
  const { data, error } = await supabase
    .from('customers')
    .insert({ ...customer, shop_id })
    .select('id, shop_id, name, phone, email, address, note')
    .single();
  if (error) throw error;
  return data as Customer;
}

// ---------- ACCESSORIES ----------

export async function getAccessories(): Promise<Accessory[]> {
  const shop_id = await getShopId();
  const { data, error } = await supabase
    .from('accessories')
    .select('id, shop_id, name, category, cost_price, selling_price, qty')
    .eq('shop_id', shop_id);
  if (error) throw error;
  return data as Accessory[];
}

// ---------- SALES & SWAPS (for Reports) ----------

export async function getSales(): Promise<Sale[]> {
  const shop_id = await getShopId();
  const { data, error } = await supabase
    .from('sales')
    .select('id, shop_id, customer_id, customer_name, customer_phone, phone_id, sell_price, total, payment_method, type, created_at')
    .eq('shop_id', shop_id)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as Sale[];
}

export async function getSwaps(): Promise<Swap[]> {
  const shop_id = await getShopId();
  const { data, error } = await supabase
    .from('swaps')
    .select('id, shop_id, customer_id, customer_name, customer_phone, old_phone, old_brand, old_model, old_image_url, old_value, new_phone_id, new_price, cash_added, balance, status, created_at')
    .eq('shop_id', shop_id)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as Swap[];
}