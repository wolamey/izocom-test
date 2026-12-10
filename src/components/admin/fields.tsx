// Переиспользуемые поля форм админ-панели.
// Загрузка изображений — реальная, через POST /api/v1/admin/media/upload.

import { useCallback, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { apiUploadMedia, resolveApiUrl } from '../../lib/api';
import type { MediaRead } from '../../lib/api';

interface FieldProps {
  label: string;
  hint?: string;
}

export function TextField({
  label,
  hint,
  value,
  onChange,
  placeholder = '',
}: FieldProps & {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-gray-300 mb-1.5">{label}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-gray-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-brand-500/50 transition-colors"
      />
      {hint && <span className="block text-xs text-gray-500 mt-1">{hint}</span>}
    </label>
  );
}

export function TextareaField({
  label,
  hint,
  value,
  onChange,
  rows = 4,
  placeholder = '',
}: FieldProps & {
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-gray-300 mb-1.5">{label}</span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        className="w-full bg-gray-900 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-brand-500/50 transition-colors resize-y"
      />
      {hint && <span className="block text-xs text-gray-500 mt-1">{hint}</span>}
    </label>
  );
}

/**
 * Поле изображения с загрузкой в медиохранилище API.
 * value — media_id (uuid), previewUrl — URL предпросмотра.
 */
export function ImageField({
  label,
  hint,
  value,
  onUpload,
  previewUrl,
}: FieldProps & {
  value: string;
  onUpload?: (mediaId: string, url: string) => void;
  previewUrl?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setBusy(true);
      setError('');
      try {
        const media: MediaRead = await apiUploadMedia(file, { alt: file.name });
        onUpload?.(media.id, resolveApiUrl(media.url));
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Не удалось загрузить файл');
      } finally {
        setBusy(false);
        if (inputRef.current) inputRef.current.value = '';
      }
    },
    [onUpload],
  );

  return (
    <div>
      <span className="block text-sm font-medium text-gray-300 mb-1.5">{label}</span>
      <div className="flex items-center gap-3">
        <div className="w-20 h-14 shrink-0 rounded-lg border border-dashed border-white/20 bg-gray-900 flex items-center justify-center overflow-hidden">
          {previewUrl ? (
            <img src={previewUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-600">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="M21 15l-5-5L5 21" />
            </svg>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 text-xs font-medium text-brand-400 hover:text-brand-300 disabled:opacity-50 transition-colors"
          >
            {busy ? 'Загрузка…' : previewUrl ? 'Заменить изображение' : 'Загрузить изображение'}
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
            }}
          />
          {value && (
            <p className="mt-1 text-[11px] text-gray-500 truncate">
              media_id: {value}
              {previewUrl && (
                <>
                  {' · '}
                  <a href={previewUrl} target="_blank" rel="noreferrer" className="text-brand-400 hover:underline">
                    открыть
                  </a>
                </>
              )}
            </p>
          )}
          {error && <p className="mt-1 text-[11px] text-red-400">{error}</p>}
        </div>
      </div>
      {hint && <span className="block text-xs text-gray-500 mt-1">{hint}</span>}
    </div>
  );
}

export function AdminSectionCard({
  title,
  subtitle,
  badge,
  children,
}: {
  title: string;
  subtitle?: string;
  badge?: string;
  children: ReactNode;
}) {
  return (
    <section className="bg-gray-800/60 border border-white/10 rounded-2xl p-5 sm:p-6">
      <div className="mb-5">
        <div className="flex items-center gap-3 flex-wrap">
          <h3 className="text-base sm:text-lg font-bold text-white">{title}</h3>
          {badge && (
            <span className="px-2 py-0.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 text-[11px] font-medium rounded-full">
              {badge}
            </span>
          )}
        </div>
        {subtitle && <p className="text-xs sm:text-sm text-gray-500 mt-1">{subtitle}</p>}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function RepeatableList({
  title,
  addLabel,
  onAdd,
  children,
}: {
  title?: string;
  addLabel: string;
  onAdd: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="border border-dashed border-white/10 rounded-xl p-4">
      {title && <span className="block text-sm font-medium text-gray-300 mb-3">{title}</span>}
      <div className="space-y-3">{children}</div>
      <button
        type="button"
        onClick={onAdd}
        className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-500 transition-colors"
      >
        <span className="text-base leading-none">+</span> {addLabel}
      </button>
    </div>
  );
}
