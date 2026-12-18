"use client";

import React, { useState } from "react";
import {
  Download,
  FolderPlus,
  Layers,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  Film,
  HardDrive,
  Info,
} from "lucide-react";
import { AIVideoJob } from "../types";
import { saveToAssetLibrary } from "../api";

interface GeneratedVideoPreviewProps {
  job: AIVideoJob;
  onGenerateAnother: () => void;
  onOpenCreativeStudio?: () => void;
}

export const GeneratedVideoPreview: React.FC<GeneratedVideoPreviewProps> = ({
  job,
  onGenerateAnother,
  onOpenCreativeStudio,
}) => {
  const [isSavingAsset, setIsSavingAsset] = useState(false);
  const [savedAssetMessage, setSavedAssetMessage] = useState<string | null>(null);

  const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";
  const videoSrc = job.output_video_url ? `${BASE_URL}${job.output_video_url}` : null;

  const handleSaveToAssets = async () => {
    try {
      setIsSavingAsset(true);
      const res = await saveToAssetLibrary(job.job_id);
      setSavedAssetMessage("Saved to Asset Library!");
    } catch (err: any) {
      alert(err.message || "Failed to save to Asset Library");
    } finally {
      setIsSavingAsset(false);
    }
  };

  if (!videoSrc) return null;

  return (
    <div className="bg-editor-panel border border-editor-border rounded-xl p-5 flex flex-col space-y-4 shadow-2xl">
      {/* Title & Status */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-bold text-white truncate max-w-sm">{job.title}</h3>
        </div>
        <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/40 flex items-center space-x-1">
          <CheckCircle2 className="w-3 h-3" />
          <span>Generation Ready</span>
        </span>
      </div>

      {/* Video Player */}
      <div className="rounded-xl overflow-hidden border border-slate-700 bg-black aspect-[9/16] max-h-96 mx-auto flex items-center justify-center shadow-inner">
        <video
          src={videoSrc}
          controls
          autoPlay
          loop
          className="w-full h-full object-contain"
        />
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 pt-1">
        <a
          href={videoSrc}
          download={`${job.title.replace(/\s+/g, "_")}_avatar.mp4`}
          className="py-2.5 px-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center justify-center space-x-1.5 transition shadow-lg shadow-cyan-600/20 text-center"
        >
          <Download className="w-4 h-4" />
          <span>Download MP4</span>
        </a>

        <button
          onClick={handleSaveToAssets}
          disabled={isSavingAsset || Boolean(savedAssetMessage)}
          className={`py-2.5 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center space-x-1.5 transition ${
            savedAssetMessage
              ? "bg-emerald-950/40 border-emerald-500/50 text-emerald-300"
              : "bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200 hover:text-white"
          }`}
        >
          <FolderPlus className="w-4 h-4 text-emerald-400" />
          <span>{savedAssetMessage || (isSavingAsset ? "Saving..." : "Save to Assets")}</span>
        </button>

        {onOpenCreativeStudio && (
          <button
            onClick={onOpenCreativeStudio}
            className="col-span-2 md:col-span-1 py-2.5 px-3 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold flex items-center justify-center space-x-1.5 transition shadow-lg shadow-purple-600/20"
          >
            <Layers className="w-4 h-4" />
            <span>Creative Studio</span>
          </button>
        )}
      </div>

      {/* Generation Metadata Details Card */}
      <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-[11px] text-slate-400 space-y-1.5">
        <div className="flex items-center justify-between">
          <span>Model:</span>
          <span className="font-mono text-cyan-300 font-bold">{job.model_name}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Resolution:</span>
          <span className="font-mono text-slate-200">
            {job.width}x{job.height} ({job.settings?.resolution || "9:16"})
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>Audio Mode:</span>
          <span className="font-mono text-slate-200 uppercase">{job.audio_mode}</span>
        </div>
        {job.voice_id && (
          <div className="flex items-center justify-between">
            <span>Neural Voice:</span>
            <span className="font-mono text-slate-200">{job.voice_id}</span>
          </div>
        )}
        <div className="flex items-center justify-between">
          <span>Sampling Steps:</span>
          <span className="font-mono text-slate-200">{job.settings?.sampling_steps || 20}</span>
        </div>
      </div>

      <button
        onClick={onGenerateAnother}
        className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white flex items-center justify-center space-x-1.5 transition"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>Generate Another Avatar</span>
      </button>
    </div>
  );
};
