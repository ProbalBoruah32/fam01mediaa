"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  Image as ImageIcon,
  Save,
  Download,
  Film,
  Sparkles,
  Scissors,
  Layers,
  CheckCircle2,
  Loader2,
  HardDrive,
  Info,
} from "lucide-react";

interface PhotoEditToolbarProps {
  onBackToPortal?: () => void;
  onOpenAssetPicker: () => void;
  onSaveToAssetLibrary: () => Promise<void>;
  onSendToVideoEditor?: () => Promise<void>;
  isSaving: boolean;
  saveSuccessMessage: string | null;
  onOpenInfoModal?: () => void;
}

export const PhotoEditToolbar: React.FC<PhotoEditToolbarProps> = ({
  onBackToPortal,
  onOpenAssetPicker,
  onSaveToAssetLibrary,
  onSendToVideoEditor,
  isSaving,
  saveSuccessMessage,
  onOpenInfoModal,
}) => {
  return (
    <header className="h-14 border-b border-white/10 bg-[#0d0f14] px-4 flex items-center justify-between z-20 select-none">
      {/* Left: Brand & Return */}
      <div className="flex items-center space-x-3">
        {onBackToPortal && (
          <button
            onClick={onBackToPortal}
            className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-300 hover:text-white transition-colors"
            title="Return to Studio Portal"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Portal</span>
          </button>
        )}

        <div className="flex items-center space-x-2 pl-1">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center shadow-md shadow-cyan-500/20">
            <ImageIcon className="w-4 h-4 text-white" />
          </div>
          <div className="flex items-center space-x-2">
            <h1 className="font-extrabold text-xs tracking-wider bg-gradient-to-r from-white via-slate-200 to-cyan-400 bg-clip-text text-transparent">
              FAMONEMEDIA
            </h1>
            <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-cyan-950/80 text-cyan-400 border border-cyan-800/40">
              Photo Edit
            </span>
          </div>
        </div>
      </div>

      {/* Center: Success Banner or Active Document Info */}
      <div className="hidden md:flex items-center space-x-2">
        {saveSuccessMessage ? (
          <div className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs animate-fade-in">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{saveSuccessMessage}</span>
          </div>
        ) : (
          <div className="flex items-center space-x-2 text-[11px] text-slate-400 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>PhotoCraft WebAssembly Core (WebGPU / WebGL2)</span>
          </div>
        )}
      </div>

      {/* Right: Actions */}
      <div className="flex items-center space-x-2">
        {/* Open Asset Picker */}
        <button
          onClick={onOpenAssetPicker}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 hover:text-white transition-colors border border-white/5"
        >
          <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
          <span>Open Image</span>
        </button>

        {/* Save to Asset Library */}
        <button
          onClick={onSaveToAssetLibrary}
          disabled={isSaving}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white transition-colors shadow-lg shadow-cyan-600/25 disabled:opacity-50"
        >
          {isSaving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          <span>Save to Library</span>
        </button>

        {/* Send to Video Editor */}
        {onSendToVideoEditor && (
          <button
            onClick={onSendToVideoEditor}
            disabled={isSaving}
            className="hidden lg:flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-purple-600/80 hover:bg-purple-600 text-xs font-semibold text-white transition-colors shadow-lg shadow-purple-600/20 disabled:opacity-50"
            title="Export edited photo and open in Video Creative Studio"
          >
            <Film className="w-3.5 h-3.5" />
            <span>Send to Video</span>
          </button>
        )}

        {/* Info & Legal Notices */}
        {onOpenInfoModal && (
          <button
            type="button"
            onClick={onOpenInfoModal}
            aria-label="Engine and license attribution"
            className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            title="Engine & License Attribution"
          >
            <Info className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
};
