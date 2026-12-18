"use client";

import React, { useState } from "react";
import { Sliders, ChevronDown, ChevronUp, Cpu, Sparkles, Layers } from "lucide-react";
import { LongCatSettings, ResolutionOption } from "../types";

interface GenerationSettingsProps {
  settings: LongCatSettings;
  onSettingsChange: (settings: LongCatSettings) => void;
  availableResolutions: ResolutionOption[];
  disabled?: boolean;
}

export const GenerationSettings: React.FC<GenerationSettingsProps> = ({
  settings,
  onSettingsChange,
  availableResolutions,
  disabled = false,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const updateField = <K extends keyof LongCatSettings>(key: K, value: LongCatSettings[K]) => {
    onSettingsChange({
      ...settings,
      [key]: value,
    });
  };

  const handleResolutionChange = (resId: string) => {
    const matched = availableResolutions.find((r) => r.id === resId);
    if (matched) {
      onSettingsChange({
        ...settings,
        resolution: resId as any,
        width: matched.width,
        height: matched.height,
      });
    }
  };

  return (
    <div className="bg-editor-panel border border-editor-border rounded-xl p-4 flex flex-col space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Sliders className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold text-white uppercase tracking-wider">
            STEP 3 • LongCat Settings
          </span>
        </div>
        <button
          onClick={() => setShowAdvanced((v) => !v)}
          className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold flex items-center space-x-1"
        >
          <span>{showAdvanced ? "Basic Settings" : "Advanced Parameters"}</span>
          {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Resolution Selector */}
      <div>
        <label htmlFor="ai-gen-resolution" className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
          Output Resolution & Aspect Ratio
        </label>
        <select
          id="ai-gen-resolution"
          value={settings.resolution}
          onChange={(e) => handleResolutionChange(e.target.value)}
          disabled={disabled}
          className="w-full bg-slate-900 border border-slate-700 text-xs text-white rounded-lg p-2 font-mono outline-none focus:border-cyan-500"
        >
          {availableResolutions.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      {/* Sampling Steps */}
      <div>
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-300 mb-1">
          <label htmlFor="ai-gen-steps">Diffusion Sampling Steps</label>
          <span className="font-mono text-cyan-400">{settings.sampling_steps} steps</span>
        </div>
        <div className="flex items-center space-x-3">
          <input
            id="ai-gen-steps"
            type="range"
            min="8"
            max="40"
            step="1"
            value={settings.sampling_steps}
            onChange={(e) => updateField("sampling_steps", parseInt(e.target.value))}
            disabled={disabled}
            className="flex-1 accent-cyan-500 cursor-pointer"
          />
          <span className="text-[10px] text-slate-500 font-mono w-16 text-right">
            {settings.sampling_steps <= 12 ? "Fast" : settings.sampling_steps <= 25 ? "Balanced" : "High Quality"}
          </span>
        </div>
      </div>

      {/* Audio CFG Scale */}
      <div>
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-300 mb-1">
          <label htmlFor="ai-gen-audio-scale">Audio Lip-Sync Guidance (Audio Scale)</label>
          <span className="font-mono text-cyan-400">{settings.audio_scale.toFixed(1)}</span>
        </div>
        <input
          id="ai-gen-audio-scale"
          type="range"
          min="1.0"
          max="8.0"
          step="0.1"
          value={settings.audio_scale}
          onChange={(e) => {
            const val = parseFloat(e.target.value);
            onSettingsChange({
              ...settings,
              audio_scale: val,
              audio_cfg: val,
            });
          }}
          disabled={disabled}
          className="w-full accent-cyan-500 cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-slate-500 mt-0.5">
          <span>1.0 (Subtle)</span>
          <span>3.5 (Default)</span>
          <span>8.0 (Maximum Exaggeration)</span>
        </div>
      </div>

      {/* Advanced Parameters Section */}
      {showAdvanced && (
        <div className="pt-3 border-t border-slate-800 space-y-3">
          {/* Block Swap (VRAM Offloader) */}
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-300 mb-1">
              <label htmlFor="ai-gen-block-swap" className="flex items-center space-x-1">
                <Cpu className="w-3.5 h-3.5 text-purple-400" />
                <span>Transformer Block Swap (VRAM Saver)</span>
              </label>
              <span className="font-mono text-purple-400">{settings.block_swap} blocks</span>
            </div>
            <input
              id="ai-gen-block-swap"
              type="range"
              min="0"
              max="20"
              step="1"
              value={settings.block_swap}
              onChange={(e) => updateField("block_swap", parseInt(e.target.value))}
              disabled={disabled}
              className="w-full accent-purple-500 cursor-pointer"
            />
            <p className="text-[10px] text-slate-500 mt-0.5">
              Swaps layers to system RAM. Set to 12-16 to run LongCat on 16GB-24GB GPUs without OOM.
            </p>
          </div>

          {/* Attention Mode */}
          <div>
            <label htmlFor="ai-gen-attention" className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1">
              Attention Backend
            </label>
            <select
              id="ai-gen-attention"
              value={settings.attention_mode}
              onChange={(e) => updateField("attention_mode", e.target.value as any)}
              disabled={disabled}
              className="w-full bg-slate-900 border border-slate-700 text-xs text-white rounded-lg p-2 font-mono outline-none focus:border-cyan-500"
            >
              <option value="sdpa">SDPA (PyTorch Standard - Universal Fallback)</option>
              <option value="sageattention">SageAttention (Ampere / Ada High Speed)</option>
              <option value="flashattention">FlashAttention-2 (Hopper / Enterprise)</option>
            </select>
          </div>

          {/* Window Overlap Frames */}
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-300 mb-1">
              <label htmlFor="ai-gen-overlap-frames">Window Overlap Frames</label>
              <span className="font-mono text-slate-400">{settings.overlap_frames} frames</span>
            </div>
            <input
              id="ai-gen-overlap-frames"
              type="range"
              min="4"
              max="16"
              step="2"
              value={settings.overlap_frames}
              onChange={(e) => updateField("overlap_frames", parseInt(e.target.value))}
              disabled={disabled}
              className="w-full accent-cyan-500 cursor-pointer"
            />
          </div>
        </div>
      )}
    </div>
  );
};
