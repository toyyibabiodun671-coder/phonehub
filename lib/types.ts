// lib/types.ts - DICTIONARY for PhoneHub (Supabase Version)
// This must match the tables in Supabase exactly. Verified from information_schema.

export type Plan = 'FREE' | 'BASIC' | 'PRO' | 'PREMIUM';

export type Shop = {
  id: string;
  shop_name: string;
  plan: Plan | string | null;
  created_at: string;
};

export type ProfileRole = 'super_admin' | 'admin' | 'vendor' | 'technician' | 'apprentice' | 'inactive';

export type Profile = {
  id: string; // Same as Supabase Auth user id
  shop_id: string | null;
  email: string | null;
  full_name: string | null;
  role: ProfileRole | string | null;
};

export type Customer = {
  id: string;
  shop_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  note: string | null;
};

export type Phone = {
  id: string;
  shop_id: string;
  brand: string;
  model: string;
  storage: string | null;
  ram: string | null;
  condition: string | null;
  color: string | null;
  imei: string | null;
  image_url: string | null;
  cost_price: number | null;
  selling_price: number | null;
  qty: number | null;
  status: string | null;
  seller_name: string | null;
  seller_phone: string | null;
  created_at: string;
};

export type Accessory = {
  id: string;
  shop_id: string;
  name: string;
  category: string | null;
  cost_price: number | null;
  selling_price: number | null;
  qty: number | null;
};

export type Sale = {
  id: string;
  shop_id: string;
  customer_id: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  phone_id: string | null;
  sell_price: number | null;
  total: number | null;
  payment_method: string | null;
  type: string | null;
  created_at: string;
};

export type Swap = {
  id: string;
  shop_id: string;
  customer_id: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  old_phone: string | null;
  old_brand: string | null;
  old_model: string | null;
  old_image_url: string | null;
  old_value: number | null;
  new_phone_id: string | null;
  new_price: number | null;
  cash_added: number | null;
  balance: number | null;
  status: string | null;
  created_at: string;
};