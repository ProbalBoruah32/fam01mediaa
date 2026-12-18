"use client";

import React, { useRef, useState } from "react";
import { Upload, Image as ImageIcon, Trash2, RefreshCw, AlertCircle, CheckCircle2 } from "lucide-react";
import { uploadReferenceImage } from "../api";

interface AvatarUploaderProps {
  imageFilename: string | null;
  imageUrl: string | null;
  onImageUploaded: (filename: string, url: string, width: number, height: number) => void;
  onImageRemoved: () => void;
  disabled?: boolean;
}

export const AvatarUploader: React.FC<AvatarUploaderProps> = ({
  imageFilename,
  imageUrl,
  onImageUploaded,
  onImageRemoved,
  disabled = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (max 20MB)
    if (file.size > 20 * 1024 * 1024) {
      setError("Image file exceeds 20MB limit.");
      return;
    }

    try {
      setIsUploading(true);
      setError(null);
      const res = await uploadReferenceImage(file);
      onImageUploaded(res.filename, res.media_url, res.width, res.height);
    } catch (err: any) {
      setError(err.message || "Failed to upload portrait image");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="bg-editor-panel border border-editor-border rounded-xl p-4 flex flex-col space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <ImageIcon className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold text-white uppercase tracking-wider">
            STEP 1 • Reference Portrait
          </span>
        </div>
        {imageUrl && (
          <span className="text-[10px] text-emerald-400 font-mono flex items-center space-x-1">
            <CheckCircle2 className="w-3 h-3" />
            <span>Ready</span>
          </span>
        )}
      </div>

      <p className="text-[11px] text-slate-400 leading-relaxed">
        Upload a front-facing portrait or character image (PNG, JPG, JPEG). Clear lighting and visible facial features yield optimal lip-sync precision.
      </p>

      {error && (
        <div className="p-2.5 rounded-lg bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {imageUrl ? (
        <div className="relative rounded-lg overflow-hidden border border-slate-700 bg-black/60 group aspect-[3/4] max-h-72 flex items-center justify-center">
          <img
            src={`${BASE_URL}${imageUrl}`}
            alt="Reference Portrait"
            className="w-full h-full object-contain"
          />
          <div className="absolute inset-0 bg-black/60 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center justify-center space-x-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled || isUploading}
              className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium flex items-center space-x-1.5 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Replace</span>
            </button>
            <button
              type="button"
              onClick={onImageRemoved}
              disabled={disabled || isUploading}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium flex items-center space-x-1.5 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => !disabled && !isUploading && fileInputRef.current?.click()}
          disabled={disabled || isUploading}
          className={`w-full border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
            disabled
              ? "opacity-50 cursor-not-allowed border-slate-800"
              : "border-slate-700 hover:border-cyan-500/60 bg-slate-900/30 hover:bg-cyan-950/20"
          }`}
        >
          <Upload className="w-8 h-8 text-slate-500 mb-2" />
          <p className="text-xs font-semibold text-slate-200">
            {isUploading ? "Validating & Uploading..." : "Tap or drag portrait image here"}
          </p>
          <p className="text-[10px] text-slate-500 mt-1">PNG, JPG, JPEG, WEBP • Max 20MB</p>
        </button>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/webp"
        aria-label="Upload reference portrait image"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
};
