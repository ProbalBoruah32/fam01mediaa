"use client";

import React, { useState, useEffect } from "react";
import { X, Search, Image as ImageIcon, UploadCloud, Check, RefreshCw, Loader2 } from "lucide-react";

export interface PhotoAsset {
  id: string;
  name: string;
  filename: string;
  media_url: string;
  thumbnail_url?: string;
  file_path: string;
  file_size_bytes: number;
  source: string;
  created_at: string;
}

interface AssetPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectAsset: (asset: PhotoAsset) => void;
  onUploadFile: (file: File) => Promise<void>;
}

export const AssetPickerModal: React.FC<AssetPickerModalProps> = ({
  isOpen,
  onClose,
  onSelectAsset,
  onUploadFile,
}) => {
  const [assets, setAssets] = useState<PhotoAsset[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSource, setSelectedSource] = useState<string>("all");
  const [isUploading, setIsUploading] = useState(false);

  const fetchAssets = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/photo-edit/assets");
      if (res.ok) {
        const data = await res.json();
        setAssets(data);
      }
    } catch (err) {
      console.error("Failed to load photo assets:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchAssets();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      await onUploadFile(file);
      await fetchAssets();
    } catch (err) {
      console.error("Upload error:", err);
    } finally {
      setIsUploading(false);
    }
  };

  const filteredAssets = assets.filter((asset) => {
    const matchesSearch = asset.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSource =
      selectedSource === "all" ||
      (selectedSource === "library" && asset.source === "asset_library") ||
      (selectedSource === "frames" && asset.source.startsWith("project_")) ||
      (selectedSource === "storage" && asset.source === "storage_root");
    return matchesSearch && matchesSource;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-4 animate-fade-in">
      <div className="bg-[#12141a] border border-white/10 rounded-2xl w-full max-w-4xl max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/5 bg-[#171a23] shrink-0">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
              <ImageIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-100 truncate">Open Image in Photo Edit</h2>
              <p className="text-[11px] text-slate-400 font-mono truncate">
                Select from Asset Library, Project Frames, or Upload a local file
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close asset picker"
            className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toolbar & Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6 py-3 border-b border-white/5 bg-[#0f1117] shrink-0">
          {/* Search */}
          <div className="relative flex-1 min-w-[180px] max-w-md">
            <label htmlFor="photo-picker-search" className="sr-only">
              Search images by name
            </label>
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              id="photo-picker-search"
              type="text"
              placeholder="Search images by name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#1b1e27] border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex items-center flex-wrap gap-1.5">
            {[
              { id: "all", label: "All Images" },
              { id: "library", label: "Asset Library" },
              { id: "frames", label: "Video Frames" },
              { id: "storage", label: "Portraits & Avatars" },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setSelectedSource(pill.id)}
                className={`px-2.5 sm:px-3 py-1.5 sm:py-1 text-[11px] rounded-md font-medium transition-colors ${
                  selectedSource === pill.id
                    ? "bg-cyan-600 text-white font-semibold shadow-sm shadow-cyan-600/30"
                    : "bg-white/5 text-slate-400 hover:text-white hover:bg-white/10"
                }`}
              >
                {pill.label}
              </button>
            ))}

            <button
              type="button"
              onClick={fetchAssets}
              disabled={isLoading}
              aria-label="Refresh Assets"
              className="p-2 sm:p-1.5 rounded-md bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
              title="Refresh Assets"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-cyan-400" : ""}`} />
            </button>
          </div>

          {/* Upload Button */}
          <label className="flex items-center space-x-1.5 px-3 py-2 sm:py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white transition-colors cursor-pointer shadow-lg shadow-cyan-600/20 min-h-[36px]">
            {isUploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <UploadCloud className="w-3.5 h-3.5" />
            )}
            <span>Upload New</span>
            <input
              type="file"
              accept="image/*,.psd"
              onChange={handleFileInputChange}
              disabled={isUploading}
              className="hidden"
            />
          </label>
        </div>

        {/* Asset Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {isLoading && assets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-cyan-400 mb-2" />
              <p className="text-xs">Loading available images...</p>
            </div>
          ) : filteredAssets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-500">
              <ImageIcon className="w-12 h-12 stroke-1 mb-2 opacity-50" />
              <p className="text-xs">No matching images found</p>
              <p className="text-[11px] text-slate-600 mt-1">Upload an image or grab a frame from Video Edit</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
              {filteredAssets.map((asset) => {
                const thumbSrc = asset.thumbnail_url || asset.media_url;

                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      onSelectAsset(asset);
                      onClose();
                    }}
                    className="group relative bg-[#181b24] border border-white/5 hover:border-cyan-500/50 rounded-xl overflow-hidden cursor-pointer transition-all duration-200 hover:scale-[1.02] hover:shadow-xl hover:shadow-cyan-500/10 flex flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    {/* Thumbnail Viewport */}
                    <div className="w-full aspect-[4/3] bg-black/40 relative overflow-hidden flex items-center justify-center">
                      <img
                        src={thumbSrc}
                        alt={asset.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        onError={(e) => {
                          (e.currentTarget as HTMLElement).style.display = "none";
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2.5">
                        <span className="text-[11px] font-semibold text-white bg-cyan-600/80 px-2 py-0.5 rounded shadow">
                          Open in Canvas
                        </span>
                      </div>
                    </div>

                    {/* Metadata Footer */}
                    <div className="p-2.5 flex flex-col justify-between flex-1 w-full">
                      <p className="text-xs font-semibold text-slate-200 truncate group-hover:text-cyan-300 transition-colors">
                        {asset.name}
                      </p>
                      <div className="flex items-center justify-between mt-1 text-[10px] text-slate-400 font-mono">
                        <span>{(asset.file_size_bytes / 1024).toFixed(1)} KB</span>
                        <span className="capitalize text-slate-500">{asset.source.replace("_", " ")}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 bg-[#13151c] border-t border-white/5 flex items-center justify-between text-[11px] text-slate-400 shrink-0">
          <span>{filteredAssets.length} image(s) available</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-300 hover:text-white transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
