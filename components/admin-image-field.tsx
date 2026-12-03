'use client';

import React, { useState } from 'react';
import { Upload, X } from 'lucide-react';
import { useAuth, useToast } from './providers';
import { uploadFileToStorage } from '@/lib/upload-client';

interface AdminImageFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
}

export function AdminImageField({
  id,
  label,
  value,
  onChange,
  placeholder = '/uploads/... or https://...',
}: AdminImageFieldProps) {
  const { idToken } = useAuth();
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadFileToStorage(file, { idToken });
      onChange(uploaded.viewUrl);
      toast('Image uploaded.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF]"
      >
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm min-w-0"
        />
        <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-3 py-2 text-xs font-medium hover:border-[#38BDF8] cursor-pointer whitespace-nowrap shrink-0">
          <Upload className="h-3.5 w-3.5" />
          <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/avif"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>
      {value ? (
        <div className="flex items-center gap-3 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF]/70 dark:bg-[#181A1F] p-2">
          <img
            src={value}
            alt="Preview"
            className="h-14 w-20 rounded-lg object-cover border border-[#C7DCF2] dark:border-[#343944] shrink-0"
          />
          <span className="text-xs text-[#475569] dark:text-[#9CA3AF] truncate flex-1">
            {value}
          </span>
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
