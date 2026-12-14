import { supabase } from './supabase';
import { useAuthStore, hasValidBackendJwt } from '../store/useAuth';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const ALLOWED_EXT_RE = /\.(jpe?g|png|webp)$/i;
const API_BASE = process.env.NEXT_PUBLIC_API_BASE || '';

const bucketExistsCache = {};

async function checkBucketAvailable(bucket) {
  if (bucket in bucketExistsCache) return bucketExistsCache[bucket];
  try {
    const { data, error } = await supabase.storage.listBuckets();
    if (!error && Array.isArray(data)) {
      data.forEach((b) => {
        bucketExistsCache[b.name] = true;
      });
      if (!(bucket in bucketExistsCache)) bucketExistsCache[bucket] = false;
      return bucketExistsCache[bucket];
    }
  } catch (_) {}
  bucketExistsCache[bucket] = false;
  return false;
}

export function validateImageFile(file) {
  if (!file) return 'No file selected.';
  const validMime = file.type && ALLOWED_TYPES.includes(file.type.toLowerCase());
  const validExt = file.name && ALLOWED_EXT_RE.test(file.name);
  if (!validMime && !validExt) {
    return 'Unsupported file type. Please upload a JPG, PNG, or WEBP image.';
  }
  if (file.size > 12 * 1024 * 1024) {
    return 'Image exceeds 12 MB limit. Please choose a smaller file.';
  }
  return null;
}

export function compressImageToDataUrl(file, { maxWidth = 1400, maxHeight = 1400, quality = 0.84 } = {}) {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') return reject(new Error('Browser environment required.'));
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        // Always use WebP/JPEG compression so large PNG screenshots compress cleanly
        let dataUrl = '';
        try {
          dataUrl = canvas.toDataURL('image/webp', quality);
        } catch (_) {}
        if (!dataUrl || !dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Unable to decode image file.'));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+);base64/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { blob: new Blob([bytes], { type: mime }), mime };
}

/**
 * Validates, compresses, and uploads a JPG/PNG/WEBP image to Supabase Storage bucket.
 * Falls back cleanly to authenticated backend upload (which creates buckets via service_role)
 * or compressed data URL when bucket setup is pending.
 */
export async function validateAndUploadAdminMedia(file, bucket, options = {}) {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const dataUrl = await compressImageToDataUrl(file, options);
  const { blob, mime } = dataUrlToBlob(dataUrl);
  const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
  const safeBase = (file.name || 'media').replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const filePath = `uploads/${Date.now()}_${safeBase}.${ext}`;

  // 1. Direct Supabase Storage upload when bucket exists
  const hasBucket = await checkBucketAvailable(bucket);
  if (hasBucket) {
    try {
      const { error: uploadErr } = await supabase.storage
        .from(bucket)
        .upload(filePath, blob, { contentType: mime, upsert: true });

      if (!uploadErr) {
        const { data: pub } = supabase.storage.from(bucket).getPublicUrl(filePath);
        if (pub?.publicUrl) {
          return { url: pub.publicUrl, source: 'supabase-storage' };
        }
      }
    } catch (_) {}
  }

  // 2. Backend service_role upload (auto-creates bucket if missing)
  const token = useAuthStore.getState()?.token;
  if (API_BASE && hasValidBackendJwt(token)) {
    try {
      const res = await fetch(`${API_BASE}/api/admin/media/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bucket,
          fileName: file.name || `upload.${ext}`,
          dataUrl,
          contentType: mime,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.url) {
        bucketExistsCache[bucket] = true;
        return { url: data.url, source: 'backend-storage' };
      }
    } catch (_) {}
  }

  // 3. Resilient compressed inline fallback so admin workflow is never blocked
  return {
    url: dataUrl,
    source: 'compressed-inline',
    notice: `Stored optimized image inline. Run supabase-admin-storefront-controls.sql to enable the "${bucket}" Storage bucket.`,
  };
}

