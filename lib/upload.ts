import { supabase } from './supabase';

// Central upload for PhoneHub — Buy + Swap use this, no other file uploads directly.
// Validates type + 5MB BEFORE upload, sanitizes filename, returns public URL.
export async function uploadPhonePhoto(file: File, shopId: string, prefix = 'phone'): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Only photo files allowed (JPG, PNG, WEBP).');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Photo too large. Max 5MB.');
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const fileName = `${shopId}/${prefix}-${Date.now()}-${safeName}`;

  const { error } = await supabase.storage.from('phone-images').upload(fileName, file);
  if (error) throw new Error('Photo upload failed: ' + error.message);

  const { data } = supabase.storage.from('phone-images').getPublicUrl(fileName);
  return data.publicUrl;
}