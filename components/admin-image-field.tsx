'use client';

import React, { useEffect, useState } from 'react';
import { ImageIcon, Upload, X } from 'lucide-react';
import { useAuth, useToast } from './providers';
import { uploadImageToStorage } from '@/lib/upload-client';

export type ImageFieldVariant = 'icon' | 'cover' | 'photo' | 'avatar';

interface AdminImageFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  /** Controls the crop applied on upload and the shape of the preview. */
  variant?: ImageFieldVariant;
  hint?: string;
}

const VARIANT_CONFIG: Record<
  ImageFieldVariant,
  {
    process: 'icon' | 'cover' | 'auto';
    buttonLabel: string;
    defaultHint: string;
    successMessage: string;
    previewClass: string;
    previewFrameClass: string;
    accept: string;
  }
> = {
  icon: {
    process: 'icon',
    buttonLabel: 'Upload Icon',
    defaultHint: 'Square 1:1 (4:4) icon. Auto-cropped and stored as 512×512 WebP.',
    successMessage: 'Icon uploaded and cropped to 1:1.',
    previewClass: 'h-24 w-24 aspect-square object-contain',
    previewFrameClass:
      'h-24 w-24 aspect-square rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#181A1F] overflow-hidden shrink-0',
    accept: 'image/jpeg,image/png,image/webp,image/avif,image/gif,image/svg+xml',
  },
  cover: {
    process: 'cover',
    buttonLabel: 'Upload Cover',
    defaultHint: 'Wide 16:9 banner shown on app cards and the app page. Auto-cropped to 1600×900 WebP.',
    successMessage: 'Cover uploaded and cropped to 16:9.',
    previewClass: 'w-full h-full object-cover',
    previewFrameClass:
      'aspect-video w-full max-w-xs rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#E0EEFC] dark:bg-[#181A1F] overflow-hidden shrink-0',
    accept: 'image/jpeg,image/png,image/webp,image/avif,image/gif,image/svg+xml',
  },
  avatar: {
    process: 'icon',
    buttonLabel: 'Upload Photo',
    defaultHint: 'Square 1:1 image, auto-cropped and stored as WebP.',
    successMessage: 'Photo uploaded.',
    previewClass: 'h-20 w-20 aspect-square object-cover',
    previewFrameClass:
      'h-20 w-20 aspect-square rounded-full border border-[#C7DCF2] dark:border-[#343944] bg-[#E0EEFC] dark:bg-[#181A1F] overflow-hidden shrink-0',
    accept: 'image/jpeg,image/png,image/webp,image/avif,image/gif,image/svg+xml',
  },
  photo: {
    process: 'auto',
    buttonLabel: 'Upload Photo',
    defaultHint: 'Resized to max 1600px and stored as WebP.',
    successMessage: 'Image uploaded.',
    previewClass: 'h-full w-full object-cover',
    previewFrameClass:
      'h-20 w-32 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#E0EEFC] dark:bg-[#181A1F] overflow-hidden shrink-0',
    accept: 'image/jpeg,image/png,image/webp,image/avif,image/gif,image/svg+xml',
  },
};

const MAX_SOURCE_BYTES = 25 * 1024 * 1024;

export function AdminImageField({
  id,
  label,
  value,
  onChange,
  placeholder = '/uploads/... or https://...',
  variant = 'photo',
  hint,
}: AdminImageFieldProps) {
  const { idToken } = useAuth();
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [previewFailed, setPreviewFailed] = useState(false);
  const config = VARIANT_CONFIG[variant];

  useEffect(() => {
    setPreviewFailed(false);
  }, [value]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|avif|gif|svg)$/i.test(file.name)) {
      toast('Please select an image file.', 'error');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_SOURCE_BYTES) {
      toast('Image is too large. Maximum size is 25 MB.', 'error');
      e.target.value = '';
      return;
    }

    setUploading(true);
    setProgress(0);
    try {
      const uploaded = await uploadImageToStorage(file, {
        idToken,
        variant: config.process,
        onProgress: setProgress,
      });
      onChange(uploaded.viewUrl);
      toast(config.successMessage);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    } finally {
      setUploading(false);
      setProgress(0);
      e.target.value = '';
    }
  };

  const showImage = Boolean(value) && !previewFailed;

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF]"
        >
          {label}
        </label>
        <span className="text-[10px] font-semibold uppercase tracking-wide text-[#0284C7] dark:text-[#7DD3FC] shrink-0">
          {variant === 'icon'
            ? '1:1 · 4:4'
            : variant === 'cover'
              ? '16:9'
              : variant === 'avatar'
                ? '1:1'
                : 'Image'}
        </span>
      </div>

      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm min-w-0"
        />
        <label
          className={`inline-flex items-center gap-1.5 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-3 py-2 text-xs font-medium hover:border-[#38BDF8] cursor-pointer whitespace-nowrap shrink-0 ${
            uploading ? 'opacity-70 pointer-events-none' : ''
          }`}
        >
          <Upload className="h-3.5 w-3.5" />
          <span>
            {uploading
              ? progress > 0 && progress < 100
                ? `Uploading ${progress}%`
                : 'Uploading...'
              : config.buttonLabel}
          </span>
          <input
            type="file"
            accept={config.accept}
            disabled={uploading}
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>

      <p className="text-[11px] leading-relaxed text-[#64748B] dark:text-[#8B93A1]">
        {hint ?? config.defaultHint}
      </p>

      {value ? (
        <div className="flex items-center gap-3 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF]/70 dark:bg-[#181A1F] p-2.5">
          <div className={config.previewFrameClass}>
            {showImage ? (
              <img
                src={value}
                alt={`${label} preview`}
                onError={() => setPreviewFailed(true)}
                className={config.previewClass}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[#64748B]">
                <ImageIcon className="h-5 w-5" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
              {variant === 'icon'
                ? 'App icon preview'
                : variant === 'cover'
                  ? 'Cover preview (card / app page)'
                  : 'Preview'}
            </p>
            <p className="text-[11px] text-[#475569] dark:text-[#9CA3AF] truncate">
              {value}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Remove image"
            className="p-1.5 text-[#475569] hover:text-rose-500 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
