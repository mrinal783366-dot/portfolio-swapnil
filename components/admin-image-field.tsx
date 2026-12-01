'use client';

import React, { useState } from 'react';
import { Upload } from 'lucide-react';
import { useAuth, useToast } from './providers';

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
  placeholder = '/images/... or https://...',
}: AdminImageFieldProps) {
  const { idToken } = useAuth();
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !idToken) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${idToken}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Image upload failed.', 'error');
      } else {
        onChange(data.url);
        toast('Image uploaded.');
      }
    } catch {
      toast('Upload error.', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-1.5">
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
          className="flex-1 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
        />
        <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-3 py-2 text-xs font-medium hover:border-[#38BDF8] cursor-pointer whitespace-nowrap shrink-0">
          <Upload className="h-3.5 w-3.5" />
          <span>{uploading ? 'Uploading...' : 'Upload'}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>
    </div>
  );
}
