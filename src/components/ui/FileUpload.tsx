import React, { useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowRight, Star, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { getMediaService } from '../../services';
import type { MediaUploadOptions } from '../../services/contracts';
import { cn } from '../../utils';

export interface FileUploadProps {
  label?: string;
  accept?: string;
  multiple?: boolean;
  maxFiles?: number;
  urls: string[];
  onChange: (urls: string[]) => void;
  helperText?: string;
  isVideo?: boolean;
  folder?: MediaUploadOptions['folder'];
  target?: MediaUploadOptions['target'];
}

export const FileUpload: React.FC<FileUploadProps> = ({
  label,
  accept = 'image/jpeg,image/png,image/webp',
  multiple = true,
  maxFiles = 8,
  urls,
  onChange,
  helperText,
  isVideo = false,
  folder,
  target,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dimensionWarning, setDimensionWarning] = useState<string | null>(null);
  const [dimensionsByUrl, setDimensionsByUrl] = useState<Record<string, { width: number; height: number }>>({});

  const resolvedHelperText =
    helperText ??
    (isVideo
      ? 'Uploaded to Yoginee server storage (MP4, WebM, MOV up to 30 MB).'
      : 'Uploaded to Yoginee server storage (JPEG, PNG, WebP up to 10 MB).');

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setUploadError(null);
    setDimensionWarning(null);
    try {
      const media = getMediaService();
      const incoming = Array.from(fileList).slice(0, multiple ? Math.max(1, maxFiles - urls.length) : 1);
      const uploadedUrls: string[] = [];

      for (const file of incoming) {
        if (media.uploadDetailed) {
          const result = await media.uploadDetailed(file, { folder, target });
          uploadedUrls.push(result.url);
          if (result.width && result.height) {
            setDimensionsByUrl((prev) => ({ ...prev, [result.url]: { width: result.width!, height: result.height! } }));
          }
          if (result.dimensionWarning) {
            setDimensionWarning(result.dimensionWarning);
            toast(result.dimensionWarning, { icon: '⚠️', duration: 6000 });
          }
        } else {
          const url = await media.upload(file, { folder, target });
          uploadedUrls.push(url);
        }
      }

      if (multiple) {
        onChange([...urls, ...uploadedUrls].slice(0, maxFiles));
      } else {
        onChange(uploadedUrls.slice(0, 1));
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'File upload failed. Please verify file type and size.';
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  const removeAt = (idx: number) => {
    setDimensionWarning(null);
    setUploadError(null);
    onChange(urls.filter((_, i) => i !== idx));
  };

  const moveItem = (idx: number, delta: -1 | 1) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= urls.length) return;
    const copy = [...urls];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    onChange(copy);
  };

  const makePrimary = (idx: number) => {
    if (idx === 0) return;
    const copy = [...urls];
    const [picked] = copy.splice(idx, 1);
    copy.unshift(picked);
    onChange(copy);
  };

  return (
    <div className="space-y-3">
      {label && <label className="block text-sm font-medium text-text-primary">{label}</label>}

      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          'border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors',
          dragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/60 bg-gray-50/60',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <Upload className="h-7 w-7 mx-auto text-primary mb-2" />
        <p className="text-sm font-medium text-text-primary">
          {uploading ? 'Uploading to Yoginee server...' : 'Tap to choose or drag & drop here'}
        </p>
        <p className="text-xs text-text-secondary mt-1">{resolvedHelperText}</p>
      </div>

      {uploadError && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
          <span>{uploadError}</span>
        </div>
      )}

      {dimensionWarning && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <span>{dimensionWarning}</span>
        </div>
      )}

      {urls.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {urls.map((url, idx) => {
            const dims = dimensionsByUrl[url];
            return (
            <div
              key={`${idx}-${url.slice(0, 24)}`}
              className={cn(
                'relative rounded-lg border overflow-hidden bg-white group',
                idx === 0 && !isVideo ? 'border-primary ring-2 ring-primary/20' : 'border-border',
              )}
            >
              {isVideo ? (
                <video src={url} controls className="w-full h-28 object-cover bg-black" />
              ) : (
                <img src={url} alt={`Upload ${idx + 1}`} className="w-full h-28 object-cover" />
              )}

              {idx === 0 && !isVideo && (
                <span className="absolute top-1.5 left-1.5 bg-primary text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">
                  Primary
                </span>
              )}
              {dims && (
                <span className="absolute top-1.5 right-1.5 bg-black/75 text-white text-[10px] font-mono px-1.5 py-0.5 rounded">
                  {dims.width}×{dims.height}
                </span>
              )}

              <div className="flex items-center justify-between gap-1 p-1.5 bg-gray-50 border-t border-border">
                <div className="flex items-center gap-1">
                  {multiple && urls.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, -1)}
                        disabled={idx === 0}
                        title="Move left"
                        className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, 1)}
                        disabled={idx === urls.length - 1}
                        title="Move right"
                        className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      {!isVideo && idx !== 0 && (
                        <button
                          type="button"
                          onClick={() => makePrimary(idx)}
                          title="Set as primary image"
                          className="p-1 rounded hover:bg-amber-100 text-gold cursor-pointer"
                        >
                          <Star className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeAt(idx)}
                  title="Remove"
                  className="p-1 rounded hover:bg-red-100 text-error cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
