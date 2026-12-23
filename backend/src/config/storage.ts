import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { env } from './env.js';

const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY);

async function uploadOptimizedImage(bucket: string, buffer: Buffer): Promise<string> {
  const optimized = await sharp(buffer)
    .resize({ width: 1200, withoutEnlargement: true })
    .webp({ quality: 75 })
    .toBuffer();

  const filePath = `${crypto.randomUUID()}.webp`;

  const { error } = await supabase.storage.from(bucket).upload(filePath, optimized, {
    contentType: 'image/webp',
    upsert: false,
  });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl;
}

export async function uploadReceiptImage(buffer: Buffer): Promise<string> {
  return uploadOptimizedImage('receipts', buffer);
}

export async function uploadEventImage(buffer: Buffer): Promise<string> {
  return uploadOptimizedImage('events', buffer);
}
