const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { getSupabaseAdmin, getSupabaseBucket, isSupabaseConfigured } = require('./supabase');

// Private encrypted storage directory (NEVER exposed as static express route)
const PRIVATE_STORAGE_DIR = path.resolve(__dirname, '../../private_vault');
if (!fs.existsSync(PRIVATE_STORAGE_DIR)) {
  fs.mkdirSync(PRIVATE_STORAGE_DIR, { recursive: true });
}

function getCipherKey() {
  const raw = process.env.STORAGE_ENCRYPTION_KEY || 'legalconnect_v2_32byte_aes_key_0001';
  return crypto.createHash('sha256').update(raw).digest();
}

/**
 * Encrypts buffer with AES-256-GCM and stores it in the private vault.
 */
function saveEncryptedObject(storageKey, buffer) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getCipherKey(), iv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const authTag = cipher.getAuthTag();
  const payload = Buffer.concat([iv, authTag, encrypted]);

  const safeName = path.basename(storageKey).replace(/[^a-zA-Z0-9._-]/g, '_');
  const fullPath = path.join(PRIVATE_STORAGE_DIR, safeName);
  fs.writeFileSync(fullPath, payload);

  // Mirror encrypted blob to private Supabase Storage bucket if configured
  if (isSupabaseConfigured() && process.env.USE_SUPABASE_STORAGE === 'true') {
    const supabase = getSupabaseAdmin();
    supabase.storage
      .from(getSupabaseBucket())
      .upload(safeName, payload, { contentType: 'application/octet-stream', upsert: true })
      .catch((err) => console.warn('[Supabase Storage] Upload warning:', err.message));
  }

  return safeName;
}

/**
 * Reads and decrypts object from the private vault.
 */
function readDecryptedObject(storageKey) {
  const safeName = path.basename(storageKey);
  const fullPath = path.join(PRIVATE_STORAGE_DIR, safeName);
  if (!fs.existsSync(fullPath)) {
    throw new Error('Stored evidence object not found in private vault');
  }
  const payload = fs.readFileSync(fullPath);
  const iv = payload.subarray(0, 12);
  const authTag = payload.subarray(12, 28);
  const encrypted = payload.subarray(28);

  const decipher = crypto.createDecipheriv('aes-256-gcm', getCipherKey(), iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

module.exports = {
  PRIVATE_STORAGE_DIR,
  saveEncryptedObject,
  readDecryptedObject,
};
