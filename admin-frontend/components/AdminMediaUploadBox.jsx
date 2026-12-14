'use client';

import React, { useRef, useState } from 'react';
import { Upload, Loader2, Image as ImageIcon, AlertCircle, Link as LinkIcon } from 'lucide-react';
import { validateAndUploadAdminMedia } from '../lib/mediaUpload';

/**
 * Shared light-theme image upload box for Admin Dashboard modules.
 * Validates JPG/PNG/WEBP, compresses client-side, shows spinner, and uploads to Supabase Storage.
 */
export default function AdminMediaUploadBox({
  label = 'Upload Image',
  bucket,
  value = '',
  onChange,
  onToast,
  aspectHint = 'JPG, PNG, or WEBP (max 12 MB)',
  maxWidth = 1400,
  maxHeight = 1400,
  previewClass = 'h-40 w-full object-cover rounded-2xl border border-slate-200',
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setUploading(true);
    try {
      const result = await validateAndUploadAdminMedia(file, bucket, { maxWidth, maxHeight });
      onChange(result.url);
      if (result.notice) {
        onToast?.(result.notice, 'warning');
      } else {
        onToast?.('Image uploaded to Supabase Storage.', 'success');
      }
    } catch (err) {
      const msg = err?.message || 'Image upload failed.';
      setErrorMsg(msg);
      onToast?.(msg, 'error');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-slate-700">{label}</label>
        <button
          type="button"
          onClick={() => setShowUrlInput((s) => !s)}
          className="text-[11px] font-medium text-amber-700 hover:text-amber-800 flex items-center gap-1 cursor-pointer"
        >
          <LinkIcon className="w-3 h-3" />
          {showUrlInput ? 'Hide URL' : 'Paste Image URL'}
        </button>
      </div>

      {value && (
        <div className="relative overflow-hidden rounded-2xl bg-slate-100 border border-slate-200">
          <img src={value} alt="Preview" className={previewClass} />
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-amber-400 bg-amber-50/70 hover:bg-amber-50 text-amber-900 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
        >
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
              <span>Uploading to {bucket}...</span>
            </>
          ) : (
            <>
              <Upload className="w-4 h-4 text-amber-600" />
              <span>{value ? 'Replace Image' : 'Choose Image File'}</span>
            </>
          )}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 text-xs font-medium text-slate-600 transition cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {showUrlInput && (
        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://..."
          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-amber-500"
        />
      )}

      <div className="flex items-center justify-between text-[11px] text-slate-500">
        <span className="flex items-center gap-1">
          <ImageIcon className="w-3 h-3" />
          {aspectHint}
        </span>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-1.5 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
}

